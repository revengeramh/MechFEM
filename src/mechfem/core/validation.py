"""Reusable JSON and project constraints shared by all operations."""

import json
import math
from pathlib import Path

import numpy as np

from mechfem.geometry.project import MAX_FILE_BYTES, _unique_object, validate_project

MAX_VECTOR = 10_000
_MODEL_FIELDS = {"kind", "nodes", "edges", "section", "fixed", "schemaVersion"}


def _number(x):
    return type(x) in (int, float) and abs(x) <= 1e15 and math.isfinite(x)


def _integer(x, lo, hi):
    return type(x) is int and lo <= x <= hi


def _vector(x, label, lo=1, hi=MAX_VECTOR, integer=False):
    if (
        not isinstance(x, list)
        or not lo <= len(x) <= hi
        or not all((type(v) is int if integer else _number(v)) and abs(v) <= 1e15 for v in x)
    ):
        raise ValueError(f"Invalid {label}; expected a bounded numeric array.")
    return x


def _matrix(x, label, minrows=1, maxrows=300, mincols=1, maxcols=300):
    if not isinstance(x, list) or not minrows <= len(x) <= maxrows:
        raise ValueError(f"Invalid {label} row count.")
    cols = None
    for row in x:
        _vector(row, label, mincols, maxcols)
        cols = len(row) if cols is None else cols
        if len(row) != cols:
            raise ValueError(f"Ragged {label}.")
    return x


def validate_model(model):
    """Validate supported planar or spatial model schema, not stability."""
    if not isinstance(model, dict):
        raise ValueError("Model must be an object.")
    kind = model.get("kind")
    if kind in ("beam", "frame", "truss"):
        return validate_project(model)
    if kind not in ("truss3", "frame3") or set(model) - _MODEL_FIELDS:
        raise ValueError("Unsupported spatial model fields or type.")
    version = model.get("schemaVersion", 1)
    if type(version) not in (int, float) or version != 1:
        raise ValueError("Unsupported project schema version.")
    nodes = _matrix(model.get("nodes"), "spatial nodes", 2, 100, 9, 9)
    edges = _matrix(model.get("edges"), "spatial members", 1, 300, 2, 2)
    section = _vector(model.get("section"), "section", 6, 6)
    if any(v <= 0 for v in section):
        raise ValueError("Section properties must be positive.")
    dof = 6 if kind == "frame3" else 3
    fixed = _matrix(model.get("fixed"), "restraints", len(nodes), len(nodes), dof, dof)
    if any(type(x) is not int or x not in (0, 1) for row in fixed for x in row) or not any(
        x for row in fixed for x in row
    ):
        raise ValueError("Spatial restraints must use integer 0 or 1, with at least one support.")
    coords = [tuple(row[:3]) for row in nodes]
    if len(set(coords)) != len(coords):
        raise ValueError("Duplicate spatial node coordinates.")
    if dof == 3 and any(x for row in nodes for x in row[6:]):
        raise ValueError("Spatial trusses cannot carry nodal moments.")
    seen = set()
    used = set()
    for i, j in edges:
        if not (_integer(i, 0, len(nodes) - 1) and _integer(j, 0, len(nodes) - 1)) or i == j:
            raise ValueError("Invalid spatial member indices.")
        pair = tuple(sorted((i, j)))
        if pair in seen or math.dist(coords[i], coords[j]) < 1e-6:
            raise ValueError("Duplicate or short spatial member.")
        seen.add(pair)
        used.update(pair)
    if len(used) != len(nodes):
        raise ValueError("Every node must belong to a member.")
    return model


def _json_checked(value):
    if isinstance(value, np.ndarray):
        return _json_checked(value.tolist())
    if isinstance(value, np.generic):
        return _json_checked(value.item())
    if isinstance(value, dict):
        return {k: _json_checked(v) for k, v in value.items()}
    if isinstance(value, (list, tuple)):
        return [_json_checked(v) for v in value]
    if isinstance(value, float) and not math.isfinite(value):
        raise ValueError("Non-finite calculation result.")
    return value


def _validate_json_tree(v, depth=0):
    if depth > 20:
        raise ValueError("Request nesting limit exceeded.")
    if v is None or type(v) in (bool, str):
        return
    if type(v) in (int, float):
        if not _number(v):
            raise ValueError("Invalid or excessively large numeric value.")
        return
    if isinstance(v, list):
        if len(v) > MAX_VECTOR:
            raise ValueError("Request array limit exceeded.")
        for item in v:
            _validate_json_tree(item, depth + 1)
        return
    if isinstance(v, dict):
        if len(v) > 100 or any(type(k) is not str for k in v):
            raise ValueError("Invalid request object.")
        for item in v.values():
            _validate_json_tree(item, depth + 1)
        return
    raise ValueError("Only JSON data types are accepted.")


def load_request(path):
    """Read a bounded UTF-8 request and reject duplicate JSON keys."""
    with Path(path).open("rb") as f:
        raw = f.read(MAX_FILE_BYTES + 1)
    if len(raw) > MAX_FILE_BYTES:
        raise ValueError("Request exceeds 2 MB.")
    return json.loads(raw.decode("utf-8-sig"), object_pairs_hook=_unique_object)
