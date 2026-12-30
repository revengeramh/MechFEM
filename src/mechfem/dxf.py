"""Compatibility import for :mod:`mechfem.exchange.dxf`."""

import sys

from .exchange import dxf as _implementation

sys.modules[__name__] = _implementation
