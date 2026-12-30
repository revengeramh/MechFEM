"""Compatibility import for :mod:`mechfem.solvers.dynamic.modal`."""

import sys

from .solvers.dynamic import modal as _implementation

sys.modules[__name__] = _implementation
