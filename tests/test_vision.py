"""Offline contract checks, no network or credentials required."""
from pathlib import Path
import base64
import importlib.util
import io
import json
import pytest

spec = importlib.util.spec_from_file_location(
    "vision", Path(__file__).resolve().parents[1] / "windows/vision.py"
)
vision = importlib.util.module_from_spec(spec)
spec.loader.exec_module(vision)


def test_missing_key(monkeypatch):
    monkeypatch.delenv("OPENAI_API_KEY", raising=False)
    with pytest.raises(ValueError, match="key"):
        vision.read_image({})


def test_bad_image_rejected_before_request(monkeypatch):
    monkeypatch.setenv("OPENAI_API_KEY", "test")
    with pytest.raises(ValueError, match="image"):
        vision.read_image({"image": "YWJj"})


def test_structured_transcription(monkeypatch):
    monkeypatch.setenv("OPENAI_API_KEY", "test")
    def fake(req, timeout):
        body = json.loads(req.data)
        assert body["store"] is False
        assert body["text"]["format"]["strict"]
        assert body["input"][0]["content"][1]["type"] == "input_image"
        block = {"type":"output_text","text":json.dumps({"kind":"unsupported"})}
        response = {"status":"completed","output":[{"content":[block]}]}
        return io.BytesIO(json.dumps(response).encode())
    monkeypatch.setattr(vision.request,"urlopen",fake)
    result = vision.read_image({"image":base64.b64encode(bytes([255,216])).decode()})
    assert result["drawing"]["kind"] == "unsupported"
