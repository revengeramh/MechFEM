"""Shared fixtures for examples that normally display interactive figures."""
import pytest


@pytest.fixture
def example_display(monkeypatch, tmp_path):
    import matplotlib.pyplot as plt
    calls = []

    def show(*args, **kwargs):
        figures = [plt.figure(number) for number in plt.get_fignums()]
        assert figures and all(figure.axes for figure in figures)
        for figure in figures:
            figure.canvas.draw()
        calls.append(len(figures))

    plt.close("all")
    monkeypatch.chdir(tmp_path)
    monkeypatch.setattr(plt, "show", show)
    yield calls
    plt.close("all")
    assert calls, "Example did not reach its display step"
