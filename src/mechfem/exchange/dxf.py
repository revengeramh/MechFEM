"""Scoped ASCII DXF exchange for planar, straight member centerlines only."""

import math
import numpy as np

_UNIT_METERS = {"in": 0.0254, "ft": 0.3048, "mm": 0.001, "cm": 0.01, "m": 1.0, "yd": 0.9144}
_DXF_UNITS = {1: "in", 2: "ft", 4: "mm", 5: "cm", 6: "m", 10: "yd"}


def _pairs(text):
    if not isinstance(text, str) or "\x00" in text or text.startswith("AutoCAD Binary DXF"):
        raise ValueError("Only text ASCII DXF is supported.")
    lines = text.lstrip("\ufeff").splitlines()
    while lines and not lines[-1].strip():
        lines.pop()
    if not lines or len(lines) % 2:
        raise ValueError("Incomplete DXF group-code pairs.")
    try:
        pairs = [(int(lines[i].strip()), lines[i + 1].strip()) for i in range(0, len(lines), 2)]
    except ValueError as exc:
        raise ValueError("Invalid DXF group code.") from exc
    if any(k < 0 or k > 1071 for k, _ in pairs):
        raise ValueError("Invalid DXF group code range.")
    return [(k, v) for k, v in pairs if k != 999]


def _sections(pairs):
    result = {}
    i = 0
    while i < len(pairs):
        if pairs[i] == (0, "EOF"):
            if i != len(pairs) - 1:
                raise ValueError("Unexpected data after DXF EOF.")
            return result
        if pairs[i] != (0, "SECTION") or i + 1 >= len(pairs) or pairs[i + 1][0] != 2:
            raise ValueError("Incorrect DXF section header.")
        name = pairs[i + 1][1]
        i += 2
        start = i
        while i < len(pairs) and pairs[i] != (0, "ENDSEC"):
            i += 1
        if i == len(pairs) or name in result:
            raise ValueError("Missing or duplicate DXF section.")
        result[name] = pairs[start:i]
        i += 1
    raise ValueError("Missing DXF EOF marker.")


def _number(record, key, default=None):
    values = [v for k, v in record if k == key]
    if not values:
        if default is not None:
            return default
        raise ValueError(f"DXF entity missing group {key}.")
    if len(values) != 1:
        raise ValueError(f"Duplicate DXF entity group {key}.")
    try:
        x = float(values[0])
    except ValueError as exc:
        raise ValueError(f"Invalid DXF numeric group {key}.") from exc
    if not math.isfinite(x):
        raise ValueError("Non-finite DXF value.")
    return x


def _integer(record, key, default=None):
    x = _number(record, key, default)
    if int(x) != x:
        raise ValueError(f"DXF group {key} must be an integer.")
    return int(x)


def _planar(record, scale, tol, z_groups):
    normal = [_number(record, k, v) for k, v in ((210, 0), (220, 0), (230, 1))]
    if not np.allclose(normal, [0, 0, 1], atol=1e-12, rtol=0):
        raise ValueError("Non-default DXF extrusion/OCS is unsupported.")
    if any(abs(_number(record, k, 0) * scale) > tol for k in z_groups):
        raise ValueError("Nonplanar DXF geometry is unsupported.")
    if _integer(record, 67, 0) != 0 or any(k == 410 and v.lower() != "model" for k, v in record):
        raise ValueError("DXF paper-space geometry is unsupported.")
    if any(k == 42 and (not math.isfinite(float(v)) or float(v) != 0) for k, v in record):
        raise ValueError("Curved DXF polyline bulges are unsupported.")


def _records(entities):
    output = []
    for k, v in entities:
        if k == 0:
            output.append((v, []))
        elif output:
            output[-1][1].append((k, v))
        else:
            raise ValueError("Malformed DXF entity section.")
    return output


def _declared_unit(header):
    matches = [i for i, p in enumerate(header) if p == (9, "$INSUNITS")]
    if not matches:
        return 0
    if len(matches) != 1:
        raise ValueError("Duplicate DXF INSUNITS.")
    i = matches[0]
    data = []
    for k, v in header[i + 1 :]:
        if k == 9:
            break
        data.append((k, v))
    code = _integer(data, 70)
    if code < 0:
        raise ValueError("Invalid DXF unit code.")
    return code


