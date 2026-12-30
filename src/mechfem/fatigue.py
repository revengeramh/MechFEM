"""Compatibility import for :mod:`mechfem.solvers.material.fatigue`."""

import sys

from .solvers.material import fatigue as _implementation

sys.modules[__name__] = _implementation
