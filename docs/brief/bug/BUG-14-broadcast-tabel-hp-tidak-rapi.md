# BUG-14 · Tabel Broadcast tidak rapi di HP

**Tujuan:** daftar Broadcast di HP (360 px) enak dibaca dan seragam dengan daftar lain, sehingga HRD tidak menemukan layar yang terlihat setengah jadi.

## Cara melihat
Head Office > Komunikasi > Broadcast, lebar 360 px. Acuan: `docs/modul/hrd/referensi-uji-9des/128.png` (temuan Owner uji P30, 9 Des).

## Yang terlihat salah
- Kolom cari kosong tanpa petunjuk isi.
- Kartu baris punya ruang kosong besar di dalam dan di bawah (kartu setinggi ~400 px untuk 5 baris informasi).
- Label kiri dan nilai kanan tidak sejajar rapi; lencana status dan ikon aksi melayang di kanan bawah.
- Area kosong di dasar kartu daftar.

## Hasil diminta
1. Samakan tampilan HP dengan daftar CK/HRD lain (Supplier, Purchase Order, Data Karyawan di 360 px): bandingkan tangkapan berdampingan. **Tanpa gaya atau ikon baru** (pola tombol CK terkunci; hub `docs/panduan/design-system/index.html`).
2. Kolom cari punya teks petunjuk seperti daftar lain.
3. Cari penyebab ruang kosong (`DaftarHRD`, `JudulBarisHRD`, `InfoBarisHRD`, `data-hrd-*`) dan perbaiki di komponen HRD bersama bila di sana; periksa Dokumen, Data Karyawan, dan Laporan Pembayaran tidak ikut berubah buruk (tangkapan 360 dan 1280 sebelum/sesudah).
4. Aturan UI 1–3 tetap (tabel bersama, pagination bersyarat, satu aksi satu pesan). Perbarui hub bila komponen bersama berubah.
5. DEV/QA-BUG14.md dengan tangkapan 360/1280, tes terkait, commit, push.
