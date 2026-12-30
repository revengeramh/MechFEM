"""Optional local-only MCP adapter. No AI model, web server, or file tools.

The official Python MCP SDK is an extra dependency. An LLM client can call
only deterministic, bounded calculations using JSON it explicitly supplies.
"""

from __future__ import annotations
from threading import Lock
from typing import Any
import sys

from .analysis import describe_api, run_analysis, validate_model, _validate_json_tree


def create_server():
    if sys.version_info < (3, 11):
        raise RuntimeError("The optional MCP interface requires Python 3.11 or newer.")
    try:
        from mcp.server import MCPServer
        from mcp.types import ToolAnnotations
    except ImportError as exc:
        raise RuntimeError('Install the optional SDK with pip install "mechfem[mcp]".') from exc
    server = MCPServer(
        "MechFEM",
        version="1",
        log_level="WARNING",
        instructions="Local deterministic engineering calculations. Supply explicit geometry, units, material and loads. "
        "Read capabilities first. Results are not a structural safety certification. "
        "No filesystem, network or model editing tools; user controls what data their client shares.",
    )
    read_only = ToolAnnotations(
        readOnlyHint=True, destructiveHint=False, idempotentHint=True, openWorldHint=False
    )
    lock = Lock()

    @server.tool(annotations=read_only)
    def mechfem_capabilities() -> dict[str, Any]:
        """List supported action schemas, engineering units and calculation limits."""
        return describe_api()

    @server.tool(annotations=read_only)
    def mechfem_validate_model(model: dict[str, Any]) -> dict[str, Any]:
        """Validate an explicitly supplied project object, not its structural stability."""
        _validate_json_tree(model)
        checked = validate_model(model)
        return {
            "valid": True,
            "kind": checked["kind"],
            "nodes": len(checked["nodes"]),
            "members": len(checked["edges"]),
            "scope": "schema only, not stability",
        }

    @server.tool(annotations=read_only)
    def mechfem_analyze(request: dict[str, Any]) -> dict[str, Any]:
        """Run one bounded v1 analysis. Required apiVersion=1 and a supported action.

        Use mechfem_capabilities for parameters/units. Never infer missing loads,
        constraints or material data. Output is deterministic numerical evidence.
        """
        if not lock.acquire(blocking=False):
            raise ValueError("Another analysis is running; retry after it completes.")
        try:
            return run_analysis(request)
        finally:
            lock.release()

    @server.tool(annotations=read_only)
    def mechfem_verify(case: str | None = None) -> dict[str, Any]:
        """Run named built-in analytical reference cases, not arbitrary supplied references."""
        req = {"apiVersion": 1, "action": "verification"}
        if case is not None:
            req["case"] = case
        return mechfem_analyze(req)

    return server


def main():
    # Deliberately expose stdio only, not an HTTP listener or an AI provider.
    create_server().run(transport="stdio")
    return 0


if __name__ == "__main__":
    sys.exit(main())
