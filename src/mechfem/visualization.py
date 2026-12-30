"""Compatibility import for :mod:`mechfem.visuals.visualization`."""

import sys

from .visuals import visualization as _implementation

sys.modules[__name__] = _implementation
