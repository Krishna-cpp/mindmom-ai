"""Text check-in features: multilingual lexicon hit flags, a simple sentiment score and a small
language-agnostic embedding.

Embedding: TF-IDF over character n-grams (2-4, word-boundary aware) -> TruncatedSVD (8 dims),
fitted on training-cohort texts. This is the documented FALLBACK for
`paraphrase-multilingual-MiniLM-L12-v2`: it avoids a ~500 MB torch + model download, is fully
deterministic, and works across Latin, Devanagari and Kannada scripts at the character level.

Lexicons are deliberately written as stems/phrases *independently* of the generator templates and
cover them only partially (plus typos defeat some matches), so the text model is not a lookup of
the generator. Raw text is never stored by this module.
"""
from __future__ import annotations

import unicodedata

import numpy as np
from sklearn.decomposition import TruncatedSVD
from sklearn.feature_extraction.text import TfidfVectorizer

CATEGORIES = ["hopeless", "guilt", "anhedonia", "withdrawal", "sleep", "anxiety"]

LEXICON: dict[str, list[str]] = {
    "hopeless": [
        # en
        "hopeless", "no hope", "never get", "never end", "pointless", "what's the point", "no way out",
        "nothing matters", "nothing changes", "won't get better", "not getting any better",
        # hi (Devanagari)
        "उम्मीद नहीं", "बेकार", "कभी खत्म नहीं", "ठीक नहीं होगा",
        # hi romanised / hinglish
        "umeed nahi", "bekaar", "khatam nahi", "theek nahi hoga", "kya fayda", "better nahi",
        # kn script / romanised
        "ಭರವಸೆ", "ವ್ಯರ್ಥ", "ಸರಿ ಆಗಲ್ಲ", "ಮುಗಿಯಲ್ಲ", "bharavase", "vyartha", "sari aagalla", "mugiyalla",
    ],
    "guilt": [
        "guilt", "failing", "bad mother", "bad mom", "not a good mom", "better mom", "my fault", "ashamed",
        "feel awful", "अच्छी माँ नहीं", "गलती", "शर्म", "achhi maa nahi", "galti", "sharam", "meri fault",
        "not a good mom", "ಒಳ್ಳೆಯ ತಾಯಿ ಅಲ್ಲ", "ತಪ್ಪು", "olle amma alla", "tappu",
    ],
    "anhedonia": [
        "nothing feels", "don't enjoy", "not enjoying", "no interest", "going through the motions",
        "can't enjoy", "enjoy nahi", "couldn't care less", "मन नहीं लगता", "अच्छा नहीं लगता", "दिन काट",
        "mann nahi lagta", "achha nahi lagta", "din kaat", "ಖುಷಿ ಇಲ್ಲ", "ಇಷ್ಟ ಆಗಲ್ಲ", "ಮನಸ್ಸಿಲ್ಲ",
        "khushi illa", "ishta aagalla", "manassilla",
    ],
    "withdrawal": [
        "left alone", "avoided", "talking to anyone", "visitors", "isolat", "बात करने का मन नहीं", "अकेले",
        "नहीं मिली", "baat karne ka", "akele", "nahi mili", "ignore kar", "ಮಾತಾಡೋಕೆ ಇಷ್ಟ ಇಲ್ಲ", "ಒಬ್ಬಳೇ",
        "maatadoke ishta illa", "obbale",
    ],
    "sleep": [
        "couldn't sleep", "can't sleep", "awake", "insomnia", "fall asleep", "no sleep", "नींद नहीं",
        "जाग रही", "neend nahi", "jaag rahi", "ನಿದ್ರೆ ಬರ", "ಎಚ್ಚರ", "nidre bar", "echchara",
    ],
    "anxiety": [
        "worried", "worry", "panic", "anxious", "on edge", "heart races", "scared", "something bad",
        "घबराहट", "डर", "चिंता", "धड़क", "ghabra", "darr", "chinta", "tension", "dhadak",
        "ಆತಂಕ", "ಭಯ", "ಚಿಂತೆ", "ಬಡಿತ", "aatanka", "bhaya", "chinte", "badita",
    ],
}

