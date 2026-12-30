"""Uniaxial elastic stress-life estimates from explicit S-N data."""

import numpy as np


def _curve(cycles, amplitudes):
    n, s = np.asarray(cycles, dtype=float), np.asarray(amplitudes, dtype=float)
    if (
        n.ndim != 1
        or n.size < 2
        or s.shape != n.shape
        or not np.isfinite(n).all()
        or not np.isfinite(s).all()
        or np.any(n < 1)
        or np.any(s <= 0)
        or np.any(n[1:] <= n[:-1])
        or np.any(s[1:] >= s[:-1])
    ):
        raise ValueError(
            "S-N data must have increasing lives >= 1 and strictly decreasing positive amplitudes."
        )
    if np.any(np.diff(np.log(n)) <= 0) or np.any(np.diff(np.log(s)) >= 0):
        raise ValueError("S-N knots exceed logarithmic coordinate precision.")
    return n, s


def stress_life(sn_cycles, sn_amplitude, equivalent_amplitude):
    """Interpolate log(N) against log(amplitude), never extrapolate.

    Stress uses any consistent unit. The curve must be for fully reversed
    loading and the appropriate material/detail/environment. A zero amplitude
    has infinite cyclic life in this model; this does not imply static safety.
    """
    n, s = _curve(sn_cycles, sn_amplitude)
    a = np.asarray(equivalent_amplitude, dtype=float)
    if not np.isfinite(a).all() or np.any(a < 0):
        raise ValueError("Stress amplitudes must be finite and nonnegative.")
    nonzero = a > 0
    active = a[nonzero]
    tol = 8 * np.finfo(float).eps
    if np.any((active / s[-1] < 1 - tol) | (active / s[0] > 1 + tol)):
        raise ValueError("Stress lies outside supplied S-N data; extrapolation is not allowed.")
    a_eval = np.clip(active, s[-1], s[0])
    out = np.full(a.shape, np.inf)
    with np.errstate(over="ignore"):
        lives = np.exp(np.interp(np.log(a_eval), np.log(s[::-1]), np.log(n[::-1])))
    # Preserve exact tabulated knots, including clipped roundoff at endpoints.
    for N, S in zip(n, s):
        lives[a_eval == S] = N
    if not np.isfinite(lives).all():
        raise ValueError("Non-finite interpolated fatigue life.")
    out[nonzero] = lives
    return out


def fatigue_damage(
    sn_cycles,
    sn_amplitude,
    stress_amplitudes,
    counts,
    *,
    mean_stresses=None,
    ultimate_strength=None,
):
    """Compute each block's stress-life fatigue estimate and Miner's sum.

    ``stress_amplitudes`` are half ranges, ``counts`` are already counted
    cycles (fractional counts allowed). By default the mean must be zero.
    Supply a positive ``ultimate_strength`` to explicitly enable modified
    Goodman tensile mean correction; compressive means receive no benefit.
    Reject tensile maximum stress at or above ultimate strength. This is not
    a yield, multiaxial, plastic-strain, rainflow or design-code calculation.
    The estimated repeated-spectrum blocks to D=1 are 1/D, not a safety factor.
    """
    a, count = np.asarray(stress_amplitudes, dtype=float), np.asarray(counts, dtype=float)
    mean = np.zeros_like(a) if mean_stresses is None else np.asarray(mean_stresses, dtype=float)
    if (
        a.ndim != 1
        or not a.size
        or count.shape != a.shape
        or mean.shape != a.shape
        or not np.isfinite(a).all()
        or not np.isfinite(count).all()
        or not np.isfinite(mean).all()
        or np.any(a < 0)
        or np.any(count < 0)
    ):
        raise ValueError(
            "Fatigue blocks require finite amplitude, mean and nonnegative cycle count."
        )
    if ultimate_strength is None:
        if np.any(mean != 0):
            raise ValueError("Nonzero mean stress requires explicit Goodman correction.")
        equivalent = a.copy()
    else:
        su = float(ultimate_strength)
        if not np.isfinite(su) or su <= 0 or np.any(mean >= su) or np.any(a >= su - mean):
            raise ValueError(
                "Require positive ultimate strength above every tensile maximum stress."
            )
        equivalent = a / (1 - np.maximum(mean, 0) / su)
    life = stress_life(sn_cycles, sn_amplitude, equivalent)
    damage = count / life
    total = float(np.sum(damage))
    if not np.isfinite(total):
        raise ValueError("Non-finite cumulative damage.")
    repeats = 1 / total if total else np.inf
    return dict(
        equivalent_amplitude=equivalent,
        life_cycles=life,
        block_damage=damage,
        total_damage=total,
        spectrum_repeats_to_unity=repeats,
    )
