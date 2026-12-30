"""Compatibility import for :mod:`mechfem.solvers.surface.shell`."""

import sys

from .solvers.surface import shell as _implementation

sys.modules[__name__] = _implementation
