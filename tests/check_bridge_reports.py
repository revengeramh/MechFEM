"""Inspect exported bridge reports independently of the JavaScript ZIP writer."""
from math import isclose
import sys
import xml.etree.ElementTree as ET
import zipfile


X = {"s": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
W = {"w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main"}


def parse_package(path):
    archive = zipfile.ZipFile(path)
    assert archive.testzip() is None
    for name in archive.namelist():
        if name.endswith((".xml", ".rels")):
            ET.fromstring(archive.read(name))
    return archive


def sheet(archive, name):
    book = ET.fromstring(archive.read("xl/workbook.xml"))
    index = next(i for i, element in enumerate(book.findall("s:sheets/s:sheet", X), 1)
                 if element.attrib["name"] == name)
    return ET.fromstring(archive.read(f"xl/worksheets/sheet{index}.xml"))


def numeric_cell(root, address):
    cell = root.find(f".//s:c[@r='{address}']", X)
    assert cell is not None and cell.get("t") in (None, "n"), address
    return float(cell.findtext("s:v", namespaces=X))


def main():
    word, excel, lang = map(str, sys.argv[1:])
    project = "خرپای پل" if lang == "fa" else "Bridge validation"
    with parse_package(excel) as book:
        forces = sheet(book, "Forces")
        assert isclose(numeric_cell(forces, "B8"), -11.25, abs_tol=1e-8)
        reactions = sheet(book, "Reactions")
        for cell in ("C2", "C3"):
            assert isclose(numeric_cell(reactions, cell), 7.5, abs_tol=1e-8)
        displacement = sheet(book, "Displacement")
        assert isclose(numeric_cell(displacement, "C3"), -.0965625, abs_tol=1e-9)
        assert any(project in str(book.read(name), "utf-8") for name in book.namelist()
                   if name.startswith("xl/worksheets/") and name.endswith(".xml"))
    with parse_package(word) as doc:
        tree = ET.fromstring(doc.read("word/document.xml"))
        text = "\n".join(x.text or "" for x in tree.findall(".//w:t", W))
        assert project in text and "-11.25" in text
        for unit in ("N (kN)", "Uy (mm)"):
            assert unit in text
        if lang == "fa":
            assert tree.find(".//w:bidi", W) is not None
        for name in [n for n in doc.namelist() if n.endswith(".png")]:
            assert doc.read(name).startswith(b"\x89PNG\r\n\x1a\n")
    print("Validated", lang, "Word/Excel packages, units, and signed bridge output")


if __name__ == "__main__":
    main()
