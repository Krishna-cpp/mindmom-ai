"""Pydantic v2 mirrors of packages/shared/src/index.ts (the zod contracts). Keep in sync:
ProsodyFeatures, WearableFeatures, RiskTier, Explanation, DriftSignal, DriftState, ScoreResponse.
Request models ignore unknown fields so the web app can send its CheckInInput objects as-is."""
from __future__ import annotations

from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field

RiskTier = Literal["low", "watch", "elevated", "urgent"]
ExplanationSignal = Literal["epds", "anxiety", "mood", "sleep", "energy", "language", "voice", "wearable",
                            "drift", "engagement"]


class _In(BaseModel):
    model_config = ConfigDict(extra="ignore")


class ProsodyFeatures(_In):
    durationSec: float = Field(ge=0)
    pitchMeanHz: Optional[float] = None
    pitchStdHz: Optional[float] = None
    pitchRangeSemitones: Optional[float] = None
    voicedRatio: float = Field(ge=0, le=1)
    pauseRatio: float = Field(ge=0, le=1)
    speechRateProxy: float = Field(ge=0)
    energyMeanDb: float
    energyStdDb: float = Field(ge=0)
    jitterProxy: Optional[float] = None
    shimmerProxy: Optional[float] = None
    spectralCentroidHz: Optional[float] = None
    spectralFlatness: Optional[float] = None
    mfccMean: Optional[list[float]] = Field(default=None, min_length=13, max_length=13)
    extractorVersion: str


class WearableFeatures(_In):
    sleepHours: Optional[float] = None
    sleepEfficiency: Optional[float] = Field(default=None, ge=0, le=1)
    restingHr: Optional[float] = None
    hrvRmssd: Optional[float] = None
    steps: Optional[float] = None


class TextFeatures(_In):
    """Optional client-side text features when raw text is not sent (category flags 0/1)."""
    hopeless: Optional[float] = None
    guilt: Optional[float] = None
    anhedonia: Optional[float] = None
    withdrawal: Optional[float] = None
    sleep: Optional[float] = None
    anxiety: Optional[float] = None
    sentiment: Optional[float] = Field(default=None, ge=-1, le=1)
    embedding: Optional[list[float]] = None


class CheckInRecord(_In):
    at: datetime
    mood: Optional[int] = Field(default=None, ge=1, le=5)
    sleep: Optional[int] = Field(default=None, ge=1, le=5)
    energy: Optional[int] = Field(default=None, ge=1, le=5)
    text: Optional[str] = Field(default=None, max_length=4000)
    textFeatures: Optional[TextFeatures] = None
    prosody: Optional[ProsodyFeatures] = None
    wearable: Optional[WearableFeatures] = None


class EpdsRecord(_In):
    at: datetime
    items: list[int] = Field(min_length=10, max_length=10)


class ScoreRequest(_In):
    pseudoId: str
    asOf: datetime
    checkIns: list[CheckInRecord] = Field(default_factory=list)
    epds: list[EpdsRecord] = Field(default_factory=list)


class Explanation(BaseModel):
    signal: ExplanationSignal
    direction: Literal["raises", "lowers"]
    weight: float
    text: str


class DriftSignal(BaseModel):
    signal: str
    z: float
    cusum: float
    changePointProb: float = Field(ge=0, le=1)
    changePointAt: Optional[str]
    sustainedDays: int


class DriftState(BaseModel):
    drifting: bool
    signals: list[DriftSignal]
    baselineDays: int


class ScoreResponse(BaseModel):
    pseudoId: str
    probability: float = Field(ge=0, le=1)
    ciLow: float = Field(ge=0, le=1)
    ciHigh: float = Field(ge=0, le=1)
    tier: RiskTier
    modelVersion: str
    explanations: list[Explanation]
    drift: DriftState
    synthetic: Literal[True] = True


class DriftDay(BaseModel):
    date: str
    day: int
    values: dict[str, Optional[float]]
    baselineMean: dict[str, Optional[float]]
    bandLow: dict[str, Optional[float]]
    bandHigh: dict[str, Optional[float]]
    changePointProb: dict[str, Optional[float]]
    overallChangePointProb: Optional[float]


class DriftResponse(DriftState):
    pseudoId: str
    modelVersion: str
    days: list[DriftDay]
    synthetic: Literal[True] = True


class SafetyRequest(_In):
    text: str = Field(max_length=4000)
    locale: Optional[str] = None


class SafetyResponse(BaseModel):
    crisis: bool
    probability: float = Field(ge=0, le=1)
    model: str
    threshold: float


class Health(BaseModel):
    status: str
    modelVersion: str
    synthetic: Literal[True] = True
    safetyModel: Optional[str] = None
