"""Compatibility import for :mod:`mechfem.solvers.dynamic.frame_dynamics`."""

import sys

from .solvers.dynamic import frame_dynamics as _implementation

sys.modules[__name__] = _implementation
