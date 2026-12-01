import numpy as np

from features.build import FEATURES, build_features, cohort_to_raw, explain_signal, feature_group
from features.text import TEXT_FEATURES, TextFeaturizer, lexicon_hits
from synth.generator import simulate_cohort

ENUM = {"epds", "anxiety", "mood", "sleep", "energy", "language", "voice", "wearable", "drift", "engagement"}


def _setup(n=12):
    c = simulate_cohort(n, 5, 84)
    texts = sorted({t for t in c["text"].ravel() if t})
    tf = TextFeaturizer().fit(texts)
    return c, tf


def test_feature_shapes():
    c, tf = _setup()
    X, aux = build_features(cohort_to_raw(c, tf), return_aux=True)
    assert X.shape == (12, 84, len(FEATURES))
    assert len(set(FEATURES)) == len(FEATURES)
    assert "mood" in aux and aux["mood"]["z"].shape == (12, 84)


def test_features_are_causal():
    c, tf = _setup()
    raw = cohort_to_raw(c, tf)
    X1 = build_features(raw)
    raw2 = {k: v.copy() for k, v in raw.items()}
    for k in ("mood", "sleep", "energy"):
        raw2[k][:, 50:] = 1.0
    raw2["epds"][:, 55:] = 3.0
    X2 = build_features(raw2)
    np.testing.assert_array_equal(X1[:, :50], X2[:, :50])


def test_every_feature_maps_to_contract_signal_and_group():
    for n in FEATURES:
        assert explain_signal(n) in ENUM
        assert feature_group(n) in {"epds", "text", "voice", "drift", "wearable", "ratings_engagement"}


def test_text_features_multilingual():
    tf = TextFeaturizer().fit(["hello there", "नींद नहीं आई", "nidre barlilla", "ಆತಂಕ ಆಗ್ತಿದೆ"] * 3)
    X = tf.transform(["Couldn't sleep at all", "बहुत घबराहट हो रही है", "ತುಂಬಾ ಆತಂಕ ಆಗ್ತಿದೆ", "kuch bhi theek nahi hoga"])
    assert X.shape == (4, len(TEXT_FEATURES))
    assert lexicon_hits("Couldn't sleep at all")["sleep"] == 1
    assert lexicon_hits("बहुत घबराहट हो रही है")["anxiety"] == 1
    assert lexicon_hits("ತುಂಬಾ ಆತಂಕ ಆಗ್ತಿದೆ")["anxiety"] == 1
    assert lexicon_hits("kuch bhi theek nahi hoga")["hopeless"] == 1