def read_dxf(
    text,
    *,
    unit=None,
    tolerance=1e-7,
    ignore_unsupported=False,
    max_nodes=10000,
    max_elements=20000,
):
    """Parse ASCII LINE, straight LWPOLYLINE and legacy 2D POLYLINE centerlines.

    Result nodes are in metres, edges are zero-based. ``unit`` is an explicit
    override (m/mm/cm/in/ft/yd); otherwise use supported $INSUNITS. Unitless or
    unknown units require an explicit override. Merge endpoints within the
    stated tolerance, remove duplicate edges and report the count. Crossings
    are not split. Unknown entities require explicit ignore_unsupported=True;
    recognized curved, paper-space or nonplanar geometry is always rejected.
    """
    tol = float(tolerance)
    if (
        not math.isfinite(tol)
        or not 1e-12 <= tol <= 1
        or type(max_nodes) is not int
        or type(max_elements) is not int
        or min(max_nodes, max_elements) < 1
        or type(ignore_unsupported) is not bool
    ):
        raise ValueError("Invalid DXF import limits or tolerance.")
    sections = _sections(_pairs(text))
    declared_code = _declared_unit(sections.get("HEADER", []))
    declared = _DXF_UNITS.get(declared_code)
    chosen = declared if unit is None else unit
    if chosen not in _UNIT_METERS:
        raise ValueError("DXF units are unknown; explicitly select drawing units.")
    if "ENTITIES" not in sections:
        raise ValueError("DXF ENTITIES section missing.")
    scale = _UNIT_METERS[chosen]
    nodes = []
    edges = []
    seen = set()
    cells = {}
    duplicates = 0
    unsupported = {}

    def getnode(p):
        p = (p[0] * scale, p[1] * scale)
        if not all(math.isfinite(v) and math.isfinite(v / tol) for v in p):
            raise ValueError("DXF coordinates exceed numerical range.")
        key = tuple(math.floor(v / tol) for v in p)
        matches = []
        for i in (-1, 0, 1):
            for j in (-1, 0, 1):
                matches.extend(
                    k
                    for k in cells.get((key[0] + i, key[1] + j), [])
                    if math.dist(nodes[k], p) <= tol
                )
        if len(matches) > 1:
            raise ValueError("Ambiguous DXF endpoint merge; reduce tolerance.")
        if matches:
            return matches[0]
        if len(nodes) >= max_nodes:
            raise ValueError("DXF node count exceeds import limit.")
        i = len(nodes)
        nodes.append(p)
        cells.setdefault(key, []).append(i)
        return i

    def segment(a, b):
        nonlocal duplicates
        i, j = getnode(a), getnode(b)
        if i == j:
            raise ValueError("Zero-length DXF member at merge tolerance.")
        key = tuple(sorted((i, j)))
        if key in seen:
            duplicates += 1
            return
        if len(edges) >= max_elements:
            raise ValueError("DXF member count exceeds import limit.")
        seen.add(key)
        edges.append((i, j))

    def polyline(vertices, closed):
        if len(vertices) < 2:
            raise ValueError("DXF polyline needs two vertices.")
        for a, b in zip(vertices, vertices[1:]):
            segment(a, b)
        if closed and math.dist(vertices[-1], vertices[0]) * scale > tol:
            segment(vertices[-1], vertices[0])

    records = _records(sections["ENTITIES"])
    i = 0
    while i < len(records):
        kind, record = records[i]
        i += 1
        if kind == "LINE":
            _planar(record, scale, tol, (30, 31, 39))
            segment(
                (_number(record, 10), _number(record, 20)),
                (_number(record, 11), _number(record, 21)),
            )
        elif kind == "LWPOLYLINE":
            _planar(record, scale, tol, (38, 39))
            flags = _integer(record, 70, 0)
            if flags & ~129:
                raise ValueError("Unsupported DXF polyline flags.")
            verts = []
            for k, v in record:
                if k == 10:
                    verts.append([float(v), None])
                elif k == 20:
                    if not verts or verts[-1][1] is not None:
                        raise ValueError("Malformed DXF polyline vertex.")
                    verts[-1][1] = float(v)
            if len(verts) != _integer(record, 90) or any(
                y is None or not math.isfinite(x) or not math.isfinite(y) for x, y in verts
            ):
                raise ValueError("Malformed DXF polyline coordinates or vertex count.")
            polyline(verts, flags & 1)
        elif kind == "POLYLINE":
            _planar(record, scale, tol, (30, 39))
            flags = _integer(record, 70, 0)
            if flags & ~129:
                raise ValueError("Unsupported DXF legacy polyline flags.")
            verts = []
            while i < len(records) and records[i][0] == "VERTEX":
                v = records[i][1]
                i += 1
                _planar(v, scale, tol, (30, 39))
                if _integer(v, 70, 0) != 0:
                    raise ValueError("Unsupported DXF legacy vertex flags.")
                verts.append((_number(v, 10), _number(v, 20)))
            if i >= len(records) or records[i][0] != "SEQEND":
                raise ValueError("DXF POLYLINE sequence not terminated.")
            i += 1
            polyline(verts, flags & 1)
        elif kind in ("VERTEX", "SEQEND"):
            raise ValueError("Unexpected DXF vertex/sequence marker.")
        else:
            if not ignore_unsupported:
                raise ValueError(f"Unsupported DXF entity: {kind}.")
            unsupported[kind] = unsupported.get(kind, 0) + 1
    if not edges:
        raise ValueError("No supported DXF member centerlines found.")
    return dict(
        nodes=[list(p) for p in nodes],
        elements=[list(e) for e in edges],
        declared_unit_code=declared_code,
        declared_unit=declared,
        unit=chosen,
        tolerance_m=tol,
        duplicate_edges=duplicates,
        ignored_entities=unsupported,
    )


