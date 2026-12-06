#!/usr/bin/env python3
"""Pratinjau tampilan papan tugas kanban (data contoh, tanpa GitHub, tanpa AI)."""
import re
def c(n): return f"\033[38;5;{n}m"
R="\033[0m"; B="\033[1m"; D="\033[2m"
OWN, PM, AGT, BLK, OKC, TO, SUB = c(173), c(110), c(246), c(167), c(108), c(179), c(244)
W = 27
# kartu: (warna garis, judul, [baris tambahan])
cols = [
 ("BACKLOG", [(SUB,"Audit & rekam kinerja",[f"{D}Semua · 29 Nov{R}"]),
              (SUB,"Riwayat Harga Jual",[f"{D}CK · 30 Nov{R}"]),
              (SUB,"Bug: teks dialog WA PO",[f"{D}CK · 6 Des · {R}{BLK}bug{R}"]),
              (SUB,"Logo Google login",[f"{D}Platform · 29 Nov{R}"]),
              (SUB,"Acuan Packing 241 req",[f"{D}CK · 2 Des{R}"])]),
 ("TO DO · minggu ini", [(PM,"P14c-1 Bayar Supplier",[f"{D}Finance · C#1{R}"]),
              (TO,"P14c-2 Jatuh tempo",[f"{D}Finance · C#3 · {R}{TO}8 hari{R}"])]),
 ("WIP", [(AGT,"P16 Papan tugas",[f"{D}Alat PM · C#2{R}",
              f"{OKC}✓Agt{R} {TO}◐Psh{R} {D}○CI ○Main ○Stg{R}", f"{AGT}Giliran: Agent{R} {D}· 25 mnt{R}"]),
          (OWN,"P15h Pengajuan HRD",[f"{D}HRD · C#1{R}",
              f"{OKC}✓Agt ✓Psh ✓CI ✓Main ✓Stg{R}", f"{OWN}Giliran: Owner{R} {D}(uji Stg){R}"])]),
 ("BLOCKED", [(BLK,"P14d Wallet asli",[f"{D}Finance · C#3{R}", "Akses API Wallet belum", f"{OWN}Giliran: Owner{R}"])]),
 ("STAG", [(OKC,"Menunggu rilis v1.0",[f"{D}120 tugas · Enter=lihat{R}"]),
           (OKC,"P14z3 Satuan & harga",[f"{D}OK 6 Des · tunggu rilis{R}"])]),
 ("PROD/DONE", [(SUB,f"{D}(belum ada rilis Prod){R}",[])]),
]
pilih = 2  # kolom terpilih (WIP)
vis = lambda s: len(re.sub(r"\033\[[0-9;]*m","",s))
def pad(s): return s + " "*max(0, W-vis(s))
rows=[]
for col in cols:
    L=[]
    for warna, judul, isi in col[1]:
        L.append(f" {warna}▌{R}{B}{judul}{R}")
        L += [f" {warna}▏{R}{x}" for x in isi]
        L.append("")
    rows.append(L)
print(f"{B}PAPAN TUGAS{R} {D}· ssn-platform{R}" + " "*40 + f"{D}Laptop 22.41 (otomatis 5 dtk) · GitHub 22.30 · {R}r{D}=perbarui GitHub{R}\n")
head=[]
for i,(nama,kartu) in enumerate(cols):
    t=f" {nama} {D}({len(kartu) if nama!='PROD/DONE' else 0}){R}"
    head.append(pad(f"{B}\033[4m{t}{R}" if i==pilih else f"{B}{t}{R}"))
print(f"{D}│{R}".join(head))
print(D+"┼".join("─"*W for _ in cols)+R)
for i in range(max(map(len,rows))):
    print(f"{D}│{R}".join(pad(r[i] if i<len(r) else "") for r in rows))
print(D+"─"*(W*6+5)+R)
print(f"{D}←→{R} kolom  {D}↑↓{R} gulir  {D}Enter{R} buka brief  {D}f{R} filter modul  {D}s{R} riwayat Done  {D}r{R} perbarui GitHub  {D}q{R} keluar")
print(f"\n{D}Warna garis kartu:{R} {OWN}▌Owner{R}  {PM}▌PM{R}  {AGT}▌Agent{R}  {BLK}▌Blocked{R}  {OKC}▌OK/selesai{R}  {TO}▌lewat 1 minggu{R}  {SUB}▌ide{R}")
