"""Mouse-driven geometry editor. Changes stay local until Apply."""

from copy import deepcopy
import math
import tkinter as tk
from tkinter import ttk


class Geometry:
    def __init__(self, model):
        self.rows = deepcopy(model["nodes"])
        self.edges = deepcopy(model["members"])
        self.beam = model["kind"] == "Beam"
        self.history = []
        for pair in self.edges:
            if len(pair) != 2 or not all(0 <= i < len(self.rows) for i in pair):
                raise ValueError("Fix invalid member pairs before drawing.")

    def checkpoint(self):
        self.history.append(deepcopy((self.rows, self.edges)))
        self.history = self.history[-100:]

    def undo(self):
        if self.history:
            self.rows, self.edges = self.history.pop()

    def remove(self, index):
        self.checkpoint()
        self.rows.pop(index)
        self.edges = [[i - int(i > index) for i in e] for e in self.edges if index not in e]

    def connect(self, a, b):
        if a != b and [a, b] not in self.edges and [b, a] not in self.edges:
            self.edges.append([a, b])

    def needs_frame(self):
        return self.beam and any(row[1] != 0 for row in self.rows)

    def ordered(self):
        if not self.beam or self.needs_frame():
            return self.rows, self.edges
        order = sorted(range(len(self.rows)), key=lambda i: self.rows[i][0])
        ids = {old: new for new, old in enumerate(order)}
        return ([self.rows[i] for i in order], [sorted([ids[a], ids[b]]) for a, b in self.edges])


