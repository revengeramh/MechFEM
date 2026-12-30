"""Registered mesh operations; core-only definitions."""

from mechfem.geometry.mesh import (
    line_mesh,
    rectangular_mesh,
    cylindrical_surface_mesh,
    folded_surface_mesh,
)
from ..registry import Field, register


@register(
    "mesh_line",
    (
        Field("length"),
        Field("nx", "integer"),
    ),
    "length m",
    "mesh coordinates m; zero-based connectivity",
    category="mesh",
)
def mesh_line(r):
    if r["nx"] + 1 > 10_000:
        raise ValueError("Headless mesh is limited to 10,000 nodes.")
    return line_mesh(**r).as_dict()


@register(
    "mesh_rectangle",
    (
        Field("a"),
        Field("b"),
        Field("nx", "integer"),
        Field("ny", "integer"),
    ),
    "a,b m",
    "mesh coordinates m; zero-based connectivity",
    category="mesh",
)
def mesh_rectangle(r):
    if (r["nx"] + 1) * (r["ny"] + 1) > 10_000:
        raise ValueError("Headless mesh is limited to 10,000 nodes.")
    return rectangular_mesh(**r).as_dict()


@register(
    "mesh_cylinder",
    (
        Field("radius"),
        Field("length"),
        Field("ncirc", "integer"),
        Field("nz", "integer"),
    ),
    "radius,length m",
    "mesh coordinates m; zero-based connectivity",
    category="mesh",
)
def mesh_cylinder(r):
    if r["ncirc"] * (r["nz"] + 1) > 10_000:
        raise ValueError("Headless mesh is limited to 10,000 nodes.")
    return cylindrical_surface_mesh(**r).as_dict()


@register(
    "mesh_folded",
    (
        Field("panel_length"),
        Field("width"),
        Field("angle_degrees"),
        Field("nx", "integer"),
        Field("ny", "integer"),
    ),
    "length,width m; angle degrees",
    "mesh coordinates m; zero-based connectivity",
    category="mesh",
)
def mesh_folded(r):
    if (2 * r["nx"] + 1) * (r["ny"] + 1) > 10_000:
        raise ValueError("Headless mesh is limited to 10,000 nodes.")
    return folded_surface_mesh(**r).as_dict()
