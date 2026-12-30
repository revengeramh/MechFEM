"""The versioned analysis service shared by every interface."""

import json

from . import operations  # Load trusted built-in registrations.
from .registry import catalogue, operation
from .validation import (
    MAX_FILE_BYTES,
    _integer,
    _json_checked,
    _validate_json_tree,
)

API_VERSION = 1
MAX_RESPONSE_BYTES = 4_000_000


def describe_api():
    """Expose the current registered operations and engineering limitations."""
    return {
        "apiVersion": API_VERSION,
        "requestEncoding": "UTF-8 JSON",
        "projectUnits": {
            "planar": (
                "x,y m; Fx,Fy kN; M kN·m; E GPa; A cm²; I cm⁴; "
                "section modulus cm³; distributed load kN/m"
            ),
            "spatial": ("x,y,z m; force kN; moment kN·m; E,G GPa; A cm²; Iy,Iz,J cm⁴"),
        },
        "actions": catalogue(),
        "limits": {
            "requestBytes": MAX_FILE_BYTES,
            "projectNodes": 100,
            "projectElements": 300,
            "matrixDofs": 300,
            "headlessMeshNodes": 10_000,
            "responseBytes": MAX_RESPONSE_BYTES,
        },
        "scope": (
            "Existing supported solvers only; no inferred loads, material, "
            "safety certification, network or filesystem writes."
        ),
    }


def run_analysis(request):
    """Validate a v1 request, dispatch its registered operation and bound JSON."""
    _validate_json_tree(request)
    if not isinstance(request, dict) or not _integer(
        request.get("apiVersion"), API_VERSION, API_VERSION
    ):
        raise ValueError("Required apiVersion: 1.")
    if len(json.dumps(request, allow_nan=False).encode()) > MAX_FILE_BYTES:
        raise ValueError("Request exceeds 2 MB.")
    spec = operation(request.get("action"))
    payload = {k: v for k, v in request.items() if k not in ("apiVersion", "action")}
    output = {
        "apiVersion": API_VERSION,
        "action": spec.name,
        "resultScope": spec.result_scope,
        "result": _json_checked(spec.execute(payload)),
    }
    if len(json.dumps(output, allow_nan=False).encode()) > MAX_RESPONSE_BYTES:
        raise ValueError("Analysis result exceeds 4 MB interface limit.")
    return output
