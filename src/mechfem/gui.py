"""Launch with python -m mechfem.gui."""

import json
import tkinter as tk
from tkinter import ttk, filedialog, messagebox
from pathlib import Path

import numpy as np
from matplotlib.figure import Figure
from matplotlib.backends.backend_tkagg import FigureCanvasTkAgg
from matplotlib.backends.backend_pdf import PdfPages
from matplotlib.collections import LineCollection
from matplotlib.colors import Normalize

from .workbench import analyze, curves, example, FIELDS, EXAMPLES

VIEWS = [
    "Deformation",
    "Stress envelope",
    "Mode shape",
    "Displacement chart",
    "Stress chart",
    "Natural frequencies",
]


def report(path, model, result, figure):
    lines = [
        "Linear static and undamped modal analysis   /   SI units",
        "Uniform section, symmetric outer fibers. Positive stress = tension.",
        "The plot may magnify motion. Mode amplitudes are arbitrary.",
        "",
    ]
    lines += [f"{name:<20} {value:.7g}" for name, value in zip(FIELDS, model["properties"])]
    lines += ["", "Node      X(m)       Y(m)       Fx(N)      Fy(N)      M(Nm)    Locks X Y R"]
    for i, row in enumerate(model["nodes"]):
        lines.append(
            f"{i:3} "
            + "".join(f"{v:11.4g}" for v in row[:5])
            + "      "
            + " ".join(str(int(x)) for x in row[5:])
        )
    lines += ["", "Node     Ux(mm)     Uy(mm)    Rot(rad)      Rx(N)      Ry(N)     Mr(Nm)"]
    for i, (u, r) in enumerate(zip(result["u"], result["reactions"])):
        lines.append(f"{i:3} " + "".join(f"{v:11.4g}" for v in np.r_[u * [1000, 1000, 1], r]))
    lines += ["", "Member    From   To      Min MPa      Max MPa     Axial kN"]
    for i, ((a, b), (lo, hi)) in enumerate(zip(result["edges"], result["stress"] / 1e6)):
        force = (lo + hi) * 500 * model["properties"][1]
        lines.append(f"{i:5} {a:7} {b:4} {lo:12.5g} {hi:12.5g} {force:12.5g}")
    lines += ["", "Mode    Frequency (Hz)"]
    lines += [f"{i:4}    {f:.7g}" for i, f in enumerate(result["hz"], 1)]
    with PdfPages(path) as pdf:
        pdf.savefig(figure, bbox_inches="tight")
        for start in range(0, len(lines), 49):
            page = Figure(figsize=(8.27, 11.69))
            page.text(0.06, 0.94, "MechFEM   /   " + model["kind"], fontsize=18, color="#086778")
            page.text(
                0.06,
                0.89,
                "\n".join(lines[start : start + 49]),
                va="top",
                family="monospace",
                fontsize=9,
                linespacing=1.55,
            )
            pdf.savefig(page)


