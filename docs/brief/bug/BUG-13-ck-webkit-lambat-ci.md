# BUG-13 · Menu CK lambat di WebKit HP, tes CI merah di `main`

**Tujuan:** CI `main` dan semua cabang bisa hijau lagi tanpa mengubah hasil kerja HRD, dan menu Central Kitchen tidak lambat memuat detail PO/Faktur.

## Cara melihat
- CI `main` #48266102488 (9 Des, kode `12a5bab5`) merah: 13 tes, **semuanya profil `webkit-360`**, semuanya menu CK (PO, Faktur, pembayaran, cek harga, kartu Data Karyawan).
- Pola sama di cabang P28 dan P29 (7 dan 22 tes, hanya `webkit-360`). Di laptop tes-tes itu lulus saat diulang satu worker.
- Beberapa run terpotong batas 45 menit (runner laptop ber-load tinggi saat 3 CI jalan bersamaan).

## Petunjuk dari agent (belum terbukti)
- Kueri katalog satuan lokal memakan ~1,57 detik dengan kolom harga, ~3 ms tanpanya (laporan C#2, QA-P29). Detail PO menunggu katalog itu sekitar 10 detik di sampel `main`.
- Batas 10 detik tes (`TimeoutError`) habis di WebKit yang lebih lambat.

## Hasil diminta
1. Cari penyebab kelambatan muat detail PO/Faktur (kueri katalog dengan kolom harga) dan perbaiki di sumbernya, bukan dengan menaikkan batas waktu tes.
2. Bila perlu, atur jumlah worker/profil WebKit di CI supaya suite selesai di bawah 45 menit.
3. Bukti: CI `main` hijau di `webkit-360`, tanpa tes yang dilonggarkan.
4. Catat di DEV/QA apa yang diukur sebelum dan sesudah.

## Acuan
- `docs/modul/hrd/QA-P29.md` (diagnosis C#2), `docs/modul/hrd/QA-BUG12.md` (diagnosis C#3 soal beban runner).
