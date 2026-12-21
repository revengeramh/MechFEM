"""Windows desktop entry point."""
import sys
from pathlib import Path
import os
import webbrowser


def studio_file():
    if getattr(sys, "frozen", False):
        return Path(sys._MEIPASS) / "mechfem" / "studio.html"
    return Path(__file__).parent / "src" / "mechfem" / "studio.html"


def open_studio():
    page = studio_file()
    if getattr(sys, "frozen", False):
        # The one-file bootloader removes its temporary directory on exit.
        folder = Path(os.environ["LOCALAPPDATA"]) / "MechFEM"
        folder.mkdir(parents=True, exist_ok=True)
        target = folder / "studio.html"
        target.write_bytes(page.read_bytes())
        page = target
    webbrowser.open(page.resolve().as_uri())


def verify():
    import tkinter as tk
    from types import SimpleNamespace
    from mechfem.gui import Studio, report
    from mechfem.sketch import Sketch
    from mechfem.workbench import example

    root = tk.Tk()
    root.withdraw()
    app = Studio(root)
    editor = Sketch(app)
    editor.clear()
    for x,y in [(0,0),(4,0),(2,3),(0,0)]:
        px,py = editor.screen([x,y])
        editor.click(SimpleNamespace(x=px,y=py))
    assert len(editor.geo.edges) == 3
    editor.apply()
    assert len(app.rows) == 3
    for kind in ("Beam","Truss","Frame"):
        app.load(example(kind))
        app.canvas.draw()
    report("verification.pdf",app.model,app.result,app.fig)
    root.destroy()
    Path("verified.txt").write_text("Sketch, beam, truss, frame, PDF OK")


if __name__ == "__main__":
    if sys.argv[1:] == ["--self-test"]:
        assert "MechFEM" in studio_file().read_text(encoding="utf-8")
        verify()
    elif sys.argv[1:] == ["--advanced"]:
        from mechfem.gui import main
        main()
    else:
        open_studio()
