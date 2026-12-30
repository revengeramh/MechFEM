"""Command-line entry point for versioned project and analysis APIs."""

import argparse
import json
import sys

import numpy as np

from .project import load_project, solve_project


def main(argv=None):
    parser = argparse.ArgumentParser(
        prog="mechfem", description="Headless planar .mfem project verification and analysis."
    )
    sub = parser.add_subparsers(dest="action", required=True)
    for action, help_text in (
        ("validate", "Check supported project schema (not structural stability)."),
        ("solve", "Solve a planar project and write SI JSON results to stdout."),
    ):
        command = sub.add_parser(action, help=help_text)
        command.add_argument("project", help="Path to a .mfem or legacy JSON file.")
    analyze = sub.add_parser("analyze", help="Run a versioned analysis request from UTF-8 JSON.")
    analyze.add_argument("request", help="Path to a validated analysis request JSON file.")
    sub.add_parser("capabilities", help="Show supported headless actions, units and limits.")
    sub.add_parser(
        "mcp", help="Start the optional read-only MCP server over local stdio (Python 3.11+)."
    )
    verify = sub.add_parser(
        "verify", help="Run fixed analytical verification cases (Python engine)."
    )
    verify.add_argument("--case", help="Run one case by ID instead of the full suite.")
    options = parser.parse_args(argv)
    try:
        if options.action == "mcp":
            from .mcp_server import main as mcp_main

            return mcp_main()
        if options.action in ("analyze", "capabilities"):
            from .analysis import run_analysis, load_request, describe_api

            result = (
                describe_api()
                if options.action == "capabilities"
                else run_analysis(load_request(options.request))
            )
            print(json.dumps(result, indent=2, allow_nan=False))
            return 0
        if options.action == "verify":
            from .verification import run_suite

            report = run_suite(options.case)
            print(json.dumps(report, indent=2, allow_nan=False))
            return 1 if report["counts"]["fail"] or report["counts"]["error"] else 0
        model = load_project(options.project)
        if options.action == "validate":
            result = {
                "valid": True,
                "kind": model["kind"],
                "nodes": len(model["nodes"]),
                "members": len(model["edges"]),
                "scope": "input schema only",
            }
        else:
            result = solve_project(model)
        print(json.dumps(result, indent=2, allow_nan=False))
        return 0
    except (
        OSError,
        ValueError,
        TypeError,
        OverflowError,
        RecursionError,
        KeyError,
        IndexError,
        RuntimeError,
        np.linalg.LinAlgError,
    ) as exc:
        print(f"MechFEM: {exc}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    sys.exit(main())
