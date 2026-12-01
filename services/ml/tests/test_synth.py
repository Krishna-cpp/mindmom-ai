import numpy as np

from synth.generator import episode_onset, simulate_cohort


def _eq(a, b):
    for k in ("mood", "sleep", "energy", "prosody", "wearable", "epds", "s"):
        np.testing.assert_array_equal(a[k], b[k])
    assert list(a["text"].ravel()) == list(b["text"].ravel())


def test_deterministic_same_seed():
    a, b = simulate_cohort(30, 123, 84), simulate_cohort(30, 123, 84)
    _eq(a, b)
    assert a["meta"].equals(b["meta"])


def test_different_seed_differs():
    a, b = simulate_cohort(30, 123, 84), simulate_cohort(30, 124, 84)
    assert not np.array_equal(np.nan_to_num(a["mood"]), np.nan_to_num(b["mood"]))


def test_subset_matches_full():
    full = simulate_cohort(30, 7, 84)
    sub = simulate_cohort(30, 7, 84, indices=np.array([3, 17]))
    np.testing.assert_array_equal(full["s"][[3, 17]], sub["s"])
    np.testing.assert_array_equal(full["epds"][[3, 17]], sub["epds"])


def test_shapes_and_ranges():
    c = simulate_cohort(40, 1, 84)
    assert c["mood"].shape == (40, 84) and c["prosody"].shape == (40, 84, 13) and c["epds"].shape == (40, 84, 10)
    m = c["mood"][~np.isnan(c["mood"])]
    assert m.min() >= 1 and m.max() <= 5
    e = c["epds"][~np.isnan(c["epds"])]
    assert e.min() >= 0 and e.max() <= 3
    pr = c["prosody"][..., 5]
    pr = pr[~np.isnan(pr)]
    assert ((pr >= 0) & (pr <= 1)).all()


def test_episode_onset_excludes_blues_window():
    s = np.full(84, 0.1)
    s[2:10] = 0.9                       # transient early dip only
    assert episode_onset(s) is None
    s2 = np.full(84, 0.1)
    s2[30:] = 0.8
    assert 30 < episode_onset(s2) <= 40
