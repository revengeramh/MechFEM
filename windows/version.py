"""Single version source for the Windows UI and installer (Python 3.9+)."""
from pathlib import Path
import re
import sys


def read_version(root=None):
    root = Path(root) if root is not None else Path(__file__).resolve().parents[1]
    text = (root / "pyproject.toml").read_text(encoding="utf-8")
    match = re.search(r'^version\s*=\s*"([^"]+)"\s*$', text, re.MULTILINE)
    if not match or not re.fullmatch(r"\d+\.\d+\.\d+(?:(?:a|b|rc)[1-9]\d*)?", match[1]):
        raise ValueError("Expected a numeric major.minor.patch or prerelease version")
    return match[1]


def file_version(version):
    # Windows PE metadata requires four numeric fields; the FileVersion
    # string and installer registry value preserve the prerelease suffix.
    parts = re.split(r"a|b|rc", version, maxsplit=1)[0].split(".")
    if len(parts) != 3 or any(not 0 <= int(part) <= 65535 for part in parts):
        raise ValueError("Version exceeds Windows file version limits")
    return ".".join(parts + ["0"])


if __name__ == "__main__":
    version = read_version()
    print(file_version(version) if sys.argv[1:] == ["--file-version"] else version)
