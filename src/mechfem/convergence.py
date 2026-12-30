"""Compatibility import for :mod:`mechfem.solvers.planar.convergence`."""

import sys

from .solvers.planar import convergence as _implementation

sys.modules[__name__] = _implementation
