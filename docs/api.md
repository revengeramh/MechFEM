# Versioned analysis API (v1)

The canonical implementation is `mechfem.analysis.run_analysis`. It calls
existing numerical modules, not a second solver. The same validated envelope
is used by the headless CLI, the loopback HTTP host and the optional MCP
adapter. Introduced in MechFEM 1.1.0.

```python
import json
from mechfem.analysis import describe_api, run_analysis

with open("examples/api/cantilever-static.json", encoding="utf-8") as file:
    request = json.load(file)
print(run_analysis(request)["result"]["displacements"])
print(describe_api()["actions"]["static"])
```

```sh
mechfem capabilities
mechfem analyze examples/api/cantilever-static.json
mechfem analyze examples/api/rectangle-mesh.json
```

Requests contain integer `apiVersion: 1`, an `action` and action-specific
parameters. Result envelope: `apiVersion`, `action`, `resultScope`, and
`result`. The capability catalogue is machine-readable and documents required
and optional fields, input units, output scope and limits. It contains 23
operations:

| Group | Actions |
|---|---|
| Structure | static (2D/3D), space, modal, space_modal, buckle, nonlinear_truss, transient, sweep |
| Surface | plate, shell |
| Mesh | mesh_line, mesh_rectangle, mesh_cylinder, mesh_folded |
| Reproducibility | verification, abaqus_write, dxf_read, dxf_write |
| Engineering utilities | influence, moving_load_response, moving_load_envelope, fatigue, load_combinations |

Planar model coordinates are m, nodal forces kN, moments kN·m, area cm²,
second moment cm⁴, section modulus cm³ and E GPa. Spatial models additionally
use G GPa, J cm⁴ and explicit binary restraint arrays. Static nodal results
are SI; `resultScope` records other result conventions (e.g. transient
displacement in mm and time in s). These legacy project units are not the
same as the lower-level numerical modules' SI inputs. Never assume units from
a value or scale. Fatigue infinite life/repeats are encoded as JSON null;
no other non-finite result is permitted.

Input is limited to 2 MB, models to 100 nodes and 300 members, matrix input
to 300 DOFs, headless mesh to 10,000 nodes, and response to 4 MB. Older
numerical adapters impose tighter action-specific bounds (e.g. transient
step count and structured plate/shell mesh). Unknown fields, invalid geometry,
invalid integer/boolean types, duplicate JSON keys in files/HTTP, non-finite
values and unsupported actions reject. Schema validation alone does not
prove structural stability, solution accuracy or fitness for design. See
[CLI examples](cli.md), [mesh module](mesh.md) and [local HTTP](local-web.md).

This is a local interface, not a multi-user hosted API, certified structural
analysis product, CAD kernel or general-purpose nonlinear continuum solver.

## Development candidate

See the [registry-driven operation architecture](operation-architecture.md)
for the automatically discovered generic analysis console and field metadata.
