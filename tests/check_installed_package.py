"""Smoke check the installed wheel/sdist from outside a source checkout."""
from importlib.metadata import version
from importlib.resources import files
from importlib.util import find_spec
from pathlib import Path
import sys

import numpy as np
import mechfem


def main():
    installed = Path(mechfem.__file__).resolve()
    assert Path(sys.prefix).resolve() in installed.parents, installed
    assert version("mechfem") == sys.argv[1]
    assert find_spec("matplotlib") is None, "Core-only install pulled visualization dependency"
    assert files("mechfem").joinpath("studio.html").is_file()
    assert files("mechfem").joinpath("catalog.json").is_file()
    assert mechfem.section_properties("IPE 200")["A_cm2"] == 28.5
    assert mechfem.convert_units(1,"in","mm") == 25.4
    assert not hasattr(mechfem, "plot_beam_deformation")

    u, r = mechfem.solve_beam([0., 2.], [[0, 1]], 200e9, 8e-6,
                               [0., 0., -1000., 0.], [0, 1])
    np.testing.assert_allclose(u[2], -1000*2**3/(3*200e9*8e-6), atol=1e-14)
    np.testing.assert_allclose(r[0], 1000., atol=1e-8)

    result = mechfem.solve_space(
        [[0.,0.,0.], [2.,0.,0.]], [[0,1]], [[1,1,1],[0,1,1]],
        [[0.,0.,0.],[1000.,0.,0.]], 200e9,.01)
    np.testing.assert_allclose(result["u"][1,0], 1000*2/(200e9*.01), atol=1e-14)
    np.testing.assert_allclose(result["reactions"][0,0], -1000., atol=1e-8)

    result = mechfem.buckling_2d(
        [[0.,0.],[3.,0.]], [[0,1]], [[1,1,0],[0,1,0]],
        [-100e3], 200e9,.024,8e-5,24)
    np.testing.assert_allclose(result["factors"][0]*100e3, np.pi**2*200e9*8e-5/3**2, rtol=1e-5)
    print("Installed core package", version("mechfem"), "passed analytical checks:", installed)


if __name__ == "__main__":
    main()
