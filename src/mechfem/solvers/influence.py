"""Exact quasi-static influence lines for a simply supported straight beam."""

import numpy as np

_NAMES = ("reaction_left", "reaction_right", "shear", "moment")


def _geometry(span, section):
    span, section = float(span), float(section)
    if not np.isfinite([span, section]).all() or not 0 < section < span:
        raise ValueError("Require a finite span and a strictly interior section.")
    return span, section


def beam_influence(span, section, positions, *, side="after"):
    """Return signed influence ordinates for a downward unit moving force.

    Coordinates measured from the left support, force positions outside the
    span give zero. Upward reactions and sagging moment are positive. Shear
    is the algebraic vertical-force sum to the left of the section. At the
    section, 'before' puts the load on its left; 'after' puts it on its right.
    Reaction/shear ordinates are dimensionless and moment has length units.
    """
    L, x = _geometry(span, section)
    z = np.asarray(positions, dtype=float)
    if side not in ("before", "after") or not np.isfinite(z).all():
        raise ValueError("Invalid load position or shear side.")
    on = (z >= 0) & (z <= L)
    z = np.clip(z, 0, L)
    left = (L - z) / L
    right = z / L
    cut_left = (z <= x) if side == "before" else (z < x)
    return dict(
        zip(
            _NAMES,
            (
                np.where(on, v, 0.0)
                for v in (
                    left,
                    right,
                    np.where(cut_left, -right, left),
                    np.where(z <= x, z * ((L - x) / L), x * left),
                )
            ),
        )
    )


def _train_geometry(span, section, axle_loads, axle_offsets):
    L, x = _geometry(span, section)
    loads, offsets = np.asarray(axle_loads, dtype=float), np.asarray(axle_offsets, dtype=float)
    if (
        loads.ndim != 1
        or offsets.shape != loads.shape
        or not loads.size
        or not np.isfinite(loads).all()
        or not np.isfinite(offsets).all()
        or np.any(loads < 0)
        or np.any(offsets < 0)
        or np.min(offsets) != 0
    ):
        raise ValueError(
            "Require finite nonnegative axle loads and offsets, with a leading axle at offset zero."
        )
    cut, end = offsets + x, offsets + L
    if not np.isfinite(end).all() or np.any(cut <= offsets) or np.any(end <= cut):
        raise ValueError("Axle offsets exceed coordinate precision.")
    return L, x, loads, offsets, cut, end


def _train_values(lead, geometry, side):
    L, x, loads, offsets, cuts, ends = geometry
    s = np.asarray(lead, dtype=float)
    if not np.isfinite(s).all() or side not in ("before", "at", "after"):
        raise ValueError("Invalid travel position or side.")
    s = s[..., None]
    if side == "before":
        active, left_of_cut = (s > offsets) & (s <= ends), s <= cuts
    elif side == "after":
        active, left_of_cut = (s >= offsets) & (s < ends), s < cuts
    else:
        active, left_of_cut = (s >= offsets) & (s <= ends), s < cuts
    z = np.clip(s - offsets, 0, L)
    # Use comparisons against event coordinates, not rounded differences,
    # to enforce the correct one-sided shear and axle entry/exit values.
    ra = (L - z) / L
    rb = z / L
    values = (ra, rb, np.where(left_of_cut, -rb, ra), np.where(z <= x, z * ((L - x) / L), x * ra))
    result = {k: np.sum(np.where(active, v * loads, 0), axis=-1) for k, v in zip(_NAMES, values)}
    if not all(np.isfinite(v).all() for v in result.values()):
        raise ValueError("Non-finite moving-load response.")
    return result


def moving_load_response(span, section, leading_positions, axle_loads, axle_offsets, *, side="at"):
    """Superpose downward point axles moving left to right with fixed spacing.

    Each offset is a nonnegative distance behind the leading axle. ``at``
    includes axles on both supports and uses the shear just after crossing
    the section. ``before``/``after`` give the one-sided limits at events.
    No distributed loads, dynamics, impact factors or code checks.
    """
    return _train_values(
        leading_positions, _train_geometry(span, section, axle_loads, axle_offsets), side
    )


def moving_load_envelope(span, section, axle_loads, axle_offsets):
    """Find exact signed extrema over a complete quasi-static train crossing.

    Each response is piecewise affine in the leading position. Evaluate all
    axle entry, section crossing, and exit events and their one-sided limits;
    unlike a sampled grid this cannot miss a shear jump or a governing axle.
    A governing side of before/after denotes a limiting value at that event.
    """
    g = _train_geometry(span, section, axle_loads, axle_offsets)
    events = np.unique(np.concatenate(g[3:]))
    sides = ("before", "at", "after")
    results = [_train_values(events, g, side) for side in sides]
    envelope = {}
    for key in _NAMES:
        values = np.stack([r[key] for r in results])
        imin, imax = (
            np.unravel_index(values.argmin(), values.shape),
            np.unravel_index(values.argmax(), values.shape),
        )
        envelope[key] = dict(
            minimum=float(values[imin]),
            maximum=float(values[imax]),
            minimum_position=float(events[imin[1]]),
            maximum_position=float(events[imax[1]]),
            minimum_side=sides[imin[0]],
            maximum_side=sides[imax[0]],
        )
    return envelope
