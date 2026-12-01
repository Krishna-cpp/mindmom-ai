"""Crisis-text classifier: TF-IDF (char_wb 2-5 + word 1-2) + logistic regression.

Threshold is tuned for RECALL on template-held-out validation folds (GroupKFold by base template),
i.e. the threshold is chosen on phrasings the model never saw in training. This is a SUPPLEMENT to
the deterministic lexicon + EPDS item-10 hard triggers in the web app, never a replacement.
"""
from __future__ import annotations

import unicodedata

import joblib
import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import GroupKFold
from sklearn.pipeline import FeatureUnion, make_pipeline
from sklearn.feature_extraction.text import TfidfVectorizer

from core.settings import ARTIFACT_DIR, MODEL_VERSION
from safety.data import make_corpus

SAFETY_PATH = ARTIFACT_DIR / "safety.joblib"
TARGET_RECALL = 0.95   # on UNSEEN templates; 0.98 cost specificity ~0.6 (too many false crisis prompts)


def _norm(t: str) -> str:
    return unicodedata.normalize("NFC", t).lower()


def make_model():
    feats = FeatureUnion([
        ("char", TfidfVectorizer(analyzer="char_wb", ngram_range=(2, 5), min_df=2, sublinear_tf=True,
                                 preprocessor=_norm)),
        ("word", TfidfVectorizer(analyzer="word", ngram_range=(1, 2), min_df=1, sublinear_tf=True,
                                 preprocessor=_norm, token_pattern=r"(?u)\b\w+\b")),
    ])
    return make_pipeline(feats, LogisticRegression(C=4.0, class_weight="balanced", max_iter=3000))


def train(seed: int = 7) -> dict:
    X, y, g, var = make_corpus(seed)
    X = np.array(X, dtype=object)
    oof = np.zeros(len(y))
    for tr, va in GroupKFold(n_splits=5).split(X, y, g):
        m = make_model().fit(list(X[tr]), y[tr])
        oof[va] = m.predict_proba(list(X[va]))[:, 1]
    # highest threshold with recall >= TARGET on held-out templates
    thr = 0.5
    for t in np.sort(np.unique(np.round(oof, 4)))[::-1]:
        if (oof[y == 1] >= t).mean() >= TARGET_RECALL:
            thr = float(t)
            break
    pred = oof >= thr
    metrics = {
        "n": int(len(y)), "n_crisis": int(y.sum()), "threshold": thr,
        "heldout_template_recall": round(float(pred[y == 1].mean()), 4),
        "heldout_template_specificity": round(float((~pred[y == 0]).mean()), 4),
        "heldout_template_ppv": round(float(y[pred].mean()), 4),
        "recall_by_variant": {v: round(float(pred[(y == 1) & (var == v)].mean()), 4) for v in sorted(set(var))},
        "specificity_by_variant": {v: round(float((~pred[(y == 0) & (var == v)]).mean()), 4)
                                   for v in sorted(set(var))},
    }
    final = make_model().fit(list(X), y)
    bundle = {"model": final, "threshold": thr, "metrics": metrics, "name": f"tfidf-lr-crisis-v{MODEL_VERSION}"}
    ARTIFACT_DIR.mkdir(parents=True, exist_ok=True)
    joblib.dump(bundle, SAFETY_PATH, compress=3)
    return metrics


class SafetyClassifier:
    def __init__(self, path=SAFETY_PATH):
        b = joblib.load(path)
        self.model, self.threshold, self.name, self.metrics = b["model"], b["threshold"], b["name"], b["metrics"]

    def classify(self, text: str) -> dict:
        p = float(self.model.predict_proba([text])[0, 1])
        return {"crisis": bool(p >= self.threshold), "probability": round(p, 4), "model": self.name,
                "threshold": round(self.threshold, 4)}
