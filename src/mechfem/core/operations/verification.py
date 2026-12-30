"""Registered verification operations; core-only definitions."""

from ...verification import run_suite
from ..registry import Field, register


@register(
    "verification",
    (Field("case", "string", optional=True, nullable=True),),
    "fixed reference cases; optional case ID",
    "per-metric reference units, tolerances and pass/fail/unsupported",
    category="verification",
)
def verification(r):
    return run_suite(r.get("case"))