def write_dxf(nodes, elements, *, unit="m"):
    """Write a planar centerline ASCII DXF (R2000 LINE entities). Input is SI m."""
    x = np.asarray(nodes, float)
    e = np.asarray(elements)
    if (
        unit not in _UNIT_METERS
        or x.ndim != 2
        or x.shape[1] != 2
        or len(x) < 2
        or not np.isfinite(x).all()
        or e.ndim != 2
        or e.shape[1] != 2
        or not len(e)
        or e.dtype.kind not in "iu"
        or np.any(e < 0)
        or np.any(e >= len(x))
        or np.any(e[:, 0] == e[:, 1])
        or len({tuple(sorted(row)) for row in e}) != len(e)
        or len(np.unique(e)) != len(x)
        or len(np.unique(x, axis=0)) != len(x)
    ):
        raise ValueError(
            "Invalid DXF export geometry or unit; isolated/coincident nodes are not representable."
        )
    if any(np.array_equal(x[i], x[j]) for i, j in e):
        raise ValueError("Zero-length DXF export member.")
    points = x / _UNIT_METERS[unit]
    if not np.isfinite(points).all():
        raise ValueError("DXF export coordinates overflow.")
    pairs = [
        (0, "SECTION"),
        (2, "HEADER"),
        (9, "$ACADVER"),
        (1, "AC1015"),
        (9, "$INSUNITS"),
        (70, next(k for k, v in _DXF_UNITS.items() if v == unit)),
        (0, "ENDSEC"),
        (0, "SECTION"),
        (2, "TABLES"),
        (0, "ENDSEC"),
        (0, "SECTION"),
        (2, "BLOCKS"),
        (0, "ENDSEC"),
        (0, "SECTION"),
        (2, "ENTITIES"),
    ]
    for i, j in e:
        a, b = points[i], points[j]
        pairs.extend(
            [
                (0, "LINE"),
                (100, "AcDbEntity"),
                (8, "0"),
                (100, "AcDbLine"),
                (10, repr(float(a[0]))),
                (20, repr(float(a[1]))),
                (30, 0),
                (11, repr(float(b[0]))),
                (21, repr(float(b[1]))),
                (31, 0),
            ]
        )
    pairs.extend([(0, "ENDSEC"), (0, "EOF")])
    return "\n".join(str(v) for p in pairs for v in p) + "\n"
