
import matplotlib
matplotlib.use("Agg")

import runpy
from pathlib import Path


def test_frame_modal_visualization_example(example_display):
    example_path = (
        Path(__file__).resolve().parents[1]
        / "examples"
        / "frame_modal_visualization_example.py"
    )

    example = runpy.run_path(str(example_path))

    example["main"]()
