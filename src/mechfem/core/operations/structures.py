"""Registered structures operations; core-only definitions."""

from mechfem.geometry.project import solve_project
from ..adapters.spatial import advanced
from ..adapters.planar import modal_response, nonlinear_response, sweep_response, transient_response
from ..registry import Field, register


@register(
    "static",
    (Field("model", "model"),),
    "project units",
    "SI nodal displacement/reaction and member axial force; not interpolated extrema",
    category="structures",
)
def static(r):
    model = r["model"]
    if model["kind"] in ("beam", "frame", "truss"):
        return solve_project(model)
    return advanced({"action": "space", "model": model})


@register(
    "space",
    (Field("model", "model"),),
    "spatial project units",
    "SI spatial displacements and internal forces",
    category="structures",
    legacy=True,
    model_kinds=("truss3", "frame3"),
)
def space(r):
    return advanced({"action": "space", **r})


@register(
    "modal",
    (
        Field("model", "model"),
        Field("rho"),
    ),
    "project units; rho kg/m³",
    "Hz; normalized mode shapes",
    category="structures",
    legacy=True,
    model_kinds=("beam", "truss", "frame"),
)
def modal(r):
    return modal_response(r)


@register(
    "space_modal",
    (
        Field("model", "model"),
        Field("rho"),
        Field("count", "integer"),
    ),
    "spatial project units; rho kg/m³",
    "Hz; normalized mode shapes",
    category="structures",
    legacy=True,
    model_kinds=("truss3", "frame3"),
)
def space_modal(r):
    return advanced({"action": "space_modal", **r})


@register(
    "buckle",
    (
        Field("model", "model"),
        Field("axial", "array"),
        Field("divisions", "integer"),
    ),
    "project units; axial kN",
    "dimensionless load factors; mode shapes and coordinates m",
    category="structures",
    legacy=True,
    model_kinds=("beam", "truss", "frame"),
)
def buckle(r):
    return advanced({"action": "buckle", **r})


@register(
    "nonlinear_truss",
    (
        Field("model", "model"),
        Field("steps", "integer"),
        Field("factors", "array", optional=True, nullable=True),
        Field("yield_stress", optional=True, nullable=True),
        Field("hardening", optional=True),
    ),
    "project units; stress MPa; factors dimensionless",
    "SI displacements, reactions, forces, strains",
    category="structures",
    legacy=True,
    model_kinds=("truss",),
)
def nonlinear_truss(r):
    return nonlinear_response(r)


@register(
    "transient",
    (
        Field("model", "model"),
        Field("rho"),
        Field("source", "array", bounds=(2, 2), integer_items=True),
        Field("target", "array", bounds=(2, 2), integer_items=True),
        Field("amplitude"),
        Field("frequency"),
        Field("duration"),
        Field("damping"),
    ),
    "project units; rho kg/m³; amplitude kN; frequency Hz; duration s; damping percent",
    "x s; y mm; v m/s; a m/s²",
    category="structures",
    legacy=True,
    model_kinds=("beam", "truss", "frame"),
)
def transient(r):
    return transient_response(r)


@register(
    "sweep",
    (
        Field("model", "model"),
        Field("rho"),
        Field("source", "array", bounds=(2, 2), integer_items=True),
        Field("target", "array", bounds=(2, 2), integer_items=True),
        Field("amplitude"),
        Field("frequency"),
        Field("duration"),
        Field("damping"),
    ),
    "project units; rho kg/m³; amplitude kN; frequency Hz; duration s; damping percent",
    "x Hz; y mm; phase degrees",
    category="structures",
    legacy=True,
    model_kinds=("beam", "truss", "frame"),
)
def sweep(r):
    return sweep_response(r)
