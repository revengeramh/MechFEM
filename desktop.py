"""Windows desktop entry point."""
import sys
from pathlib import Path
from mechfem.gui import main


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
        verify()
    else:
        main()
