"""Compatibility import for :mod:`mechfem.solvers.planar.frame`."""

import sys

from .solvers.planar import frame as _implementation

sys.modules[__name__] = _implementation
