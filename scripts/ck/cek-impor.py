"""Baca sumber dalam memori, kirim hanya kolom impor ke parser TypeScript."""
import csv
import json
import re
import subprocess
import sys
from pathlib import Path
from xml.etree import ElementTree as ET
from zipfile import ZipFile

ROOT = Path.home() / "Documents/claude-project/SN-Sistem/data-sumber"
TABS = {"Stock Master-CK": ("bahan", "ABCEFIJKL"), "HPP Database": ("produk", "ACMNUV")}


def workbook(path):
    result = {}
    with ZipFile(path) as book:
        def xml(part):
            return ET.fromstring(book.read(part))

        strings = ["".join(t.text or "" for t in x.iterfind(".//{*}t"))
                   for x in xml("xl/sharedStrings.xml")]
        links = {r.get("Id"): r.get("Target") for r in xml("xl/_rels/workbook.xml.rels")}
        for tab in xml("xl/workbook.xml").findall(".//{*}sheet"):
            if tab.get("name") not in TABS:
                continue
            name, columns = TABS[tab.get("name")]
            target = links[next(v for k, v in tab.attrib.items() if k.endswith("}id"))]
            sheet = xml(target.lstrip("/") if target.startswith("/") else "xl/" + target)
            rows = []
            for row in sheet.findall(".//{*}sheetData/{*}row"):
                index = int(row.get("r"))
                while len(rows) < index:
                    rows.append([])
                for cell in row.findall("{*}c"):
                    col = re.sub(r"[0-9]", "", cell.get("r"))
                    if len(col) != 1 or col not in columns:
                        continue
                    value = cell.findtext("{*}v")
                    if cell.get("t") == "inlineStr":
                        value = "".join(t.text or "" for t in cell.iterfind(".//{*}t"))
                    if value is None:
                        continue
                    pos = ord(col) - ord("A")
                    cells = rows[index - 1]
                    cells.extend([None] * max(0, pos + 1 - len(cells)))
                    cells[pos] = strings[int(value)] if cell.get("t") == "s" else value
            result[name] = rows
    return result


def main():
    data = workbook(ROOT / "CK Stock (4).xlsx")
    with (ROOT / "supplier-awal.csv").open(encoding="utf-8-sig", newline="") as file:
        data["supplier"] = list(csv.reader(file))
    return subprocess.run(["node", Path(__file__).with_suffix(".mjs")],
                          input=json.dumps(data), text=True).returncode


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception:
        sys.exit("Gagal membaca sumber impor. Periksa jalur dan format berkas.")
