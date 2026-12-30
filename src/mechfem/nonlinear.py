"""Compatibility import for :mod:`mechfem.solvers.material.nonlinear`."""

import sys

from .solvers.material import nonlinear as _implementation

sys.modules[__name__] = _implementation
