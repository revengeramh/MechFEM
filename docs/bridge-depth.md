# Bridge truss verification

[MechFEM](../README.md) · [Run the example](../examples/bridge_depth.py) · [View the 2 m model](images/bridge.png)

A 15 kN downward force acts at joint B. How much does reducing the depth change the axial force in DE and the deflection of B?

## Model

The ideal truss has pin joints. Every bar has $E = 200$ GPa and $A = 50$ cm², so $EA = 10^9$ N. The horizontal span is $L = 6$ m. The variable depth is $h$. The only applied load is $P = 15{,}000$ N.

| Joint | x (m) | y (m) | Restraint or load |
|---|---:|---:|---|
| A | 0 | 0 | Pin, x and y fixed |
| B | 3 | 0 | Downward point load |
| C | 6 | 0 | Roller, y fixed |
| D | 1.5 | $h$ | Free |
| E | 4.5 | $h$ | Free |

Members AB and BC form the bottom chord. Members AD, DB, BE and EC are diagonals. Member DE is the top chord. There is no self-weight in this example.

## 1. Find the reactions

Taking moments about A gives $C_y L = P L/2$. Vertical and horizontal force balance then give $A_y = C_y = P/2$ and $A_x = 0$. Both vertical reactions are 7.5 kN for every depth.

## 2. Cut the truss

Pass a section through AB, DB and DE. Keep the left part. The lines of action of AB and DB intersect at B, so taking moments about B eliminates both unknowns. Assume tension is positive.

$$
-A_y L/2 - N_{DE} h = 0
\quad\Longrightarrow\quad
N_{DE} = -\frac{PL}{4h}
$$

At $h=2$ m, the result is −11.25 kN. At $h=1$ m it is −22.50 kN. The negative sign means compression. The load and span fix the moment at 22.5 kN·m, so the chord force varies inversely with depth.

## 3. Check the displacement by virtual work

Let $d=\sqrt{(L/4)^2+h^2}$ be the diagonal length. Resolving forces at A gives the bottom chord tension $N_b=PL/(8h)$ and the diagonal force magnitude $N_w=Pd/(2h)$. Symmetry and vertical equilibrium at D give the same magnitude in all four diagonals.

For a unit load applied downward at B, each member force scales to $N_i/P$. The downward displacement magnitude is

$$
\delta_B = \sum_i \frac{N_i^2 L_i}{EA P}
= \frac{N_{DE}^2 L/2 + N_b^2 L + 4N_w^2 d}{EA P}.
$$

| Depth (m) | Analytic DE (kN) | FEM DE (kN) | Virtual work at B (mm) | FEM at B (mm) |
|---:|---:|---:|---:|---:|
| 1.0 | −22.500 | −22.500 | 0.239760 | 0.239760 |
| 1.5 | −15.000 | −15.000 | 0.131140 | 0.131140 |
| 2.0 | −11.250 | −11.250 | 0.0965625 | 0.0965625 |

The deflection increases by about 2.48 times when the depth is halved. Changing the depth changes the lengths and inclinations of the diagonals as well as the chord forces.

## 4. Compare the implementations

Run `python -m examples.bridge_depth` from the repository root after installing MechFEM. The Python example checks reactions, signed DE force and signed vertical displacement at a relative tolerance of $10^{-9}$. The [JavaScript tests](../tests/studio.test.cjs) run the corresponding cases against the Windows static solver.

In the Windows app, select **Deflection** and read **Uy** at B. A downward movement is negative in the program. The **Peak movement** card reports the largest resultant displacement anywhere in the structure, which can differ from the vertical component at B.

This is a verification of an ideal, statically determinate truss. It does not address member buckling, joint rigidity, yielding or whether either geometry is safe to build.
