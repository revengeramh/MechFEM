"""Registered engineering operations; core-only definitions."""

import numpy as np

from mechfem.solvers.influence import (
    beam_influence,
    moving_load_response,
    moving_load_envelope,
)
from mechfem.solvers.material.fatigue import fatigue_damage
from mechfem.solvers.load_cases import solve_load_combinations
from ..registry import Field, register


@register(
    "influence",
    (
        Field("span"),
        Field("section"),
        Field("positions", "array"),
        Field("side", "string", optional=True, choices=("before", "after")),
    ),
    "lengths m",
    "unit-force influence: dimensionless reaction/shear, moment m",
    category="engineering",
)
def influence(r):
    return beam_influence(r["span"], r["section"], r["positions"], side=r.get("side", "after"))


@register(
    "moving_load_response",
    (
        Field("span"),
        Field("section"),
        Field("leading_positions", "array"),
        Field("axle_loads", "array"),
        Field("axle_offsets", "array"),
        Field("side", "string", optional=True, choices=("before", "at", "after")),
    ),
    "lengths m, axle loads N",
    "reactions/shear N, moment N·m",
    category="engineering",
)
def run_moving_load_response(r):
    if len(r["axle_loads"]) > 100 or len(r["leading_positions"]) > 2000:
        raise ValueError("Moving-load request too large.")
    return moving_load_response(
        r["span"],
        r["section"],
        r["leading_positions"],
        r["axle_loads"],
        r["axle_offsets"],
        side=r.get("side", "at"),
    )


@register(
    "moving_load_envelope",
    (
        Field("span"),
        Field("section"),
        Field("axle_loads", "array"),
        Field("axle_offsets", "array"),
    ),
    "lengths m, axle loads N",
    "reactions/shear N, moment N·m, position m",
    category="engineering",
)
def run_moving_load_envelope(r):
    if len(r["axle_loads"]) > 100:
        raise ValueError("Too many axles.")
    return moving_load_envelope(
        r["span"],
        r["section"],
        r["axle_loads"],
        r["axle_offsets"],
    )


@register(
    "fatigue",
    (
        Field("sn_cycles", "array"),
        Field("sn_amplitude", "array"),
        Field("stress_amplitudes", "array"),
        Field("counts", "array"),
        Field("mean_stresses", "array", optional=True, nullable=True),
        Field("ultimate_strength", optional=True, nullable=True),
    ),
    "consistent stress unit (recommend Pa), cycles",
    "equivalent stress same unit; cycles life; damage dimensionless; null means infinite life only",
    category="engineering",
)
def fatigue(r):
    result = fatigue_damage(
        r["sn_cycles"],
        r["sn_amplitude"],
        r["stress_amplitudes"],
        r["counts"],
        mean_stresses=r.get("mean_stresses"),
        ultimate_strength=r.get("ultimate_strength"),
    )
    result["life_cycles"] = [None if np.isposinf(v) else float(v) for v in result["life_cycles"]]
    if np.isposinf(result["spectrum_repeats_to_unity"]):
        result["spectrum_repeats_to_unity"] = None
    return result


@register(
    "load_combinations",
    (
        Field("stiffness", "matrix"),
        Field("load_cases", "matrix"),
        Field("coefficients", "matrix"),
        Field("fixed_dofs", "array", bounds=(0, 300), integer_items=True),
    ),
    "consistent SI stiffness/nodal forces; dimensionless factors",
    "SI nodal load/displacement/reaction envelopes",
    category="engineering",
)
def load_combinations(r):
    return solve_load_combinations(
        r["stiffness"],
        r["load_cases"],
        r["coefficients"],
        r["fixed_dofs"],
    )
