"""Test-only local host adding a single trusted core operation."""

from pathlib import Path
import runpy
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))

from mechfem.core.registry import Field, register
from mechfem.core import service


@register("registry_probe", (Field("force"), Field("area")), "N; m²", "Pa", category="engineering")
def probe(request):
    if request["area"] <= 0:
        raise ValueError("Positive area required.")
    return {"stress": request["force"] / request["area"]}


if sys.argv[1:] == ["--mcp"]:
    from mechfem.__main__ import main

    sys.exit(main(["mcp"]))
else:
    runpy.run_path(str(ROOT / "linux/launch.py"), run_name="__main__")
