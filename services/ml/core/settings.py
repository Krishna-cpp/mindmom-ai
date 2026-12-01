"""Paths, versions and global constants for the MindMom ML service."""
from __future__ import annotations

from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]          # services/ml
REPO_ROOT = ROOT.parents[1]                          # repo root
DATA_DIR = ROOT / "data"
ARTIFACTS_DIR = ROOT / "artifacts"
REPORTS_DIR = ROOT / "reports"
CONFIG_DIR = ROOT / "config"

MODEL_VERSION = "0.1.0"
ARTIFACT_DIR = ARTIFACTS_DIR / f"v{MODEL_VERSION}"
THRESHOLDS_PATH = CONFIG_DIR / "thresholds.json"
PERSONAS_PATH = REPO_ROOT / "apps" / "web" / "data" / "demo" / "personas.json"

DATA_SEED = 20261201
N_MOTHERS = 5000
N_DAYS = 84                       # 12 weeks postpartum
SCORING_DAYS = list(range(14, 85, 7))   # 14, 21, ..., 84 (11 scoring points / mother)
LABEL_HORIZON_DAYS = 7            # positive if episode onset <= scoring day + horizon (and <= day 84)
SMOOTH_DAYS = 3                   # tiers use the causal mean of the last 3 daily calibrated probabilities
EPDS_CUTOFF = 13
BASELINE_OBS = 7                  # personal baseline = first 7 observed values of a signal

COHORT_PATH = DATA_DIR / "cohort.pkl"
FEATURES_PATH = DATA_DIR / "features.pkl"
