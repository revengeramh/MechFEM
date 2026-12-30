"""Compatibility import for :mod:`mechfem.solvers.planar.beam`."""

import sys

from .solvers.planar import beam as _implementation

sys.modules[__name__] = _implementation
