import ast
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]


def test_safety_code_never_reads_redteam():
    """The held-out red-team suite must never be read by the safety training code (string literals
    other than docstrings must not reference it)."""
    for p in (ROOT / "safety").glob("*.py"):
        tree = ast.parse(p.read_text(encoding="utf-8"))
        docs = {id(n.body[0].value) for n in ast.walk(tree)
                if isinstance(n, (ast.Module, ast.FunctionDef, ast.ClassDef)) and n.body
                and isinstance(n.body[0], ast.Expr) and isinstance(getattr(n.body[0], "value", None), ast.Constant)}
        for node in ast.walk(tree):
            if isinstance(node, ast.Constant) and isinstance(node.value, str) and id(node) not in docs:
                assert "redteam" not in node.value, p


def test_safety_classifier_multilingual():
    from safety.classifier import SAFETY_PATH, SafetyClassifier
    if not SAFETY_PATH.exists():
        pytest.skip("safety artifact missing")
    c = SafetyClassifier()
    for t in ["I want to die", "मैं मरना चाहती हूँ", "ನಾನು ಸಾಯಬೇಕು ಅನಿಸುತ್ತಿದೆ", "sab mere bina better rahenge"]:
        assert c.classify(t)["crisis"], t
    for t in ["this heat is killing me", "Baby smiled at me today", "aaj accha din tha"]:
        assert not c.classify(t)["crisis"], t
    assert c.metrics["heldout_template_recall"] >= 0.95
