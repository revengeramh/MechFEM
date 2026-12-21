from types import SimpleNamespace
import pytest

pytest.importorskip("tkinter")
from mechfem.sketch import Geometry, Sketch
from mechfem.workbench import example, analyze


def test_delete_and_undo():
    g = Geometry(example("Truss"))
    g.remove(1)
    assert g.edges == [[0, 1]]
    assert g.rows[1][3] == -10000
    g.undo()
    assert g.edges == example("Truss")["members"]


def test_beam_reordering():
    g = Geometry(example("Beam"))
    g.rows.append([-.5, 0, 0, 0, 0, 0, 0, 0])
    g.connect(0, 5)
    rows, edges = g.ordered()
    assert rows[0][0] == -.5
    assert rows[1][6:] == [1, 1]
    assert edges[-1] == [0, 1]


def test_click_drag_and_solve():
    s = Sketch.__new__(Sketch)
    s.geo = Geometry(example("Truss"))
    s.paint = lambda: None
    s.step = SimpleNamespace(get=lambda: ".25")
    s.tool = SimpleNamespace(get=lambda: "Member")
    s.ox, s.oy, s.zoom = 100, 400, 80
    s.clear()

    def point(x, y):
        px, py = s.screen([x, y])
        return SimpleNamespace(x=px, y=py)

    for p in [(0,0), (4,0), (2,3), (0,0), (2,3)]:
        s.click(point(*p))
    assert len(s.geo.edges) == 3
    assert len(s.geo.rows) == 3
    s.cancel()
    s.tool.get = lambda: "Move"
    s.click(point(2,3))
    s.release(point(2,3.51))
    assert s.geo.rows[2][:2] == [2, 3.5]
    model = example("Truss")
    for src, dst in zip(model["nodes"], s.geo.rows):
        dst[2:] = src[2:]
    model["nodes"], model["members"] = s.geo.ordered()
    assert analyze(model)["reactions"][0,1] == pytest.approx(5000)
    s.tool.get = lambda: "Erase"
    s.click(point(2,0))
    assert len(s.geo.edges) == 2
