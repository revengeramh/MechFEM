"""Rate-independent uniaxial plasticity with linear isotropic hardening."""

import math


def uniaxial_return_mapping(
    strain, E, yield_stress, hardening=0.0, *, plastic_strain=0.0, accumulated_plastic_strain=0.0
):
    """Return (stress, consistent tangent, plastic strain, cumulative strain).

    All stresses/moduli share units. Strains are dimensionless. ``hardening``
    is H in the yield radius sigma_y + H*p, NOT the post-yield slope. For a
    plastic step the consistent tangent is E*H/(E+H). The previous (committed)
    plastic strain and cumulative plastic strain are not mutated. A caller
    must commit the candidate state only after its equilibrium converges.
    Perfect plasticity H=0 is supported constitutively but a force-controlled
    structure can lose tangent stiffness at yield.
    """
    e, E, sy, H, ep, p = map(
        float, (strain, E, yield_stress, hardening, plastic_strain, accumulated_plastic_strain)
    )
    if (
        not all(map(math.isfinite, (e, E, sy, H, ep, p)))
        or E <= 0
        or sy <= 0
        or H < 0
        or p < 0
        or p + 1e-14 * max(1, p) < abs(ep)
    ):
        raise ValueError("Invalid material properties or committed plastic state.")
    trial = E * (e - ep)
    radius = sy + H * p
    if not math.isfinite(trial) or not math.isfinite(radius):
        raise ValueError("Non-finite material trial state.")
    f = abs(trial) - radius
    if f <= 8 * math.ulp(max(abs(trial), radius)):
        return trial, E, ep, p
    scale = max(E, H)
    dg = (f / scale) / (E / scale + H / scale)
    direction = 1.0 if trial > 0 else -1.0
    pn = p + dg
    en = ep + direction * dg
    # Evaluate returned stress on the updated yield surface, avoiding
    # subtractive cancellation between trial and elastic correction.
    stress = direction * (sy + H * pn)
    tangent = (min(E, H) / (1 + min(E, H) / max(E, H))) if H > 0 else 0.0
    if not all(map(math.isfinite, (stress, tangent, en, pn))):
        raise ValueError("Non-finite returned material state.")
    return stress, tangent, en, pn
