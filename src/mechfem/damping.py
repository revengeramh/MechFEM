"""Compatibility import for :mod:`mechfem.solvers.dynamic.damping`."""

import sys

from .solvers.dynamic import damping as _implementation

sys.modules[__name__] = _implementation