class Sketch:
    def __init__(self, app):
        self.app = app
        self.geo = Geometry(app.read())
        self.start = self.drag = None
        self.win = win = tk.Toplevel(app.root)
        win.title("MechFEM    /    Sketch   •   " + app.kind.get())
        win.geometry("940x640")
        win.minsize(780, 450)
        win.transient(app.root)
        win.grab_set()
        win.configure(bg=app.bg)
        bar = ttk.Frame(win, padding=10)
        bar.pack(fill="x")
        self.tool = tk.StringVar(value="Member")
        for name in ("Member", "Node", "Move", "Erase"):
            ttk.Radiobutton(
                bar, text=name, variable=self.tool, value=name, command=self.cancel
            ).pack(side="left", padx=5)
        ttk.Label(bar, text="  Grid (m)").pack(side="left")
        self.step = ttk.Combobox(
            bar,
            width=5,
            state="readonly",
            values=("0.01", "0.05", "0.1", "0.25", "0.5", "1", "5", "10"),
        )
        self.step.set("0.25")
        self.step.pack(side="left", padx=5)
        self.step.bind("<<ComboboxSelected>>", self.cancel)
        for name, action in (("Fit", self.fit), ("Undo", self.undo), ("Clear", self.clear)):
            ttk.Button(bar, text=name, width=6, command=action).pack(side="left", padx=2)
        ttk.Button(bar, text="Apply", style="Accent.TButton", command=self.apply).pack(side="right")
        self.hint = ttk.Label(win, padding=10)
        self.hint.pack(side="bottom", fill="x")
        self.canvas = c = tk.Canvas(win, bg=app.panel, highlightthickness=0, cursor="crosshair")
        c.pack(fill="both", expand=True)
        self.zoom, self.ox, self.oy = 80, 100, 400
        c.bind("<Configure>", self.fit)
        c.bind("<Button-1>", self.click)
        c.bind("<ButtonRelease-1>", self.release)
        c.bind("<Motion>", self.motion)
        c.bind("<Button-3>", self.cancel)
        c.bind("<MouseWheel>", self.wheel)
        win.bind("<Escape>", self.cancel)
        win.bind("<Control-z>", self.undo)

    def fit(self, event=None):
        xy = [r[:2] for r in self.geo.rows] or [(0, 0), (5, 3)]
        x, y = zip(*xy)
        w, h = self.canvas.winfo_width(), self.canvas.winfo_height()
        self.zoom = max(1e-9, min(w / (max(x) - min(x) or 5), h / (max(y) - min(y) or 3)) * 0.75)
        self.ox = w / 2 - (min(x) + max(x)) * self.zoom / 2
        self.oy = h / 2 + (min(y) + max(y)) * self.zoom / 2
        self.paint()

    def wheel(self, e):
        scale = 1.25 if e.delta > 0 else 0.8
        if 1e-8 < self.zoom * scale < 1e6:
            self.ox = e.x + (self.ox - e.x) * scale
            self.oy = e.y + (self.oy - e.y) * scale
            self.zoom *= scale
            self.paint()

    def screen(self, row):
        return self.ox + row[0] * self.zoom, self.oy - row[1] * self.zoom

    def target(self, e):
        step = float(self.step.get())

        def snap(v):
            return round(round(v / self.zoom / step) * step, 8)

        pos = [snap(e.x - self.ox), snap(self.oy - e.y)]
        near = [
            (math.dist(self.screen(row), (e.x, e.y)), i)
            for i, row in enumerate(self.geo.rows)
            if i != self.drag
        ]
        dist, index = min(near, default=(math.inf, None))
        if dist <= 10:
            return index, self.geo.rows[index][:2]
        for i, row in enumerate(self.geo.rows):
            if i != self.drag and row[:2] == pos:
                return i, pos
        return None, pos

    def motion(self, e):
        index, p = self.target(e)
        c = self.canvas
        c.delete("preview")
        x, y = self.screen(p)
        if self.start is not None:
            c.create_line(
                *self.screen(self.geo.rows[self.start]),
                x,
                y,
                fill=self.app.accent,
                dash=(5, 3),
                width=2,
                tags="preview",
            )
        if self.drag is not None:
            for pair in self.geo.edges:
                if self.drag in pair:
                    other = pair[1] if pair[0] == self.drag else pair[0]
                    c.create_line(
                        *self.screen(self.geo.rows[other]),
                        x,
                        y,
                        fill=self.app.accent,
                        dash=(5, 3),
                        tags="preview",
                    )
        c.create_oval(x - 7, y - 7, x + 7, y + 7, outline="#ed873e", width=2, tags="preview")
        self.hint.configure(
            text=f"X {p[0]:g} m    Y {p[1]:g} m     |     Click endpoints to chain members. Right-click ends chain. Wheel zooms."
        )

    def click(self, e):
        index, p = self.target(e)
        tool = self.tool.get()
        g = self.geo
        if tool == "Move":
            self.drag = index
            return
        if tool == "Erase":
            if index is not None:
                g.remove(index)
            else:
                for pair in g.edges:
                    a, b = [self.screen(g.rows[i]) for i in pair]
                    dx, dy = b[0] - a[0], b[1] - a[1]
                    t = ((e.x - a[0]) * dx + (e.y - a[1]) * dy) / (dx * dx + dy * dy or 1)
                    if 0 < t < 1 and math.dist((e.x, e.y), (a[0] + t * dx, a[1] + t * dy)) < 7:
                        g.checkpoint()
                        g.edges.remove(pair)
                        break
        else:
            if index is None or self.start is not None:
                g.checkpoint()
            if index is None:
                index = len(g.rows)
                g.rows.append(p + [0] * 6)
            if tool == "Member":
                if self.start is not None:
                    g.connect(self.start, index)
                self.start = index
        self.paint()

    def release(self, e):
        if self.drag is not None:
            index, p = self.target(e)
            if index is None:
                self.geo.checkpoint()
                self.geo.rows[self.drag][:2] = p
            self.cancel()

    def cancel(self, event=None):
        self.start = self.drag = None
        self.paint()

    def undo(self, event=None):
        self.geo.undo()
        self.cancel()

    def clear(self):
        self.geo.checkpoint()
        self.geo.rows, self.geo.edges = [], []
        self.cancel()

    def paint(self):
        c, a = self.canvas, self.app
        c.delete("all")
        w, h = c.winfo_width(), c.winfo_height()
        gap = float(self.step.get()) * self.zoom
        while gap < 16:
            gap *= 2
        for i in range(int(w / gap) + 1):
            x = self.ox % gap + i * gap
            c.create_line(x, 0, x, h, fill=a.bg)
        for i in range(int(h / gap) + 1):
            y = self.oy % gap + i * gap
            c.create_line(0, y, w, y, fill=a.bg)
        c.create_line(self.ox, 0, self.ox, h, fill=a.muted)
        c.create_line(0, self.oy, w, self.oy, fill=a.muted)
        for i, j in self.geo.edges:
            c.create_line(
                *self.screen(self.geo.rows[i]),
                *self.screen(self.geo.rows[j]),
                fill=a.accent,
                width=4,
            )
        for i, row in enumerate(self.geo.rows):
            x, y = self.screen(row)
            color = "#ed873e" if i == self.start else a.ink
            c.create_oval(x - 5, y - 5, x + 5, y + 5, fill=color, outline=a.panel)
            locks = "".join(k for k, v in zip("XYR", row[5:]) if v)
            c.create_text(
                x + 8,
                y - 12,
                text=f"{i} {locks}",
                anchor="w",
                fill=a.ink,
                font=("Times New Roman", 12),
            )
        self.hint.configure(
            text="Click endpoints to chain members. Right-click ends chain. Drag in Move mode. Erase removes nodes or members."
        )

    def apply(self):
        rows, edges = self.geo.ordered()
        if not 2 <= len(rows) <= 120 or not 1 <= len(edges) <= 500:
            self.hint.configure(text="Draw 2–120 nodes and 1–500 members before applying.")
            return
        a = self.app
        if self.geo.needs_frame():
            # Beam models omit axial DOFs. Preserve fixed ends.
            for row in rows:
                if row[6] and row[7]:
                    row[5] = 1
            a.kind.set("Frame")
        a.rows = rows
        a.members.delete("1.0", "end")
        a.members.insert("1.0", "\n".join(f"{i}  {j}" for i, j in edges))
        a.refresh()
        self.win.destroy()
        if self.geo.needs_frame():
            a.status.set(
                "Converted to a 2D frame. Check horizontal restraints before running analysis."
            )
        else:
            a.status.set(
                "Sketch applied. Double-click nodes for supports and loads, then run analysis."
            )
