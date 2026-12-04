"""Ambil HANYA teks rumus (elemen <f>) dari .xlsx, tanpa nilai sel.
Pakai: python3 -I rumus.py <xlsx> <keluaran.txt>
Rumus yang sama polanya (beda nomor baris saja) diringkas jadi satu.
"""
import re
import sys
import zipfile
import xml.etree.ElementTree as ET

NS = {"m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main",
      "r": "http://schemas.openxmlformats.org/officeDocument/2006/relationships"}
RID = "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id"

src, out = sys.argv[1], sys.argv[2]
z = zipfile.ZipFile(src)
wb = ET.fromstring(z.read("xl/workbook.xml"))
rels = ET.fromstring(z.read("xl/_rels/workbook.xml.rels"))
target = {r.get("Id"): r.get("Target") for r in rels}

def pola(f):
    # ganti nomor baris relatif supaya rumus per baris diringkas
    return re.sub(r"(?<![A-Za-z_])(\$?[A-Z]{1,3})(\d+)\b", r"\1#", f)

with open(out, "w") as o:
    for s in wb.find("m:sheets", NS):
        nama = s.get("name")
        t = target[s.get(RID)].lstrip("/")
        path = t if t.startswith("xl/") else "xl/" + t
        root = ET.fromstring(z.read(path))
        dilihat = {}
        for c in root.iter("{%s}c" % NS["m"]):
            f = c.find("m:f", NS)
            if f is None or not (f.text or "").strip():
                continue
            ref = c.get("r")
            kol = re.match(r"[A-Z]+", ref).group(0)
            kunci = (kol, pola(f.text))
            if kunci in dilihat:
                dilihat[kunci][1] += 1
            else:
                dilihat[kunci] = [ref, 1, f.text]
        o.write(f"\n===== {nama} ({len(dilihat)} pola rumus) =====\n")
        for (kol, _), (ref, n, teks) in dilihat.items():
            o.write(f"{ref} [x{n}] ={teks}\n")
print("selesai")
