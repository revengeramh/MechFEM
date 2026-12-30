"""Compatibility facade for the versioned analysis API.

New operations belong in the cohesive modules under core/operations.
"""

from .core.service import API_VERSION, MAX_RESPONSE_BYTES, describe_api, run_analysis
from .core.validation import (
    MAX_FILE_BYTES,
    MAX_VECTOR,
    _integer,
    _json_checked,
    _matrix,
    _number,
    _validate_json_tree,
    _vector,
    load_request,
    validate_model,
)

__all__ = ["API_VERSION", "describe_api", "load_request", "run_analysis", "validate_model"]
