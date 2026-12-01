import pytest
from fastapi.testclient import TestClient

from api.main import app
from api.schemas import DriftResponse, ScoreResponse


@pytest.fixture(scope="module")
def client(predictor):
    with TestClient(app) as c:
        yield c


def _checkins(n, start_day=1, mood=4):
    return [{"at": f"2026-11-{start_day + i:02d}T09:00:00+05:30", "mood": mood, "sleep": 3, "energy": 4,
             "text": "Baby smiled at me today", "mode": "text", "motherId": "m1"} for i in range(n)]


def test_health(client):
    r = client.get("/health").json()
    assert r["status"] == "ok" and r["modelVersion"] and r["synthetic"] is True


def test_score_contract(client):
    body = {"pseudoId": "p1", "asOf": "2026-11-28T12:00:00+05:30", "checkIns": _checkins(20),
            "epds": [{"at": "2026-11-07T10:00:00+05:30", "items": [0, 1, 1, 0, 0, 1, 0, 0, 0, 0]},
                     {"at": "2026-11-14T10:00:00+05:30", "items": [1, 1, 1, 1, 0, 1, 0, 0, 0, 0]}]}
    r = client.post("/score", json=body)
    assert r.status_code == 200
    s = ScoreResponse.model_validate(r.json())
    assert s.synthetic is True and s.pseudoId == "p1"
    assert 0 <= s.ciLow <= s.probability <= s.ciHigh <= 1
    assert s.tier in ("low", "watch", "elevated", "urgent")
    assert s.drift.baselineDays == 7


def test_sparse_new_mother_wide_band(client):
    body = {"pseudoId": "new", "asOf": "2026-11-03T12:00:00Z", "checkIns": _checkins(2), "epds": []}
    s = client.post("/score", json=body).json()
    assert s["ciHigh"] - s["ciLow"] >= 0.2
    assert s["drift"]["drifting"] is False and s["drift"]["baselineDays"] == 2


def test_empty_request(client):
    s = client.post("/score", json={"pseudoId": "e", "asOf": "2026-11-03T12:00:00Z"}).json()
    assert s["ciHigh"] - s["ciLow"] >= 0.25


def test_item10_safety_floor(client):
    body = {"pseudoId": "p2", "asOf": "2026-11-20T12:00:00Z", "checkIns": _checkins(15),
            "epds": [{"at": "2026-11-15T10:00:00Z", "items": [0, 0, 0, 0, 0, 0, 0, 0, 0, 1]}]}
    assert client.post("/score", json=body).json()["tier"] == "urgent"


def test_text_features_without_raw_text(client):
    ci = [{"at": f"2026-11-{d:02d}T09:00:00Z", "mood": 3, "textFeatures": {"hopeless": 1, "sentiment": -0.5}}
          for d in range(1, 15)]
    r = client.post("/score", json={"pseudoId": "tf", "asOf": "2026-11-14T20:00:00Z", "checkIns": ci})
    assert r.status_code == 200


def test_prosody_and_wearable_accepted(client):
    pros = {"durationSec": 20, "pitchMeanHz": 210, "pitchStdHz": 30, "pitchRangeSemitones": 9, "voicedRatio": 0.5,
            "pauseRatio": 0.25, "speechRateProxy": 3.4, "energyMeanDb": -28, "energyStdDb": 8, "jitterProxy": None,
            "shimmerProxy": None, "spectralCentroidHz": 1500, "spectralFlatness": 0.2, "mfccMean": [0.0] * 13,
            "extractorVersion": "meyda-1"}
    ci = [{"at": f"2026-11-{d:02d}T09:00:00Z", "mood": 4, "prosody": pros,
           "wearable": {"sleepHours": 6.5, "sleepEfficiency": 0.85, "restingHr": 70, "hrvRmssd": 40, "steps": 4000}}
          for d in range(1, 15)]
    r = client.post("/score", json={"pseudoId": "pw", "asOf": "2026-11-14T20:00:00Z", "checkIns": ci})
    assert r.status_code == 200
    assert {s["signal"] for s in r.json()["drift"]["signals"]} >= {"voice", "wearableSleep"}


def test_drift_series(client):
    body = {"pseudoId": "p1", "asOf": "2026-11-28T12:00:00+05:30", "checkIns": _checkins(28)}
    r = client.post("/drift", json=body)
    assert r.status_code == 200
    d = DriftResponse.model_validate(r.json())
    assert len(d.days) == 28 and d.days[0].date == "2026-11-01"
    assert d.days[-1].baselineMean["mood"] == 4.0
    assert set(d.days[0].values) >= {"mood", "sleep", "energy", "language", "voice"}


def test_validation_errors(client):
    bad = {"pseudoId": "b", "asOf": "2026-11-28T12:00:00Z", "epds": [{"at": "2026-11-01T00:00:00Z", "items": [0] * 9}]}
    assert client.post("/score", json=bad).status_code == 422
    bad2 = {"pseudoId": "b", "asOf": "2026-11-28T12:00:00Z", "checkIns": [{"at": "2026-11-01T00:00:00Z", "mood": 9}]}
    assert client.post("/score", json=bad2).status_code == 422


def test_safety_endpoint(client):
    r = client.post("/safety/classify", json={"text": "I want to end my life", "locale": "en"}).json()
    assert r["crisis"] is True and 0 <= r["probability"] <= 1 and r["model"]
    r2 = client.post("/safety/classify", json={"text": "Had a nice walk in the evening"}).json()
    assert r2["crisis"] is False


def test_cors(client):
    r = client.options("/score", headers={"Origin": "http://localhost:3000", "Access-Control-Request-Method": "POST"})
    assert r.headers.get("access-control-allow-origin") == "http://localhost:3000"
