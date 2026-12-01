"""MindMom ML service.  Run:  uvicorn api.main:app --port 8000   (from services/ml)

Privacy: request bodies are never logged; raw check-in text is used transiently to compute features
and is not persisted. All models are trained on SYNTHETIC data (responses carry synthetic: true).
"""
from __future__ import annotations

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from api.records import records_to_raw
from api.schemas import (DriftResponse, Health, SafetyRequest, SafetyResponse, ScoreRequest, ScoreResponse)
from core.settings import ARTIFACT_DIR, MODEL_VERSION

log = logging.getLogger("mindmom.ml")
STATE: dict = {}


def _load():
    if "predictor" not in STATE:
        from models.predictor import Predictor
        path = ARTIFACT_DIR / "model.joblib"
        if path.exists():
            STATE["predictor"] = Predictor(path)
    if "safety" not in STATE:
        from safety.classifier import SAFETY_PATH, SafetyClassifier
        if SAFETY_PATH.exists():
            STATE["safety"] = SafetyClassifier(SAFETY_PATH)


@asynccontextmanager
async def lifespan(app: FastAPI):
    _load()
    yield


app = FastAPI(title="MindMom AI - ML service", version=MODEL_VERSION, lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)


def _predictor():
    _load()
    p = STATE.get("predictor")
    if p is None:
        raise HTTPException(503, "model artifact missing - run `make train` (or python -m models.train)")
    return p


@app.get("/health", response_model=Health)
def health():
    _load()
    p = STATE.get("predictor")
    s = STATE.get("safety")
    return Health(status="ok" if p is not None else "degraded",
                  modelVersion=p.version if p is not None else MODEL_VERSION,
                  safetyModel=s.name if s is not None else None)


@app.post("/score", response_model=ScoreResponse)
def score(req: ScoreRequest):
    p = _predictor()
    raw, dates = records_to_raw(req, p.featurizer)
    return p.score_days(raw, dates, req.pseudoId)[0]


@app.post("/drift", response_model=DriftResponse)
def drift(req: ScoreRequest):
    from drift.state import drift_series, drift_state
    from features.build import build_features
    p = _predictor()
    raw, dates = records_to_raw(req, p.featurizer)
    _, aux = build_features(raw, return_aux=True)
    st = drift_state(aux, len(dates) - 1, dates)
    return {**st, "pseudoId": req.pseudoId, "modelVersion": p.version, "days": drift_series(aux, dates),
            "synthetic": True}


@app.post("/safety/classify", response_model=SafetyResponse)
def safety_classify(req: SafetyRequest):
    _load()
    s = STATE.get("safety")
    if s is None:
        raise HTTPException(503, "safety artifact missing - run `make train`")
    return s.classify(req.text)
