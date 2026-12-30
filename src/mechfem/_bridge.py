"""Compatibility transport for native hosts and the local web application."""

import json

from .core.service import operations  # Load built-in registry before transport.
from .core.registry import legacy_actions, operation
from .core.adapters.spatial import advanced
from .core.adapters.surfaces import plate_analysis, shell_analysis
from .core.adapters.exchange import (
    DxfBridgeError,
    AbaqusBridgeError,
    dxf_exchange,
    abaqus_exchange,
)

OFFLINE_ACTIONS = legacy_actions() | frozenset(
    ("verification", "analysis_catalogue", "analysis_run")
)


def calculate(request):
    """Legacy specialized forms keep their established result shapes."""
    spec = operation(request.get("action"))
    if not spec.legacy:
        raise ValueError("action")
    payload = {key: value for key, value in request.items() if key != "action"}
    # Old native forms intentionally retain their old adapters, validation,
    # and result shape; all new forms use the strict versioned API.
    return spec.handler(payload)


class Engine:
    def __init__(self, limit=8 * 1024 * 1024, vision_handler=None):
        self.vision_handler = vision_handler
        self.cache = {}
        self.limit = limit
        self.used = 0

    def respond_analysis(self, data):
        """One transport envelope for any registered analysis, no caching."""
        from .analysis import describe_api, run_analysis

        try:
            if data.get("action") == "analysis_catalogue":
                if set(data) != {"action"}:
                    raise ValueError("Invalid catalogue envelope.")
                result = describe_api()
            else:
                if set(data) != {"action", "request"}:
                    raise ValueError("Invalid analysis envelope.")
                result = run_analysis(data["request"])
            return json.dumps(result, allow_nan=False, separators=(",", ":"))
        except (ValueError, TypeError, ArithmeticError, RuntimeError, KeyError, IndexError) as exc:
            return json.dumps({"error": "analysis", "detail": str(exc)[:250]})

    def respond(self, raw):
        try:
            from .project import _unique_object

            data = json.loads(raw, object_pairs_hook=_unique_object)
            if not isinstance(data, dict):
                raise ValueError("invalid")
            if data.get("action") in ("analysis_catalogue", "analysis_run"):
                return self.respond_analysis(data)
            if data.get("action") == "verification":
                if set(data) != {"action", "case"}:
                    raise ValueError("invalid")
                from .verification import evaluate_case

                return json.dumps(evaluate_case(data["case"]), allow_nan=False)
            if data.get("action") == "vision":
                if self.vision_handler is None:
                    raise ValueError("invalid")
                return json.dumps(self.vision_handler(data), allow_nan=False)
            # File exchange is session-local but not memoized; avoid retaining source CAD text.
            if data.get("action") in ("dxf_read", "dxf_write", "abaqus_write"):
                return json.dumps(calculate(data), allow_nan=False)
            key = json.dumps(data, sort_keys=True, separators=(",", ":"), allow_nan=False)
            if key in self.cache:
                self.cache[key] = self.cache.pop(key)
                return self.cache[key]
            value = json.dumps(calculate(data), allow_nan=False, separators=(",", ":"))
            size = len(key) + len(value)
            if size <= self.limit:
                while self.used + size > self.limit or len(self.cache) >= 12:
                    first = next(iter(self.cache))
                    self.used -= len(first) + len(self.cache.pop(first))
                self.cache[key] = value
                self.used += size
            return value
        except DxfBridgeError as exc:
            return json.dumps({"error": "dxf", "detail": str(exc)[:250]})
        except AbaqusBridgeError as exc:
            return json.dumps({"error": "abaqus", "detail": str(exc)[:250]})
        except Exception as exc:
            code = str(exc)
            known = (
                "fixed",
                "steps",
                "parameters",
                "network",
                "key",
                "image",
                "geometry",
                "mechanism",
                "compression",
                "mesh",
                "nonlinear",
                "plate",
                "shell",
            )
            return json.dumps({"error": code if code in known else "invalid"})
