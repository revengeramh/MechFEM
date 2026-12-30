"""Compatibility import for :mod:`mechfem.exchange.abaqus_export`."""

import sys

from .exchange import abaqus_export as _implementation

sys.modules[__name__] = _implementation
