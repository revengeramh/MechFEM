"""Compatibility import for :mod:`mechfem.solvers.material.plasticity`."""

import sys

from .solvers.material import plasticity as _implementation

sys.modules[__name__] = _implementation
