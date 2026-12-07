# P18: Kartu papan selalu berjudul dan berlabel modul

> Dibuat PM 7 Des 2026, ACC Owner (pratinjau teks di chat). Alat PM, bukan aplikasi. Cabang `codex/p18` dari `origin/main`.

Sekarang kartu `BUG-n` di kolom "OK · tunggu rilis" hanya menampilkan kode, karena `~/Documents/claude-project/alat-pm/papan-tugas.py` mengambil judul dan modul dari brief `docs/brief/P*.md` saja.

## Hasil diminta
```
▌BUG-2 Pesan error teknis di dialog Bayar
│Finance · OK · tunggu rilis
```
- Berlaku di kolom OK · tunggu rilis (termasuk isi kartu kelompok), Prod, dan riwayatnya.
- Prod: baris keterangan diawali modul, sisanya tetap (mis. `Finance · Prod v1.0 · 7 Des`).
- Judul dan modul: entri `papan.json` (`todo`/`blocked`/`prod`) bila ada; bila tidak, brief `docs/brief/P*.md` atau `docs/brief/bug/BUG-*.md`. Kartu bug tetap punya judul walau entrinya sudah dihapus dari `papan.json`. Enter tetap membuka brief.
- Judul kepanjangan dipotong `…` seperti kartu lain. Kolom lain tidak berubah.

## Aturan kerja
- Cadangkan dulu `papan-tugas.py` (`.bak-p18`). Jangan mengubah data `papan.json`, `tugas-ok.json`, `agents.json`.
- Tambah tes ramping di `alat-pm/tes_papan.py`; `python3 -m py_compile` dan tes lulus. Tempel keluaran render asli (lebar 190) di QA.
- Salin hasil akhir ke `docs/brief/referensi-papan-tugas/papan-tugas.py`. Tulis `docs/modul/platform/DEV-P18.md` dan `QA-P18.md`. Commit dan push cabang.
