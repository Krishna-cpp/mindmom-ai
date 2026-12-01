import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from core.settings import ARTIFACT_DIR  # noqa: E402

MODEL = ARTIFACT_DIR / "model.joblib"


@pytest.fixture(scope="session")
def predictor():
    if not MODEL.exists():
        pytest.skip("model artifact missing - run `make train` first")
    from models.predictor import Predictor
    return Predictor()
