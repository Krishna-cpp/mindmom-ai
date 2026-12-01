import numpy as np

from drift.baseline import personal_baseline, rolling_mean, rolling_slope, sustained_days
from drift.bocpd import bocpd_gaussian
from drift.cusum import cusum_upper


def test_bocpd_detects_step():
    rng = np.random.default_rng(0)
    z = rng.normal(0, 1, (50, 70))
    z[:, 35:] += 2.0
    _, adv, start = bocpd_gaussian(z)
    assert (adv[:, -1] > 0.5).mean() > 0.95
    assert abs(np.median(start[:, -1]) - 35) <= 2


def test_bocpd_flat_no_false_alarm():
    rng = np.random.default_rng(1)
    z = rng.normal(0, 1, (200, 70))
    _, adv, _ = bocpd_gaussian(z)
    assert (adv[:, -1] > 0.5).mean() < 0.10
    assert np.median(adv[:, -1]) < 0.1


def test_bocpd_ignores_improvement_direction():
    rng = np.random.default_rng(2)
    z = rng.normal(0, 1, (50, 70))
    z[:, 35:] -= 2.0                    # better than baseline -> not adverse
    p, adv, _ = bocpd_gaussian(z)
    assert (p[:, -1] > 0.5).mean() > 0.9 and (adv[:, -1] > 0.5).mean() < 0.05


def test_bocpd_missing_days_hold_state():
    z = np.zeros((1, 10))
    z[0, 5:] = np.nan
    p, _, _ = bocpd_gaussian(z)
    assert np.allclose(p[0, 5:], p[0, 4])


def test_cusum_step_vs_flat():
    rng = np.random.default_rng(3)
    flat = rng.normal(0, 1, (100, 60))
    step = flat.copy()
    step[:, 30:] += 1.5
    assert (cusum_upper(flat).max(1) > 5).mean() < 0.15
    assert (cusum_upper(step)[:, -1] > 5).mean() > 0.95


def test_baseline_is_causal_and_fixed_after_n():
    x = np.array([[3, 3, np.nan, 4, 4, 3, 3, 4, 1, 1, 1, 1]], dtype=float)
    mean, sd, n, est = personal_baseline(x, n_base=7, pop_sd=0.8)
    assert not est[0, 6] and est[0, 7]
    assert mean[0, -1] == mean[0, 7]                   # later values do not move the baseline
    assert np.isclose(mean[0, 7], np.mean([3, 3, 4, 4, 3, 3, 4]))


def test_rolling_and_slope():
    x = np.arange(20, dtype=float)[None, :]
    m, n = rolling_mean(x, 7)
    assert m[0, -1] == np.mean(np.arange(13, 20)) and n[0, -1] == 7
    assert np.isclose(rolling_slope(x, 14)[0, -1], 1.0)
    assert sustained_days(np.array([[0, 1.2, 1.5, np.nan, 2, 2.0]]))[0].tolist() == [0, 1, 2, 0, 1, 2]
