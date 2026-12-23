"""Check actual Office archive contents against a solved report preview."""
import json
import math
import sys
import xml.etree.ElementTree as ET
import zipfile

W = {"w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main"}
X = {"x": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}


def same(actual, expected):
    if actual == expected:
        return True
    try:
        return math.isclose(float(actual), float(expected), rel_tol=1e-6, abs_tol=1e-16)
    except ValueError:
        return False


def compare(actual, expected):
    assert len(actual) == len(expected), (len(actual), len(expected))
    for a, e in zip(actual, expected):
        assert len(a) == len(e), (a, e)
        assert all(same(v, w) for v, w in zip(a, e)), (a, e)


def inspect(path, tables, figure_count, word):
    with zipfile.ZipFile(path) as z:
        assert z.testzip() is None
        for name in z.namelist():
            if name.endswith((".xml", ".rels")):
                ET.fromstring(z.read(name))
        prefix = "word" if word else "xl"
        images = [p for p in z.namelist() if p.startswith(prefix + "/media/")]
        assert len(images) == figure_count, images
        assert all(z.read(p).startswith(b"\x89PNG\r\n\x1a\n") for p in images)
        if word:
            root = ET.fromstring(z.read("word/document.xml"))
            actual = [
                [["".join(t.itertext()) for t in row.findall("w:tc", W)]
                 for row in table.findall("w:tr", W)]
                for table in root.findall(".//w:tbl", W)
            ]
        else:
            root = ET.fromstring(z.read("xl/workbook.xml"))
            sheets = root.findall(".//x:sheet", X)
            assert len(sheets) == len(tables) + 1
            actual = []
            for i in range(2, len(sheets) + 1):
                sheet = ET.fromstring(z.read(f"xl/worksheets/sheet{i}.xml"))
                actual.append([
                    ["".join(c.itertext()) for c in row.findall("x:c", X)]
                    for row in sheet.findall(".//x:row", X)
                ])
        assert len(actual) == len(tables)
        for a, e in zip(actual, tables):
            compare(a, e)


if __name__ == "__main__":
    word, excel, figure_count = sys.argv[1:]
    tables = json.load(sys.stdin.buffer)
    inspect(word, tables, int(figure_count), True)
    inspect(excel, tables, int(figure_count), False)
