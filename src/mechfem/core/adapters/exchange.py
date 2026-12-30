"""Exchange bridge adapters."""

import numpy as np
from mechfem.exchange.dxf import read_dxf, write_dxf
from mechfem.exchange.abaqus_export import write_abaqus_inp


class DxfBridgeError(ValueError):
    pass


def dxf_exchange(request):
    try:
        unit = request.get("unit")
        if unit is not None and not isinstance(unit, str):
            raise ValueError("Invalid drawing units.")
        if request["action"] == "dxf_read":
            text = request["text"]
            if not isinstance(text, str) or len(text) > 1000000:
                raise ValueError("DXF file exceeds 1 million characters.")
            ignore = request.get("ignore_unsupported", False)
            return read_dxf(
                text, unit=unit, ignore_unsupported=ignore, max_nodes=100, max_elements=300
            )
        nodes, edges = request["nodes"], request["elements"]
        if len(nodes) > 100 or len(edges) > 300:
            raise ValueError("DXF exceeds desktop model limits.")
        return {"text": write_dxf(nodes, edges, unit=unit or "m")}
    except (ValueError, TypeError, KeyError, IndexError, OverflowError) as exc:
        raise DxfBridgeError(str(exc)) from exc


class AbaqusBridgeError(ValueError):
    pass


def abaqus_exchange(request):
    try:
        model = request["model"]
        kind = model["kind"]
        if kind not in ("truss", "beam", "frame", "truss3", "frame3"):
            raise ValueError("Unsupported model type.")
        spatial = kind in ("truss3", "frame3")
        beam = kind in ("beam", "frame", "frame3")
        rows = np.asarray(model["nodes"], float)
        edges = np.asarray(model["edges"], float)
        section = np.asarray(model["section"], float)
        if (
            rows.ndim != 2
            or rows.shape[1] != (9 if spatial else 6)
            or not 2 <= len(rows) <= 100
            or edges.ndim != 2
            or edges.shape[1] != (2 if spatial else 4)
            or not 1 <= len(edges) <= 300
            or section.shape != ((6,) if spatial else (4,))
            or not np.isfinite(rows).all()
            or not np.isfinite(edges).all()
            or not np.isfinite(section).all()
            or np.any(section <= 0)
            or not np.isin(edges[:, :2], np.arange(len(rows))).all()
        ):
            raise ValueError("Invalid desktop model data.")
        d = (6 if beam else 3) if spatial else (3 if beam else 2)
        E, A = section[0] * 1e9, section[1] * 1e-4
        frame = None
        q = None
        if spatial:
            mask = np.asarray(model["fixed"])
            if (
                mask.shape != (len(rows), d)
                or not np.isin(mask, (0, 1)).all()
                or (not beam and np.any(rows[:, 6:]))
            ):
                raise ValueError("Invalid spatial restraints or truss rotations.")
            x = rows[:, :3]
            F = rows[:, 3 : 3 + d] * 1000
            fixed = np.flatnonzero(mask.ravel())
            if beam:
                frame = (section[2] * 1e-8, section[3] * 1e-8, section[4] * 1e9, section[5] * 1e-8)
        else:
            if (
                not np.isin(rows[:, 2], np.arange(5)).all()
                or (
                    not beam
                    and (np.any(rows[:, 2] == 3) or np.any(rows[:, 5]) or np.any(edges[:, 2:]))
                )
                or (kind == "beam" and np.any(rows[:, 1]))
            ):
                raise ValueError("Invalid planar restraints or truss loads.")
            x = rows[:, :2]
            F = rows[:, 3 : 3 + d] * 1000
            locks = [[], [0, 1], [1], [0, 1, 2], [0]]
            fixed = [d * i + j for i, row in enumerate(rows) for j in locks[int(row[2])] if j < d]
            if beam:
                frame = section[2] * 1e-8
                q = edges[:, 2:] * 1000
        deck = write_abaqus_inp(
            x,
            edges[:, :2].astype(int),
            E,
            A,
            F,
            fixed,
            frame=frame,
            poisson=request.get("poisson", 0.3),
            distributed=q,
            allow_equivalent=request.get("allow_equivalent", False),
        )
        return {
            "text": deck,
            "equivalent_members": int(np.count_nonzero(q[:, 0] != q[:, 1])) if q is not None else 0,
        }
    except (ValueError, TypeError, KeyError, IndexError, OverflowError) as exc:
        raise AbaqusBridgeError(str(exc)) from exc
