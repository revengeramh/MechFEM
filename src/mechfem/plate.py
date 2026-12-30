"""Compatibility import for :mod:`mechfem.solvers.surface.plate`."""

import sys

from .solvers.surface import plate as _implementation

sys.modules[__name__] = _implementation
