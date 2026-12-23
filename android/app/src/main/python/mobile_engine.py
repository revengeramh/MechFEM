"""Android JSON adapter for the exact MechFEM 1.0.1 engine."""
import json
from engine import Engine

_engine = Engine()
_ALLOWED = frozenset(("abaqus_write", "dxf_read", "dxf_write", "shell",
                      "plate", "space", "buckle", "space_modal",
                      "nonlinear_truss", "modal", "sweep", "transient"))

def respond(raw):
    if not isinstance(raw, str) or len(raw) > 6_000_000:
        return '{"error":"invalid"}'
    try:
        payload = json.loads(raw)
        if not isinstance(payload, dict) or payload.get("action") not in _ALLOWED:
            return '{"error":"invalid"}'
        return _engine.respond(raw)
    except (ValueError, TypeError):
        return '{"error":"invalid"}'
