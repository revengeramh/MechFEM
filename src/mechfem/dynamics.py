"""Compatibility import for :mod:`mechfem.solvers.dynamic.dynamics`."""

import sys

from .solvers.dynamic import dynamics as _implementation

sys.modules[__name__] = _implementation