class Studio:
    def __init__(self, root):
        self.root = root
        root.title("MechFEM   /   Structural workbench")
        root.geometry("1240x800")
        root.minsize(980, 680)
        self.dark = False
        self.timer = None
        self.style = ttk.Style()
        self.style.theme_use("clam")
        from matplotlib import rcParams

        rcParams["font.family"] = ["Times New Roman", "DejaVu Serif"]
        root.option_add("*Font", "{Times New Roman} 11")
        self.theme()
        header = ttk.Frame(root, padding=14)
        header.pack(fill="x")
        ttk.Label(header, text="MechFEM", font=("Times New Roman", 18, "bold")).pack(side="left")
        self.kind = tk.StringVar(value="Truss")
        menu = ttk.Menubutton(header, text="New model  ▾")
        menu.pack(side="left", padx=20)
        choices = tk.Menu(menu, tearoff=False)
        menu.configure(menu=choices)
        for name in EXAMPLES:
            choices.add_command(label=name, command=lambda k=name: self.replace(example(k)))
        for title, action in [
            ("Sketch", self.sketch),
            ("Open", self.open),
            ("Save as", self.save),
            ("PDF report", self.export),
            ("Light / dark", self.toggle),
        ]:
            ttk.Button(header, text=title, command=action).pack(side="left", padx=3)
        ttk.Button(header, text="Run analysis", style="Accent.TButton", command=self.run).pack(
            side="right"
        )
        self.status = tk.StringVar()
        ttk.Label(root, textvariable=self.status, padding=10).pack(side="bottom", fill="x")
        left = ttk.Frame(root, padding=(14, 0, 10, 0))
        left.pack(side="left", fill="y")
        ttk.Label(left, textvariable=self.kind, font=("Times New Roman", 15, "bold")).pack(
            anchor="w"
        )
        ttk.Label(left, text="01    Material and section", padding=(0, 9)).pack(anchor="w")
        form = ttk.Frame(left)
        form.pack(fill="x")
        self.props = []
        for i, name in enumerate(FIELDS):
            ttk.Label(form, text=name).grid(row=i, column=0, sticky="w", pady=2)
            entry = ttk.Entry(form, width=18)
            entry.grid(row=i, column=1, padx=10)
            self.props.append(entry)
        ttk.Label(left, text="02    Nodes and supports", padding=(0, 10)).pack(anchor="w")
        ttk.Label(
            left,
            text="X, Y in m   •   Forces in N   •   M in N·m\nLocks constrain X, Y and rotation.",
        ).pack(anchor="w")
        self.table = ttk.Treeview(
            left,
            columns=("ID", "X", "Y", "Fx", "Fy", "M", "Locks"),
            show="headings",
            height=6,
            selectmode="browse",
        )
        for name, width in zip(self.table["columns"], (30, 44, 44, 60, 60, 56, 52)):
            self.table.heading(name, text=name)
            self.table.column(name, width=width, anchor="center", stretch=False)
        self.table.pack(pady=6)
        self.table.bind("<Double-1>", lambda e: self.edit())
        buttons = ttk.Frame(left)
        buttons.pack(fill="x")
        for title, action in [
            ("+ Node", lambda: self.edit(True)),
            ("Edit", self.edit),
            ("Remove last", self.remove),
        ]:
            ttk.Button(buttons, text=title, command=action).pack(side="left", padx=2)
        ttk.Label(left, text="03    Members   /   one node pair per line", padding=(0, 10)).pack(
            anchor="w"
        )
        self.members = tk.Text(
            left, width=32, height=3, font=("Times New Roman", 11), relief="flat"
        )
        self.members.pack(fill="both", expand=True)
        self.members.bind("<KeyRelease>", self.dirty)
        for entry in self.props:
            entry.bind("<KeyRelease>", self.dirty)
        main = ttk.Frame(root, padding=(6, 0, 14, 0))
        main.pack(fill="both", expand=True)
        bar = ttk.Frame(main)
        bar.pack(fill="x")
        self.view = ttk.Combobox(bar, values=VIEWS, state="readonly", width=21)
        self.view.current(0)
        self.mode = ttk.Combobox(bar, state="readonly", width=18)
        for box in (self.view, self.mode):
            box.pack(side="left", padx=3)
            box.bind("<<ComboboxSelected>>", self.select)
        self.play = ttk.Button(bar, text="Animate", command=self.animate)
        self.play.pack(side="left", padx=3)
        self.summary = ttk.Label(main, font=("Times New Roman", 11, "bold"), padding=(0, 14))
        self.summary.pack(fill="x")
        self.results = ttk.Treeview(
            main,
            columns=("Node", "Ux mm", "Uy mm", "Rot rad", "Rx N", "Ry N", "Mr Nm"),
            show="headings",
            height=5,
        )
        for name in self.results["columns"]:
            self.results.heading(name, text=name)
            self.results.column(name, width=70, anchor="center")
        self.results.pack(side="bottom", fill="x", pady=(10, 0))
        self.fig = Figure(figsize=(6, 4), layout="constrained")
        self.canvas = FigureCanvasTkAgg(self.fig, master=main)
        self.canvas.get_tk_widget().pack(fill="both", expand=True)
        self.load(example("Truss"))
        root.protocol("WM_DELETE_WINDOW", self.close)

    def sketch(self):
        from .sketch import Sketch

        self.stop()
        try:
            Sketch(self)
        except (ValueError, OverflowError) as err:
            messagebox.showerror("Check inputs", str(err))

    def dirty(self, event):
        self.status.set("Inputs edited. Run analysis to refresh the results.")

    def theme(self):
        self.bg, self.panel, self.ink, self.muted, self.accent = (
            ("#101b2c", "#18273b", "#e2ecfa", "#8fa6bf", "#43dac6")
            if self.dark
            else ("#edf2f7", "#ffffff", "#182d43", "#657d95", "#007d78")
        )
        s = self.style
        s.configure(
            ".",
            background=self.bg,
            foreground=self.ink,
            fieldbackground=self.panel,
            font=("Times New Roman", 10),
            borderwidth=0,
        )
        s.configure("Treeview", rowheight=24, background=self.panel)
        s.configure("TButton", padding=7, background=self.panel)
        s.configure("Accent.TButton", background="#087970", foreground="white")
        s.map("TButton", background=[("active", "#117e85")], foreground=[("active", "white")])
        s.map(
            "TCombobox",
            fieldbackground=[("readonly", self.panel)],
            foreground=[("readonly", self.ink)],
        )
        self.root.configure(bg=self.bg)

    def toggle(self):
        self.dark = not self.dark
        self.theme()
        self.draw()

    def confirm(self):
        try:
            clean = self.read() == self.saved
        except ValueError:
            clean = False
        return clean or messagebox.askyesno("MechFEM", "Discard unsaved model changes?")

    def close(self):
        if self.confirm():
            self.stop()
            self.root.destroy()

    def replace(self, model):
        if self.confirm():
            self.load(model)

    def load(self, model):
        self.kind.set(model["kind"])
        self.rows = [list(row) for row in model["nodes"]]
        for i, (box, value) in enumerate(zip(self.props, model["properties"])):
            box.configure(state="normal")
            box.delete(0, "end")
            box.insert(0, str(value))
            if model["kind"] == "Truss" and i in (2, 4):
                box.configure(state="disabled")
        self.members.delete("1.0", "end")
        self.members.insert("1.0", "\n".join(f"{a}  {b}" for a, b in model["members"]))
        self.refresh()
        self.saved = self.read()
        self.view.current(0)
        self.run()

    def refresh(self):
        self.table.delete(*self.table.get_children())
        for i, row in enumerate(self.rows):
            locks = "".join(k for k, v in zip("XYR", row[5:]) if v)
            self.table.insert("", "end", iid=str(i), values=[i, *row[:5], locks or "–"])
        self.status.set("Run analysis to update the displayed results.")

    def remove(self):
        if len(self.rows) > 2:
            self.rows.pop()
            self.refresh()
            self.status.set("Update affected member pairs, then run analysis.")

    def edit(self, new=False):
        i = len(self.rows) if new else int(self.table.focus() or 0)
        row = [0] * 8 if new else self.rows[i]
        win = tk.Toplevel(self.root)
        win.title(f"Node {i}   /   {self.kind.get()}")
        win.transient(self.root)
        win.grab_set()
        inputs = []
        skip = {"Beam": [1, 2, 5], "Truss": [4, 7], "Frame": []}[self.kind.get()]
        for j, label in enumerate(
            ["X (m)", "Y (m)", "Fx (N)", "Fy (N)", "M (N·m)", "Lock X", "Lock Y", "Lock rotation"]
        ):
            var = tk.StringVar(value=str(row[j])) if j < 5 else tk.IntVar(value=int(row[j]))
            inputs.append(var)
            if j in skip:
                continue
            ttk.Label(win, text=label).grid(row=j, column=0, padx=12, pady=6, sticky="w")
            widget = (
                ttk.Entry(win, textvariable=var) if j < 5 else ttk.Checkbutton(win, variable=var)
            )
            widget.grid(row=j, column=1, padx=12, sticky="w")

        def apply():
            try:
                values = [float(v.get()) for v in inputs]
                if not np.isfinite(values).all():
                    raise ValueError
            except ValueError:
                return messagebox.showerror("Node", "Enter finite numbers.", parent=win)
            self.rows[i : i + 1] = [values]
            self.refresh()
            self.table.selection_set(str(i))
            self.table.focus(str(i))
            win.destroy()

        ttk.Button(win, text="Apply", command=apply).grid(row=8, column=1, pady=10)
        win.bind("<Return>", lambda e: apply())

    def read(self):
        lines = self.members.get("1.0", "end").splitlines()
        return dict(
            kind=self.kind.get(),
            properties=[float(e.get()) for e in self.props],
            nodes=[row[:] for row in self.rows],
            members=[
                list(map(int, line.replace(",", " ").split())) for line in lines if line.strip()
            ],
        )

    def open(self):
        path = filedialog.askopenfilename(filetypes=[("MechFEM", "*.json")])
        if path:
            try:
                data = json.loads(Path(path).read_text(encoding="utf8"))
                analyze(data)
                clean = dict(
                    kind=data["kind"],
                    properties=list(map(float, data["properties"])),
                    nodes=np.asarray(data["nodes"], float).tolist(),
                    members=np.asarray(data["members"], float).astype(int).tolist(),
                )
                self.replace(clean)
            except (
                ValueError,
                TypeError,
                KeyError,
                OSError,
                OverflowError,
                np.linalg.LinAlgError,
            ) as err:
                messagebox.showerror("Invalid project", str(err))

    def save(self):
        if self.run():
            path = filedialog.asksaveasfilename(
                defaultextension=".json", filetypes=[("MechFEM", "*.json")]
            )
            if path:
                try:
                    Path(path).write_text(json.dumps(self.model, indent=2), encoding="utf8")
                    self.saved = self.model
                    self.status.set("Saved   /   " + path)
                except OSError as err:
                    messagebox.showerror("Save failed", str(err))

    def export(self):
        if self.run():
            path = filedialog.asksaveasfilename(
                defaultextension=".pdf", filetypes=[("PDF", "*.pdf")]
            )
            if path:
                try:
                    report(path, self.model, self.result, self.fig)
                    self.status.set("Report   /   " + path)
                except OSError as err:
                    messagebox.showerror("Export failed", str(err))

    def run(self):
        self.stop()
        try:
            model = self.read()
            with np.errstate(over="raise", invalid="raise", divide="raise"):
                result = analyze(model)
        except (ValueError, ArithmeticError, np.linalg.LinAlgError) as err:
            self.status.set("Analysis failed. Display shows last successful run.")
            messagebox.showerror("Check model", str(err))
            return False
        self.model, self.result = model, result
        mode = max(0, self.mode.current())
        self.mode["values"] = [f"{i}  /  {f:.5g} Hz" for i, f in enumerate(result["hz"], 1)]
        self.mode.current(min(mode, len(result["hz"]) - 1))
        self.results.delete(*self.results.get_children())
        for i, (u, r) in enumerate(zip(result["u"], result["reactions"])):
            vals = np.r_[u * [1000, 1000, 1], r]
            self.results.insert("", "end", values=[i, *[f"{x:.5g}" for x in vals]])
        peak = max(np.linalg.norm(result["u"][:, :2], axis=1)) * 1000
        stress = np.abs(result["stress"]).max() / 1e6
        self.summary.configure(
            text=f"Peak nodal motion   {peak:.4g} mm     |     Max |σ|   {stress:.4g} MPa     |     f₁   {result['hz'][0]:.5g} Hz"
        )
        self.status.set(
            "Last run   /   Linear static + free vibration     •     Edit a node by double-clicking. Run again after edits."
        )
        self.draw()
        return True

    def select(self, event):
        self.stop()
        if event.widget == self.mode:
            self.view.current(2)
        self.draw()

    def stop(self):
        if self.timer is not None:
            self.root.after_cancel(self.timer)
            self.timer = None
        self.play.configure(text="Animate")

    def animate(self):
        if self.timer is not None:
            self.stop()
            self.draw()
            return
        self.view.current(2)
        if not self.run():
            return
        self.play.configure(text="Stop")
        self.phase = 0
        self.tick()

    def tick(self):
        self.phase += 0.14
        self.lines.set_segments(self.points + np.cos(self.phase) * self.offset)
        self.canvas.draw()
        self.timer = self.root.after(40, self.tick)

    def draw(self):
        self.members.configure(bg=self.panel, fg=self.ink, insertbackground=self.ink)
        fig = self.fig
        fig.clear()
        fig.set_facecolor(self.panel)
        ax = fig.add_subplot()
        ax.set_facecolor(self.panel)
        ax.tick_params(colors=self.muted, labelsize=8)
        for spine in ax.spines.values():
            spine.set_visible(False)
        ax.set_axisbelow(True)
        ax.grid(color=self.muted, alpha=0.16)
        r = self.result
        view = self.view.current()
        title = VIEWS[view]
        if view >= 3:
            if view == 3:
                values = np.linalg.norm(r["u"][:, :2], axis=1) * 1000
                title = "Nodal displacement magnitude   /   mm"
                ax.bar(np.arange(len(values)), values, color=self.accent)
            elif view == 4:
                bounds = r["stress"] / 1e6
                x = np.arange(len(bounds))
                ax.bar(x - 0.2, bounds[:, 0], 0.4, color="#488ae4", label="Minimum")
                ax.bar(x + 0.2, bounds[:, 1], 0.4, color="#ee7957", label="Maximum")
                ax.legend(frameon=False, labelcolor=self.ink)
                title = "Member normal stress   /   MPa"
            else:
                x = np.arange(1, len(r["hz"]) + 1)
                ax.bar(x, r["hz"], color=self.accent)
                title = "Natural frequencies   /   Hz"
            ax.set_xlabel(["Node", "Member", "Mode"][view - 3], color=self.muted)
            ax.xaxis.get_major_locator().set_params(integer=True)
        else:
            xy, edges = r["xy"], r["edges"]
            size = np.ptp(xy, axis=0).max()
            ax.set_aspect("equal")
            ax.set_xlim(xy[:, 0].min() - 0.24 * size, xy[:, 0].max() + 0.24 * size)
            ax.set_ylim(xy[:, 1].min() - 0.25 * size, xy[:, 1].max() + 0.25 * size)
            ax.set_xlabel("X (m)", color=self.muted)
            ax.set_ylabel("Y (m)", color=self.muted)
            if view == 1:
                stress = r["stress"] / 1e6
                peak = abs(stress).max() or 1
                lines = LineCollection(
                    xy[edges], linewidths=6, cmap="coolwarm", norm=Normalize(-peak, peak)
                )
                lines.set_array(stress[np.arange(len(edges)), abs(stress).argmax(axis=1)])
                ax.add_collection(lines)
                cb = fig.colorbar(lines, ax=ax, shrink=0.75)
                cb.ax.tick_params(colors=self.ink)
                title = "Governing normal stress (MPa)   /   − compression   + tension"
                for n, p in enumerate(xy[edges].mean(axis=1)):
                    ax.annotate(
                        f"{n}  {lines.get_array()[n]:.3g}",
                        p,
                        xytext=(6, 7),
                        textcoords="offset points",
                        color=self.ink,
                        fontsize=9,
                    )
            else:
                E, _, _, _, c = self.model["properties"]
                u = r["u"] if view == 0 else r["modes"][self.mode.current()]
                self.points, drift, _ = curves(xy, edges, u, E, c, self.model["kind"])
                maximum = np.linalg.norm(drift, axis=2).max()
                scale = 0.12 * size / maximum if maximum else 1
                self.offset = drift * scale
                ax.add_collection(
                    LineCollection(xy[edges], colors=self.muted, linestyles="--", linewidths=2)
                )
                self.lines = LineCollection(
                    self.points + self.offset, colors=self.accent, linewidths=3
                )
                ax.add_collection(self.lines)
                title = (
                    f"Deformation ×{scale:.4g}   /   dashed original"
                    if view == 0
                    else "Mode " + self.mode.get() + "   /   normalized motion"
                )
            for i, row in enumerate(self.model["nodes"]):
                p = xy[i]
                locks = "".join(k for k, v in zip("XYR", row[5:]) if v)
                ax.scatter(*p, s=55, marker="s" if locks else "o", color=self.ink, zorder=4)
                ax.annotate(
                    f"{i}  {locks}",
                    p,
                    xytext=(6, -15),
                    textcoords="offset points",
                    color=self.ink,
                    fontsize=9,
                )
                force = np.array(row[2:4])
                if not view and force.any():
                    start = p - 0.16 * size * force / np.linalg.norm(force)
                    ax.annotate(
                        "", p, start, arrowprops=dict(arrowstyle="->", color="#f18a36", lw=2)
                    )
                if not view and row[4]:
                    ax.annotate(
                        f"M {row[4]:g}",
                        p,
                        xytext=(8, 10),
                        textcoords="offset points",
                        color="#ed8332",
                    )
        ax.set_title(title, loc="left", color=self.ink, pad=12, fontsize=11)
        self.canvas.draw_idle()


def main():
    root = tk.Tk()
    Studio(root)
    root.mainloop()


if __name__ == "__main__":
    main()
