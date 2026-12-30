"""Registered exchange operations; core-only definitions."""

from ..adapters.exchange import abaqus_exchange, dxf_exchange
from ..registry import Field, register


@register(
    "abaqus_write",
    (
        Field("model", "model"),
        Field("poisson", optional=True),
        Field("allow_equivalent", "boolean", optional=True),
    ),
    "project units",
    "Abaqus-style SI INP text; explicitly limited subset",
    category="exchange",
    legacy=True,
)
def abaqus_write(r):
    return abaqus_exchange({"action": "abaqus_write", **r})


@register(
    "dxf_read",
    (
        Field("text", "string"),
        Field("unit", "string", optional=True, nullable=True),
        Field("ignore_unsupported", "boolean", optional=True),
    ),
    "explicit drawing unit or DXF metadata",
    "coordinates m",
    category="exchange",
    legacy=True,
)
def dxf_read(r):
    return dxf_exchange({"action": "dxf_read", **r})


@register(
    "dxf_write",
    (
        Field("nodes", "matrix", bounds=(2, 100, 2, 2)),
        Field("elements", "matrix", bounds=(1, 300, 2, 2), integer_items=True),
        Field("unit", "string", optional=True, nullable=True),
    ),
    "nodes m; requested drawing output unit",
    "DXF text",
    category="exchange",
    legacy=True,
)
def dxf_write(r):
    return dxf_exchange({"action": "dxf_write", **r})
