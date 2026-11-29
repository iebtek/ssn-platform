"""Baca Excel tanpa menulis salinan. Teruskan sel yang diperlukan melalui stdin."""
import json
import re
import subprocess
import sys
from importlib import import_module
from pathlib import Path
from xml.etree import ElementTree as ET
from zipfile import ZipFile

SUMBER = Path.home() / "Documents/claude-project/SN-Sistem/data-sumber/CK Stock (4).xlsx"


def baca_hpp(path):
    with ZipFile(path) as buku:
        def xml(part):
            return ET.fromstring(buku.read(part))

        def teks(node):
            return "".join(t.text or "" for t in node.iterfind(".//{*}t"))

        string = [teks(s) for s in xml("xl/sharedStrings.xml")] if "xl/sharedStrings.xml" in buku.namelist() else []
        relasi = {r.get("Id"): r.get("Target") for r in xml("xl/_rels/workbook.xml.rels")}
        tab = next(tab for tab in xml("xl/workbook.xml").findall(".//{*}sheet")
                   if tab.get("name") == "HPP Database")
        target = relasi[next(v for k, v in tab.attrib.items() if k.endswith("}id"))]
        lembar = xml(target.lstrip("/") if target.startswith("/") else "xl/" + target)
        kolom = {nama: i for i, nama in enumerate("A B C D E F G H I J K L M N O P Q R S T U V W X Y Z AA AB AC AD".split())}
        pakai = {"A", "C", "D", "E", "F", "J", "M", "N", "V", "AB", "AC", "AD"}
        hasil = []
        for baris in lembar.findall(".//{*}sheetData/{*}row"):
            nomor = int(baris.get("r"))
            while len(hasil) < nomor:
                hasil.append([])
            for sel in baris.findall("{*}c"):
                col = re.sub(r"[0-9]", "", sel.get("r"))
                if col not in pakai:
                    continue
                nilai = teks(sel) if sel.get("t") == "inlineStr" else sel.findtext("{*}v")
                if nilai is None:
                    continue
                indeks = kolom[col]
                hasil[-1].extend([None] * max(0, indeks + 1 - len(hasil[-1])))
                hasil[-1][indeks] = string[int(nilai)] if sel.get("t") == "s" else nilai
        return hasil


def main():
    args = sys.argv[1:]
    masalah = "--masalah" in args
    args = [arg for arg in args if arg != "--masalah"]
    if len(args) > 1:
        return "Gunakan cek-impor-resep.py [jalur-xlsx] [--masalah]"
    path = Path(args[0]).expanduser() if args else SUMBER
    data = import_module("cek-impor").workbook(path)
    data["supplier"] = [["Nama", "Keterangan"]]
    data["resep"] = baca_hpp(path)
    skrip = Path(__file__).with_suffix(".mjs")
    return subprocess.run(["node", skrip, *(["--masalah"] if masalah else [])],
                          input=json.dumps(data), text=True).returncode


if __name__ == "__main__":
    sys.dont_write_bytecode = True
    try:
        sys.exit(main())
    except Exception:
        sys.exit("Gagal membaca sumber resep. Periksa jalur dan format berkas.")
