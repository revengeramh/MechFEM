"""Compatibility import for :mod:`mechfem.visuals.workbench`."""

import sys

from .visuals import workbench as _implementation

sys.modules[__name__] = _implementation
