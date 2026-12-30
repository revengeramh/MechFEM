"""Compatibility import for :mod:`mechfem.solvers.influence`."""

import sys

from .solvers import influence as _implementation

sys.modules[__name__] = _implementation
