
import runpy
from pathlib import Path

import matplotlib
matplotlib.use("Agg")


def test_frame_transient_dynamic_example_runs(example_display):
    example_path = (
        Path(__file__).resolve().parents[1]
        / "examples"
        / "frame_transient_dynamic_example.py"
    )

    runpy.run_path(
        str(example_path),
        run_name="__main__",
    )
