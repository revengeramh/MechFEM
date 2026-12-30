from .analysis import run_analysis, describe_api, validate_model
from .mesh import Mesh, line_mesh, rectangular_mesh, cylindrical_surface_mesh, folded_surface_mesh

from .advanced import solve_space, buckling_2d
from .load_cases import solve_load_combinations
from .influence import beam_influence, moving_load_response, moving_load_envelope
from .fatigue import stress_life, fatigue_damage
from .nonlinear import corotational_truss_element, solve_nonlinear_truss, NonlinearConvergenceError
from .plasticity import uniaxial_return_mapping
from .plate import plate_element, plate_resultants, solve_plate, rectangular_plate
from .shell import shell_element, solve_shell, cylindrical_shell, folded_shell
from .catalog import section_catalog, section_properties, material_catalog, material_properties
from .units import unit_catalog, convert_units
from .dxf import read_dxf, write_dxf
from .abaqus_export import write_abaqus_inp
from .space_modal import assemble_space_matrices, analyze_space_modal
from .beam import (
    solve_beam,
    assemble_beam_matrices,
)

from .truss import (
    solve_truss,
    truss_element_stiffness,
    calculate_truss_results,
    assemble_truss_matrices,
)

from .frame import (
    solve_frame,
    frame_element_stiffness,
    assemble_frame_matrices,
)

from .structural_analysis import analyze_truss

from .modal import (
    modal_analysis,
    analyze_truss_modal,
    analyze_beam_modal,
    analyze_frame_modal,
)

from .dynamics import (
    newmark_analysis,
    harmonic_force_history,
    frequency_response_analysis,
)

from .frame_dynamics import (
    analyze_frame_transient,
)

from .damping import (
    rayleigh_damping,
    calculate_rayleigh_coefficients,
    calculate_rayleigh_coefficients_from_modes,
)

__all__ = [
    "run_analysis",
    "describe_api",
    "validate_model",
    "Mesh",
    "line_mesh",
    "rectangular_mesh",
    "cylindrical_surface_mesh",
    "folded_surface_mesh",
    "solve_space",
    "solve_load_combinations",
    "beam_influence",
    "moving_load_response",
    "moving_load_envelope",
    "stress_life",
    "fatigue_damage",
    "corotational_truss_element",
    "solve_nonlinear_truss",
    "NonlinearConvergenceError",
    "uniaxial_return_mapping",
    "plate_element",
    "plate_resultants",
    "solve_plate",
    "rectangular_plate",
    "shell_element",
    "solve_shell",
    "cylindrical_shell",
    "folded_shell",
    "section_catalog",
    "section_properties",
    "material_catalog",
    "material_properties",
    "unit_catalog",
    "convert_units",
    "read_dxf",
    "write_dxf",
    "write_abaqus_inp",
    "assemble_space_matrices",
    "analyze_space_modal",
    "buckling_2d",
    "solve_beam",
    "assemble_beam_matrices",
    "solve_truss",
    "truss_element_stiffness",
    "calculate_truss_results",
    "assemble_truss_matrices",
    "solve_frame",
    "frame_element_stiffness",
    "assemble_frame_matrices",
    "analyze_truss",
    "modal_analysis",
    "analyze_truss_modal",
    "analyze_beam_modal",
    "analyze_frame_modal",
    "newmark_analysis",
    "harmonic_force_history",
    "frequency_response_analysis",
    "analyze_frame_transient",
    "rayleigh_damping",
    "calculate_rayleigh_coefficients",
    "calculate_rayleigh_coefficients_from_modes",
]

# Plotting is an optional UI concern. Do not initialize Matplotlib when
# running the headless calculation API or a native numerical worker.
from importlib.util import find_spec

_PLOT_EXPORTS = (
    "plot_beam_deformation",
    "plot_truss_axial_forces",
    "plot_truss_stresses",
    "plot_frame_deformation",
    "plot_truss_mode_shape",
    "plot_frame_mode_shape",
)
if find_spec("matplotlib") is not None:
    __all__.extend(_PLOT_EXPORTS)


def __getattr__(name):
    if name not in _PLOT_EXPORTS or find_spec("matplotlib") is None:
        raise AttributeError(f"module {__name__!r} has no attribute {name!r}")
    from . import visualization

    value = getattr(visualization, name)
    globals()[name] = value
    return value
