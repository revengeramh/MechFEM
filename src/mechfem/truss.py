"""Compatibility import for :mod:`mechfem.solvers.planar.truss`."""

import sys

from .solvers.planar import truss as _implementation

sys.modules[__name__] = _implementation
