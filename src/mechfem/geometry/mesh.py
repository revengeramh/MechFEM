"""Reusable, deterministic structured meshes, independent of any FEM solver.

Coordinates are metres, indices are zero-based, and quadrilaterals use the
same orientation as the plate and shell element implementations. Meshes carry
only geometry, connectivity and named edge node sets: no loads or constraints.
This is not a general-purpose unstructured CAD mesher.
"""

from dataclasses import dataclass
from types import MappingProxyType
from typing import Mapping, Tuple
import numpy as np

MAX_MESH_NODES = 100_000


@dataclass(frozen=True)
class Mesh:
    nodes: np.ndarray
    elements: np.ndarray
    element_type: str
    boundaries: Mapping[str, Tuple[int, ...]]

    def as_dict(self):
        """Return an independent JSON-compatible copy, with SI coordinates."""
        return {
            "meshSchemaVersion": 1,
            "coordinateUnit": "m",
            "elementType": self.element_type,
            "nodes": self.nodes.tolist(),
            "elements": self.elements.tolist(),
            "boundaries": {name: list(indices) for name, indices in self.boundaries.items()},
        }


def _positive(*values):
    if any(
        isinstance(v, (bool, np.bool_))
        or not isinstance(v, (int, float, np.integer, np.floating))
        or not np.isfinite(v)
        or v <= 0
        for v in values
    ):
        raise ValueError("Mesh dimensions must be positive finite numbers in metres.")
    return tuple(map(float, values))


def _counts(*values, minimum=1):
    for value in values:
        if (
            isinstance(value, (bool, np.bool_))
            or not isinstance(value, (int, np.integer))
            or not minimum <= value <= MAX_MESH_NODES
        ):
            raise ValueError(
                f"Mesh subdivisions must be integers between {minimum} and {MAX_MESH_NODES}."
            )
    return tuple(map(int, values))


def _capacity(n):
    if not 2 <= n <= MAX_MESH_NODES:
        raise ValueError(f"Mesh exceeds the {MAX_MESH_NODES} node limit.")


def _mesh(nodes, elements, element_type, boundaries):
    nodes = np.asarray(nodes, dtype=float)
    elements = np.asarray(elements, dtype=np.int64)
    if not np.isfinite(nodes).all():
        raise ValueError("Non-finite mesh coordinates.")
    nodes.setflags(write=False)
    elements.setflags(write=False)
    return Mesh(
        nodes,
        elements,
        element_type,
        MappingProxyType({k: tuple(map(int, v)) for k, v in boundaries.items()}),
    )


def _grid_quads(nx, ny):
    m = nx + 1
    return np.array(
        [
            [j * m + i, j * m + i + 1, (j + 1) * m + i + 1, (j + 1) * m + i]
            for j in range(ny)
            for i in range(nx)
        ],
        dtype=np.int64,
    )


def _grid_boundaries(nx, ny):
    m = nx + 1
    return {
        "left": range(0, (ny + 1) * m, m),
        "right": range(nx, (ny + 1) * m, m),
        "bottom": range(m),
        "top": range(ny * m, (ny + 1) * m),
    }


def line_mesh(length, nx):
    """Uniform 1D line elements; named start and end nodes."""
    (length,) = _positive(length)
    (nx,) = _counts(nx)
    _capacity(nx + 1)
    nodes = np.linspace(0, length, nx + 1).reshape(-1, 1)
    return _mesh(
        nodes,
        np.column_stack((np.arange(nx), np.arange(1, nx + 1))),
        "line2",
        {"start": (0,), "end": (nx,)},
    )


def rectangular_mesh(a, b, nx, ny):
    """Structured rectangle in the XY plane with counter-clockwise quad4 cells."""
    a, b = _positive(a, b)
    nx, ny = _counts(nx, ny)
    _capacity((nx + 1) * (ny + 1))
    xs, ys = np.linspace(0, a, nx + 1), np.linspace(0, b, ny + 1)
    nodes = np.array([(x, y) for y in ys for x in xs])
    return _mesh(nodes, _grid_quads(nx, ny), "quad4", _grid_boundaries(nx, ny))


def cylindrical_surface_mesh(radius, length, ncirc, nz):
    """Open faceted cylinder, periodic circumference with no duplicate seam."""
    radius, length = _positive(radius, length)
    ncirc, nz = _counts(ncirc, nz)
    if ncirc < 4 or ncirc % 4:
        raise ValueError("Cylinder circumference subdivisions must be a multiple of four.")
    _capacity(ncirc * (nz + 1))
    angles = 2 * np.pi * np.arange(ncirc) / ncirc
    z = np.linspace(0, length, nz + 1)
    nodes = np.array([[radius * np.cos(a), radius * np.sin(a), v] for v in z for a in angles])
    elements = np.array(
        [
            [
                j * ncirc + i,
                j * ncirc + (i + 1) % ncirc,
                (j + 1) * ncirc + (i + 1) % ncirc,
                (j + 1) * ncirc + i,
            ]
            for j in range(nz)
            for i in range(ncirc)
        ]
    )
    return _mesh(
        nodes,
        elements,
        "quad4",
        {"z_min": range(ncirc), "z_max": range(nz * ncirc, (nz + 1) * ncirc)},
    )


def folded_surface_mesh(panel_length, width, angle_degrees, nx, ny):
    """Two equal planar panels sharing exactly one row of fold nodes."""
    a, b = _positive(panel_length, width)
    if (
        isinstance(angle_degrees, (bool, np.bool_))
        or not isinstance(angle_degrees, (int, float, np.integer, np.floating))
        or not np.isfinite(angle_degrees)
        or not -150 <= angle_degrees <= 150
    ):
        raise ValueError("Fold angle must be finite and between -150 and 150 degrees.")
    nx, ny = _counts(nx, ny)
    m = 2 * nx + 1
    _capacity(m * (ny + 1))
    radians = np.radians(angle_degrees)
    s, y = np.linspace(0, 2 * a, m), np.linspace(0, b, ny + 1)
    profile = np.column_stack(
        [
            np.minimum(s, a) + np.maximum(s - a, 0) * np.cos(radians),
            np.maximum(s - a, 0) * np.sin(radians),
        ]
    )
    nodes = np.array([[x, v, z] for v in y for x, z in profile])
    boundaries = _grid_boundaries(2 * nx, ny)
    boundaries["fold"] = range(nx, m * (ny + 1), m)
    return _mesh(nodes, _grid_quads(2 * nx, ny), "quad4", boundaries)
