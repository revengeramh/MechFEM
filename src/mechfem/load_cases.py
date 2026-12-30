"""Compatibility import for :mod:`mechfem.solvers.load_cases`."""

import sys

from .solvers import load_cases as _implementation

sys.modules[__name__] = _implementation
