"""Compatibility import for :mod:`mechfem.solvers.planar.structural_analysis`."""

import sys

from .solvers.planar import structural_analysis as _implementation

sys.modules[__name__] = _implementation
