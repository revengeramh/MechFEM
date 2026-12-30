"""Compatibility import for :mod:`mechfem.geometry.mesh`."""

import sys

from .geometry import mesh as _implementation

sys.modules[__name__] = _implementation
