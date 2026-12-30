"""Compatibility import for :mod:`mechfem.solvers.dynamic.space_modal`."""

import sys

from .solvers.dynamic import space_modal as _implementation

sys.modules[__name__] = _implementation
