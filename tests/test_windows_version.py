import pytest
from windows.version import file_version, read_version


@pytest.mark.parametrize("version, expected", [
    ("0.7.1", "0.7.1.0"),
    ("0.8.0a1", "0.8.0.0"),
    ("0.8.0b1", "0.8.0.0"),
    ("1.0.0rc1", "1.0.0.0"),
    ("1.0.0", "1.0.0.0"),
    ("1.0.1rc1", "1.0.1.0"),
    ("1.0.1rc2", "1.0.1.0"),
])
def test_version_read_and_windows_metadata(tmp_path, version, expected):
    (tmp_path / "pyproject.toml").write_text(f'[project]\nversion = "{version}"\n')
    assert read_version(tmp_path) == version
    assert file_version(version) == expected


@pytest.mark.parametrize("version", ["latest", "1.0", "1.0.0rc0"])
def test_invalid_release_version_rejected(tmp_path, version):
    (tmp_path / "pyproject.toml").write_text(f'[project]\nversion = "{version}"\n')
    with pytest.raises(ValueError):
        read_version(tmp_path)


def test_windows_version_field_limit():
    with pytest.raises(ValueError):
        file_version("65536.0.0")
