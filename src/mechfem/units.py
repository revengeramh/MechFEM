"""Dimension-checked engineering unit conversion, SI and US customary."""

from importlib.resources import files
import json
import math


def unit_catalog():
    """Return unit scale and offset in SI (value_SI=scale*value+offset)."""
    return json.loads(files("mechfem").joinpath("units.json").read_text(encoding="utf-8"))


def convert_units(value, from_unit, to_unit):
    """Convert a finite scalar; reject incompatible dimensions and invalid absolute temperatures.

    US customary foot is the international foot (0.3048 m). Mass and force
    units are distinct. Temperature changes use ΔK, Δ°C, Δ°F, Δ°R.
    Frequency rad/s is angular frequency; rpm is cycles/min.
    """
    table = unit_catalog()
    if from_unit not in table or to_unit not in table:
        raise ValueError("Unknown unit.")
    source, target = table[from_unit], table[to_unit]
    v = float(value)
    if source["category"] != target["category"] or not math.isfinite(v):
        raise ValueError("Incompatible units or invalid value.")
    si = v * source["scale"] + source["offset"]
    if source["category"] == "Temperature" and si < 0:
        if si >= -1e-12:
            si = 0.0
        else:
            raise ValueError("Absolute temperature below zero kelvin.")
    out = (si - target["offset"]) / target["scale"]
    if not math.isfinite(out):
        raise ValueError("Non-finite converted value.")
    return out
