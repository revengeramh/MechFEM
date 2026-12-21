"""Launch the Windows app or the legacy Tk workbench from a checkout."""
import os
from pathlib import Path
import subprocess
import sys

if __name__ == "__main__":
    if sys.argv[1:] == ["--advanced"]:
        sys.path.insert(0, str(Path(__file__).parent / "src"))
        from mechfem.gui import main
        main()
    else:
        exe = Path(__file__).parent / "dist/Windows/MechFEM.exe"
        if not exe.exists():
            exe = Path(os.environ.get("LOCALAPPDATA", "")) / "Programs/MechFEM/MechFEM.exe"
        if not exe.exists():
            raise SystemExit("Install MechFEM or build the Windows app first.")
        raise SystemExit(subprocess.call([str(exe), *sys.argv[1:]]))
