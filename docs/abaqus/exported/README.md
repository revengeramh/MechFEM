# Actual Abaqus INP-export verification (2026-12-23)

The five decks in this directory were generated directly by the MechFEM
exporter and all five completed a real Abaqus/Standard 2023 analysis on Windows.
The results below are observed ODB values; the reference values are independent
closed-form elastic formulas in `examples/abaqus_export_validation.py`.

| Deck | Reference displacement (m) | Observed displacement (m) |
|---|---:|---:|
| `mf_truss2` (T2D2), tip Ux | 0.0002 | 0.00019999999495 |
| `mf_truss3` (T3D2), tip Ux | 0.0002 | 0.00019999999495 |
| `mf_beam2` (B23 uniform load), tip Uy | −0.00125 | −0.00124999997206 |
| `mf_frame3` (B33), tip Uz | −0.002 | −0.00200000009499 |
| `mf_varying` (B23 equivalent nodal loads), tip Uy | −0.00091666666667 | −0.00091666664230 |

All 20 nonzero compared results (including the other spatial translations,
rotations, and support forces/moments) have a maximum relative difference of
0.00000475% against the analytical reference. ODB numeric precision limits
these comparisons. Both truss jobs emitted the generic non-unity thickness
warning applicable to 2D contact interactions; no contact or interaction
surfaces were present. All jobs completed successfully. Only U and RF were
recorded for the planar beam jobs in this output; no planar rotation or
moment ODB comparison is claimed. The varying-load deck preserves the nodal
solution, not interior stress recovery. These simple benchmarks do not
establish accuracy or correctness for arbitrary structures or certify designs.

## Reproduction

Run `python -m examples.abaqus_export_validation` from the checkout to compare
the archived observations to the analytical formulas and confirm the deck
generation. To run Abaqus yourself, create a new empty directory, copy the five
`.inp` decks and `extract_odb.py` into it, and from that directory run:

```powershell
foreach ($job in 'mf_truss2','mf_truss3','mf_beam2','mf_frame3','mf_varying') {
    abaqus "job=$job" cpus=1 interactive
    abaqus python extract_odb.py $job
}
```

Abaqus is commercial software; use your authorized installation. No machine
or license metadata is included in this archive.
