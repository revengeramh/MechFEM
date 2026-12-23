# Comparing MechFEM with Abaqus/Standard 2023

Four input decks were run with Abaqus/Standard 2023. MechFEM reproduced 28 nonzero quantities with a maximum relative difference of **0.000471%** against the printed tables. The comparison uses the [Python implementation](../../examples/abaqus_comparison.py). All models use SI units, a linear elastic material with E = 200 GPa, and no self-weight.

| Model | Quantity | MechFEM | Abaqus | Values checked |
|---|---|---:|---:|---:|
| [Bridge, T2D2](bridge.inp) | U2 at midspan (mm) | −0.0965625 | −0.0965625 | 4 |
| [Tripod, T3D2](tripod.inp) | U3 at the apex (mm) | −0.0230773113 | −0.023077311 | 9 |
| [Space cantilever, B33](cantilever.inp) | Twist at free end (rad) | 0.000577200577 | 0.00057720058 | 12 |
| [Pinned column, B23](column.inp) | First load multiplier | 175.4599953 | 175.46 | 3 |

[Download all 28 comparisons](comparison.csv) · [Inspect the printed rows](reports/) · [Review the tests](../../tests/test_advanced.py)

## What was compared

- The seven-member bridge carries 15 kN at the center. The checks cover vertical movement, top chord stress and both vertical reactions. The [hand calculation](../bridge-depth.md) uses virtual work.
- Three pin-jointed bars meet at (0, 0, 3) m. The apex load is (2, −3, −12) kN. Compare the three translations, three vertical support reactions and three member stresses.
- A 4 m cantilever along global X carries a three-component tip force and a 1 kN·m torque. Compare all six free-end displacements and rotations and all six fixed-end reactions and moments.
- A 3 m pinned column has a 0.12 m by 0.20 m rectangular section and 16 elements. The compressive reference force is 100 kN. Compare the first three multipliers. The first gives a linear elastic critical load of about 17.546 MN. This idealization excludes yielding, imperfections and postbuckling. See the [Abaqus beam buckling example](https://docs.software.vt.edu/abaqusv2026/English/SIMACAEBMKRefMap/simabmk-c-beambuckle.htm) for context.

The truss jobs printed a thickness warning about surface interactions. Neither input contains contact or interaction surfaces. All four runs completed. The largest discrepancy occurs in a printed tripod stress. The relative difference is the absolute difference divided by the absolute Abaqus value. Printed precision limits this comparison. These cases do not establish a general solver accuracy or certify a design.

## Reproduce the check

From a checkout with MechFEM installed, run `python -m examples.abaqus_comparison`. It uses short excerpts of the original numerical tables, with machine and license metadata omitted. The comparison stops if any relative difference exceeds 0.005%.

To regenerate the tables with a licensed installation of Abaqus, use an empty working directory and the supplied decks. From the repository root in PowerShell, run

```powershell
$job = New-Item -ItemType Directory abaqus-check
Copy-Item docs/abaqus/*.inp $job
Push-Location $job
foreach ($name in 'bridge','tripod','cantilever','column') {
    abaqus "job=$name" cpus=1 interactive
}
Pop-Location
python -m examples.abaqus_comparison abaqus-check
```

The reader expects the English .dat table headings produced by these input decks. No Abaqus installation is needed for the bundled Windows analyses.

## INP exporter verification (0.9 development)

[Five newly generated INP exporter benchmarks](exported/README.md) were also
run in Abaqus/Standard 2023; all converged and 20 observed ODB quantities
agreed with independent analytical references within 0.00001%. These are
separate from the older four input decks above.
