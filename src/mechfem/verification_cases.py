"""Fixed public-domain mechanics identities for the live verification centre.

References use closed-form elementary mechanics, not solver outputs.  Models
use studio units; reported metrics have explicit units.  No unpublished
manuscript results or external model data are included.
"""

import math

E = 200e9
A = 0.005
I = 8e-5
EI = E * I
SECTION = [200, 50, 8000, 100]


def node(x, y=0, support=0, fx=0, fy=0, mz=0):
    return [x, y, support, fx, fy, mz]


def model(nodes, edges, kind="beam", section=None):
    return {
        "schemaVersion": 1,
        "kind": kind,
        "nodes": nodes,
        "edges": edges,
        "section": SECTION[:] if section is None else section,
    }


def metric(
    key,
    en,
    fa,
    unit,
    ref,
    index,
    component=0,
    relative=1e-7,
    absolute=1e-8,
    browser=True,
    python=True,
):
    return dict(
        key=key,
        en=en,
        fa=fa,
        unit=unit,
        ref=ref,
        index=index,
        component=component,
        rtol=relative,
        atol=absolute,
        browser=browser,
        python=python,
    )


def ry(n, v):
    return metric(
        "reaction", f"Node {n + 1}: vertical reaction", f"گره {n + 1}: واکنش قائم", "kN", v, n, 1
    )


def moment(n, v):
    return metric(
        "reaction", f"Node {n + 1}: reaction moment", f"گره {n + 1}: گشتاور واکنش", "kN·m", v, n, 2
    )


def uy(n, v):
    return metric(
        "displacement",
        f"Node {n + 1}: signed vertical displacement",
        f"گره {n + 1}: تغییر مکان قائم علامت‌دار",
        "mm",
        v,
        n,
        1,
    )


def axial(n, v):
    return metric("axial", f"Member {n + 1}: axial force", f"عضو {n + 1}: نیروی محوری", "kN", v, n)


def case(id, en, fa, formula, project, metrics, mode="static", **extra):
    return dict(
        id=id, en=en, fa=fa, formula=formula, model=project, metrics=metrics, mode=mode, **extra
    )


CASES = [
    case(
        "cantilever-tip",
        "Cantilever — end force",
        "تیر یک‌سرگیردار با بار انتهایی",
        "R=P; M=PL; δ=-PL³/(3EI); |σ|=Mc/I. Euler–Bernoulli.",
        model([node(0, support=3), node(4, fy=-5)], [[0, 1, 0, 0]]),
        [
            ry(0, 5),
            moment(0, 20),
            uy(1, -5000 * 4**3 / (3 * EI) * 1000),
            metric(
                "peak_stress",
                "Peak outer-fiber normal stress",
                "بیشینه تنش نرمال تار بیرونی",
                "MPa",
                25,
                0,
                python=False,
            ),
        ],
    ),
    case(
        "simply-supported-point",
        "Simply supported — central force",
        "تیر دوسر ساده با بار متمرکز وسط",
        "R_A=R_B=P/2; δ_mid=-PL³/(48EI). Euler–Bernoulli.",
        model(
            [node(0, support=1), node(3, fy=-10), node(6, support=2)], [[0, 1, 0, 0], [1, 2, 0, 0]]
        ),
        [ry(0, 5), ry(2, 5), uy(1, -10000 * 6**3 / (48 * EI) * 1000)],
    ),
    case(
        "simply-supported-uniform",
        "Simply supported — uniform load",
        "تیر دوسر ساده با بار گسترده یکنواخت",
        "R_A=R_B=wL/2; δ_mid=-5wL⁴/(384EI). Euler–Bernoulli.",
        model([node(0, support=1), node(2), node(4, support=2)], [[0, 1, 3, 3], [1, 2, 3, 3]]),
        [ry(0, 6), ry(2, 6), uy(1, -5 * 3000 * 4**4 / (384 * EI) * 1000)],
    ),
    case(
        "cantilever-triangular",
        "Cantilever — triangular load",
        "تیر یک‌سرگیردار با بار گسترده مثلثی",
        "w(x)=w_L x/L; R=w_LL/2; M=w_LL²/3; δ_tip=-11w_LL⁴/(120EI). Euler–Bernoulli.",
        model([node(0, support=3), node(3)], [[0, 1, 0, 4]]),
        [ry(0, 6), moment(0, 12), uy(1, -11 * 4000 * 3**4 / (120 * EI) * 1000)],
    ),
    case(
        "cantilever-end-moment",
        "Cantilever — applied end moment",
        "تیر یک‌سرگیردار با گشتاور انتهایی",
        "R_y=0; M_A=-M_B; δ_tip=M_B L²/(2EI); θ_tip=M_B L/(EI). Euler–Bernoulli.",
        model([node(0, support=3), node(2, mz=3)], [[0, 1, 0, 0]]),
        [
            ry(0, 0),
            moment(0, -3),
            uy(1, 3000 * 2**2 / (2 * EI) * 1000),
            metric("displacement", "Tip rotation", "دوران انتها", "rad", 3000 * 2 / EI, 1, 2),
        ],
    ),
    case(
        "axial-bar",
        "Truss — axial extension",
        "میله خرپایی تحت کشش",
        "N=P; δ=PL/(EA); R_x=-P. Linear axial elasticity.",
        model([node(0, support=1), node(2, support=2, fx=20)], [[0, 1, 0, 0]], "truss"),
        [
            axial(0, 20),
            metric("reaction", "Left horizontal reaction", "واکنش افقی چپ", "kN", -20, 0),
            metric(
                "displacement",
                "Axial extension",
                "ازدیاد طول محوری",
                "mm",
                20000 * 2 / (E * A) * 1000,
                1,
            ),
        ],
    ),
    case(
        "triangular-truss",
        "Symmetric triangular truss",
        "خرپای مثلثی متقارن",
        "3-4-5 triangles; R_A=R_B=P/2; N_diagonal=-(P/2)/(4/5); N_base=3P/8. Joint equilibrium.",
        model(
            [node(0, support=1), node(6, support=2), node(3, 4, fy=-12)],
            [[0, 1, 0, 0], [0, 2, 0, 0], [2, 1, 0, 0]],
            "truss",
        ),
        [ry(0, 6), ry(1, 6), axial(0, 4.5), axial(1, -7.5), axial(2, -7.5)],
    ),
    case(
        "unloaded-cantilever",
        "Unloaded cantilever",
        "تیر یک‌سرگیردار بدون بار",
        "F=0 and stable K ⇒ u=0, R=0. Zero-reference uses an absolute tolerance.",
        model([node(0, support=3), node(2)], [[0, 1, 0, 0]]),
        [ry(0, 0), moment(0, 0), uy(1, 0)],
    ),
    case(
        "cantilever-modal",
        "Cantilever — fundamental bending frequency",
        "فرکانس طبیعی اول خمشی تیر یک‌سرگیردار",
        "f₁=β₁²/(2πL²)√(EI/(ρA)); β₁=1.875104068711961. Uniform Euler–Bernoulli continuum; eight elements, discretization tolerance 0.1%.",
        model(
            [node(i / 2, support=3 if i == 0 else 0) for i in range(9)],
            [[i, i + 1, 0, 0] for i in range(8)],
        ),
        [
            metric(
                "frequency",
                "First natural frequency",
                "فرکانس طبیعی اول",
                "Hz",
                1.875104068711961**2 / (2 * math.pi * 4**2) * math.sqrt(EI / (7850 * A)),
                0,
                relative=0.001,
                absolute=1e-8,
                browser=False,
            )
        ],
        mode="modal",
        rho=7850,
    ),
]
