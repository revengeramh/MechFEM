"""Compatibility import for :mod:`mechfem.solvers._linalg`."""

import sys

from .solvers import _linalg as _implementation

sys.modules[__name__] = _implementation
