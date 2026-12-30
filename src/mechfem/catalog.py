"""Curated nominal structural section and material reference data."""

from importlib.resources import files
import json
import math


def _data():
    return json.loads(files("mechfem").joinpath("catalog.json").read_text(encoding="utf-8"))


def section_catalog():
    """Return independent records with explicit mm, cm², cm⁴ and kg/m fields."""
    return _data()["sections"]


def section_properties(name):
    """Return one curated nominal section, including SI geometric values.

    Iy is the strong y-y axis for the open profiles. A missing J means
    that no torsion value is supplied; it is not zero or polar inertia.
    These are reference geometry, not material availability or design data.
    """
    row = next((r for r in section_catalog() if r["name"] == name), None)
    if row is None:
        raise ValueError("Unknown catalog section.")
    return dict(
        row,
        area_m2=row["A_cm2"] * 1e-4,
        Iy_m4=row["Iy_cm4"] * 1e-8,
        Iz_m4=row["Iz_cm4"] * 1e-8,
        J_m4=None if row["J_cm4"] is None else row["J_cm4"] * 1e-8,
    )


def material_catalog():
    """Return nominal ambient elastic properties and thickness-dependent strength bands."""
    return _data()["materials"]


def material_properties(name, thickness_mm):
    """Return material reference values for an explicitly selected thickness.

    The yield/0.2%-proof and tensile minima are not allowable stresses.
    Outside the published bands an error is raised, never extrapolated.
    For mixed thickness use the governing minimum and verify product/temper.
    """
    row = next((r for r in material_catalog() if r["name"] == name), None)
    t = float(thickness_mm)
    if row is None:
        raise ValueError("Unknown catalog material.")
    if not math.isfinite(t) or t <= 0 or t < row["min_t_mm"]:
        raise ValueError("Thickness outside material reference range.")
    band = next((b for b in row["bands"] if t <= b[0]), None)
    if band is None:
        raise ValueError("Thickness outside material reference range.")
    return dict(
        row,
        thickness_mm=t,
        E_Pa=row["E_GPa"] * 1e9,
        G_Pa=row["E_GPa"] * 1e9 / (2 * (1 + row["nu"])),
        yield_or_proof_min_Pa=band[1] * 1e6,
        tensile_min_Pa=band[2] * 1e6,
    )