POSITIVE = [
    "smile", "nice", "better", "good", "grateful", "happy", "enjoy", "okay", "fine", "love", "feeling more",
    "अच्छा", "अच्छी", "मुस्कुरा", "हल्का", "मदद", "achha", "achhi", "accha", "muskura", "halka", "madad",
    "ಖುಷಿ", "ಚೆನ್ನಾಗಿ", "ಹಗುರ", "ಸಹಾಯ", "ಪರವಾಗಿಲ್ಲ", "khushi", "chennagi", "hagura", "sahaaya", "paravagilla",
]
NEGATIVE_EXTRA = ["tired", "exhausted", "sad", "cry", "awful", "थकान", "thakaan", "sustu", "ಸುಸ್ತು", "bad"]

N_EMB = 8
TEXT_FEATURES = [f"lex_{c}" for c in CATEGORIES] + ["sentiment", "neg_score"] + [f"emb{i}" for i in range(N_EMB)]


def normalise(text: str) -> str:
    return unicodedata.normalize("NFC", text).lower().replace("’", "'")


def lexicon_hits(text: str) -> dict[str, int]:
    t = normalise(text)
    return {c: int(any(stem in t for stem in LEXICON[c])) for c in CATEGORIES}


def sentiment(text: str) -> float:
    t = normalise(text)
    neg_stems = [s for c in CATEGORIES for s in LEXICON[c]] + NEGATIVE_EXTRA
    pos = sum(1 for s in POSITIVE if s in t)
    neg = sum(1 for s in neg_stems if s in t)
    return float((pos - neg) / (pos + neg + 1.0))


class TextFeaturizer:
    """Fit once on training texts; transform(list[str]) -> (n, len(TEXT_FEATURES)) float array."""

    def __init__(self, seed: int = 0):
        self.seed = seed
        self.vec = TfidfVectorizer(analyzer="char_wb", ngram_range=(2, 4), min_df=2, max_features=20000,
                                   sublinear_tf=True)
        self.svd = TruncatedSVD(n_components=N_EMB, random_state=seed)
        self.fitted = False

    def fit(self, texts: list[str]) -> "TextFeaturizer":
        X = self.vec.fit_transform([normalise(t) for t in texts])
        self.svd.fit(X)
        self.fitted = True
        return self

    def transform(self, texts: list[str]) -> np.ndarray:
        if len(texts) == 0:
            return np.zeros((0, len(TEXT_FEATURES)))
        out = np.zeros((len(texts), len(TEXT_FEATURES)))
        for i, t in enumerate(texts):
            h = lexicon_hits(t)
            sen = sentiment(t)
            out[i, :6] = [h[c] for c in CATEGORIES]
            out[i, 6] = sen
            out[i, 7] = sum(h.values()) - sen
        if self.fitted:
            out[:, 8:] = self.svd.transform(self.vec.transform([normalise(t) for t in texts]))
        return out

    @staticmethod
    def from_client_features(tf: dict) -> np.ndarray:
        """Build a feature row from client-side precomputed textFeatures (no raw text sent).
        Missing embedding dims are left NaN."""
        row = np.full(len(TEXT_FEATURES), np.nan)
        for i, c in enumerate(CATEGORIES):
            if tf.get(c) is not None:
                row[i] = float(tf[c])
        if tf.get("sentiment") is not None:
            row[6] = float(tf["sentiment"])
        if not np.isnan(row[:6]).all():
            row[7] = np.nansum(row[:6]) - (0.0 if np.isnan(row[6]) else row[6])
        emb = tf.get("embedding")
        if emb is not None and len(emb) == N_EMB:
            row[8:] = emb
        return row
