"""Compatibility import for :mod:`mechfem.solvers.advanced`."""

import sys

from .solvers import advanced as _implementation

sys.modules[__name__] = _implementation
