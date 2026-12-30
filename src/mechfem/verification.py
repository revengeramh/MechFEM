"""Live, bounded verification of fixed benchmark cases."""

from copy import deepcopy
import math
from .project import solve_project
from .verification_cases import CASES

INDEX = {case["id"]: case for case in CASES}


def list_cases():
    """Return a fresh copy; clients cannot change the reference catalogue."""
    return deepcopy(CASES)


def assess(metric, actual):
    expected = metric["ref"]
    limit = metric["atol"] + metric["rtol"] * abs(expected)
    if actual is None:
        return {
            "actual": None,
            "reference": expected,
            "absoluteError": None,
            "relativeError": None,
            "limit": limit,
            "status": "unsupported",
        }
    if not math.isfinite(actual):
        return {
            "actual": None,
            "reference": expected,
            "absoluteError": None,
            "relativeError": None,
            "limit": limit,
            "status": "error",
        }
    error = abs(actual - expected)
    return {
        "actual": actual,
        "reference": expected,
        "absoluteError": error,
        "relativeError": error / abs(expected) if expected else None,
        "limit": limit,
        "status": "pass" if error <= limit else "fail",
    }


def evaluate_case(case_id):
    """Run the canonical Python engine, never accept model/reference injection."""
    if not isinstance(case_id, str) or case_id not in INDEX:
        raise ValueError("Unknown verification case.")
    case = INDEX[case_id]
    try:
        if case["mode"] == "modal":
            from ._bridge import calculate

            result = calculate(
                {"action": "modal", "model": deepcopy(case["model"]), "rho": case["rho"]}
            )
        else:
            result = solve_project(deepcopy(case["model"]))
        rows = []
        for metric in case["metrics"]:
            key, i, k = metric["key"], metric["index"], metric["component"]
            actual = None
            if metric["python"]:
                if key == "displacement":
                    actual = result["displacements"][i][k] * (1000 if k < 2 else 1)
                elif key == "reaction":
                    actual = result["reactions"][i][k] / 1000
                elif key == "axial":
                    actual = result["memberAxialForces_N"][i] / 1000
                elif key == "frequency":
                    actual = result["hz"][i]
            rows.append(assess(metric, actual))
        return {"case": case_id, "engine": "python", "rows": rows}
    except Exception:
        # A calculation failure is never counted as a pass or an unsupported metric.
        rows = [
            dict(assess(m, None), status="error" if m["python"] else "unsupported")
            for m in case["metrics"]
        ]
        return {"case": case_id, "engine": "python", "rows": rows}


def run_suite(case_id=None):
    results = [evaluate_case(c["id"]) for c in CASES if case_id is None or c["id"] == case_id]
    if not results:
        raise ValueError("Unknown verification case.")
    counts = {status: 0 for status in ("pass", "fail", "error", "unsupported")}
    for result in results:
        for row in result["rows"]:
            counts[row["status"]] += 1
    return {
        "schemaVersion": 1,
        "scope": "fixed analytical reference checks",
        "counts": counts,
        "results": results,
        "cases": [deepcopy(INDEX[r["case"]]) for r in results],
    }
