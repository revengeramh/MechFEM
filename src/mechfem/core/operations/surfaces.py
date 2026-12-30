"""Registered surfaces operations; core-only definitions."""

from ..adapters.surfaces import plate_analysis, shell_analysis
from ..registry import Field, register


@register(
    "plate",
    (
        Field("a"),
        Field("b"),
        Field("nx", "integer"),
        Field("ny", "integer"),
        Field("E"),
        Field("nu"),
        Field("t"),
        Field("q"),
        Field("boundary", "string", choices=("simply_supported", "clamped")),
        Field("loading", "string", choices=("uniform", "sine")),
    ),
    "a,b m; E GPa; t mm; q kPa",
    "SI mesh, displacements, forces, resultants",
    category="surfaces",
    legacy=True,
)
def plate(r):
    return plate_analysis({"action": "plate", **r})


@register(
    "shell",
    (
        Field("kind", "string", choices=("cylinder", "folded")),
        Field("a"),
        Field("b"),
        Field("nx", "integer"),
        Field("ny", "integer"),
        Field("E"),
        Field("nu"),
        Field("t"),
        Field("q"),
        Field("drill"),
        Field("angle"),
    ),
    "a,b m; E GPa; t mm; q kPa; angle degrees",
    "SI mesh, displacements, forces, resultants",
    category="surfaces",
    legacy=True,
)
def shell(r):
    return shell_analysis({"action": "shell", **r})
