"""python -m synth  -> writes data/cohort.pkl (deterministic for DATA_SEED)."""
from __future__ import annotations

import time

import joblib

from core.settings import COHORT_PATH, DATA_DIR, DATA_SEED, N_DAYS, N_MOTHERS
from synth.generator import simulate_cohort


def main() -> None:
    t0 = time.time()
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    c = simulate_cohort(N_MOTHERS, DATA_SEED, N_DAYS)
    joblib.dump(c, COHORT_PATH, compress=3)
    m = c["meta"]
    print(f"[synth] {len(m)} mothers x {N_DAYS} days in {time.time()-t0:.1f}s -> {COHORT_PATH}")
    print(m["cls"].value_counts(normalize=True).round(3).to_string())
    print(f"episode by d84: {m['label_ep84'].mean():.3f}; EPDS>=13 ever: {(m['epds13_day']>0).mean():.3f}")


if __name__ == "__main__":
    main()
