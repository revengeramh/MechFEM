# Registry-driven analysis architecture (development candidate)

## Objectives

- Define a supported calculation once, with its input types, units,
  constraints and numerical handler.
- Discover operations automatically in the CLI, API, local graphical
  interface and PWA; preserve the existing specialized engineering views.
- Keep numerical algorithms independent of user-interface and platform
  details; do not duplicate Python solver code for Android.
- Maintain version 1 request and result envelopes and legacy Python
  imports without changing numerical methods.

## Directory structure

```text
src/mechfem/
  core/
    registry.py          Operation/field contracts and catalogue
    service.py           Versioned validation/dispatch, response limit
    validation.py        JSON and project validation
    operations/          Cohesive operation definitions
      structures.py     Static, modal, spatial, buckling, dynamics
      surfaces.py       Plate and shell
      mesh.py           Structured mesh generators
      engineering.py    Influence, fatigue, load combinations
      exchange.py       DXF and Abaqus
      verification.py   Bounded analytical reference checks
    adapters/            Existing engineering-unit conventions
  solvers/
    planar/             Beam, frame, truss, convergence
    dynamic/            Modal, damping, time and frequency response
    surface/            Plate and shell formulations
    material/           Nonlinear truss, plasticity, fatigue
  geometry/             Mesh generation and project schema
  exchange/             DXF and Abaqus interchange
  visuals/              Plotting and legacy workbench
  analysis.py           Stable public facade
  _bridge.py            Compatibility host transport
windows/
  analysis-console.js   Shared schema-driven panel (all three UI hosts)
linux/                   Loopback HTTP and offline shell
android/                 Android platform adapter and shared composition
```

Root-level compatibility modules intentionally keep imports such as
`mechfem.beam` and `mechfem.mesh` working. They alias the implementation
module rather than copying numerical source. The root data assets remain
where the existing package and asset composer expect them.

## Add an operation

Within an appropriate file in `core/operations/`, register the fields
and handler together. For example, this illustrative calculation is not
a shipped operation:

```python
@register(
    "axial_stress",
    (Field("force"), Field("area")),
    "force N; area m²",
    "normal stress Pa",
    category="engineering",
)
def axial_stress(request):
    if request["area"] <= 0:
        raise ValueError("Area must be positive.")
    return {"stress": request["force"] / request["area"]}
```

No action-specific changes to CLI, HTTP service, Windows, Android, MCP
or PWA are needed. The existing family module is imported by the core.
If a genuinely new family is required, add an explicit module import to
`core/operations/__init__.py` so static packaging also includes it. Do
not auto-load arbitrary runtime modules or untrusted code.

The registry produces `describe_api()["actions"]`, including existing
required/optional names and per-field types for dynamic form creation.
The new **Advanced → Analysis console** discovers operations from
the executing Python host, builds fields and returns strict JSON results
that can be saved. Units and result scope are visible before running a
calculation; no missing engineering inputs are inferred.

```text
CLI capabilities / analyze ─────┐
Python API / MCP ────────────────┼── core/service.py
Local HTTP /api/analysis ────────┤         │
Shared UI / analysis_run ────────┘         ▼
                                      Registry
                                          │
                              Domain handler → solver
```

Specialized graphical sketching, result contours and model-specific
workflows remain in their existing interfaces. A new operation gains a
generic form and JSON output automatically; a bespoke graphical
visualization may still require UI work. Host-dependent Python
calculations require the local host in PWA mode; browser-only planar
static work remains available offline. No new public server is exposed.

## Compatibility and verification

- Existing 23 operations remain supported with their established input
  and output units.
- Specialized native forms retain legacy result shapes; their supported
  actions are derived from the registry.
- New host envelopes `analysis_catalogue` and `analysis_run` are generic
  and keep the original versioned request/output limits.
- A regression test registers a temporary new action in the core alone
  and executes it through Python, CLI, real loopback HTTP, Windows
  worker and Android Python adapter; JavaScript tests verify generic
  form construction and input types without naming that action.
- Native executable/APK rebuild, physical Android/Windows checks and the
  optional MCP SDK integration are separate release gates. This file is
  architectural documentation, not a certification of numerical fitness.
