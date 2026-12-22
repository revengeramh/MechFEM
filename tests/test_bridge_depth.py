"""Run the documented comparison on each supported Python version."""
from pathlib import Path
import runpy

import pytest

case = runpy.run_path(str(Path(__file__).resolve().parents[1] / "examples/bridge_depth.py"))


@pytest.mark.parametrize("depth", case["DEPTHS"])
def test_bridge_section_cut_and_virtual_work(depth):
    force, vertical, reactions = case["bridge"](depth)
    expected_force, expected_vertical = case["by_hand"](depth)
    assert force == pytest.approx(expected_force, rel=1e-9)
    assert vertical == pytest.approx(expected_vertical, rel=1e-9)
    assert reactions == pytest.approx([7500.0, 7500.0])
