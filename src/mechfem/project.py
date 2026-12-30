"""Compatibility import for :mod:`mechfem.geometry.project`."""

import sys

from .geometry import project as _implementation

sys.modules[__name__] = _implementation
