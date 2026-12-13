# BUG-20 · Jarak bawah tabel dan catatan kaki rapat ke tepi kartu

**Tujuan:** Tabel dan catatan kaki nyaman dibaca, dan kesalahan jarak tidak terulang di menu baru.

Temuan uji Owner 13 Des 2026 (end-to-end Alur 1 Pengaturan, Staging, akun Owner). Peran dan istilah baru: Crew, Crew Outlet, Crew CK (Owner 13 Des, Q7 A). Brief gabungan dibuat setelah Owner bilang "selesai tes"; kartu ini tampungan, belum diluncurkan.

## Masalah
Tabel di Pengaturan jadwal (Tanggal merah, Denda telat, Omzet Majoo) tidak punya ruang bawah yang cukup: catatan kaki ("2 dari maks. 10 tanggal…", "Aturan berlaku untuk semua Outlet…") menempel ke tepi kartu, dan bar pagination Omzet Majoo rapat ke bawah. Acuan benar: Inventori Stok (bar pagination punya padding bawah).

## Cara melihat
Head Office › HRD › Jadwal › Pengaturan jadwal › tab Tanggal merah, Denda telat, Omzet Majoo; bandingkan dengan CK › Inventori Stok.

## Hasil diminta
1. Perbaiki jarak bawah di `tabel-jadwal.tsx` (kelas `mb-4`/tinggi) dan komponen bersama yang dipakai. Catatan kaki punya jarak yang sama dengan bar pagination Inventori Stok.
2. **Audit semua menu** yang memakai tabel/kartu/catatan kaki (HRD, Gaji, Absensi, CK, Finance, Logistik, Maintenance): daftar menu yang jaraknya salah, lalu perbaiki semuanya di brief yang sama.
3. **Acuan ke depan (Owner Q8 B):** tambah aturan ke design system hub (jarak bawah minimal kartu/tabel/catatan kaki) dan satu tes otomatis di komponen tabel bersama yang mengukur jarak bawah minimal (Playwright 1280 px dan 360 px). Brief layar berdaftar wajib menyebut aturan ini.

## Tangkapan
![tanggal merah catatan kaki rapat](../../modul/hrd/referensi-kumpulan-bug/uji-alur1-13des/tanggal-merah-catatan-kaki-rapat.png)
*tanggal merah catatan kaki rapat*

![tanggal merah catatan kaki dilingkari](../../modul/hrd/referensi-kumpulan-bug/uji-alur1-13des/tanggal-merah-catatan-kaki-dilingkari.png)
*tanggal merah catatan kaki dilingkari*

![denda telat catatan kaki rapat](../../modul/hrd/referensi-kumpulan-bug/uji-alur1-13des/denda-telat-catatan-kaki-rapat.png)
*denda telat catatan kaki rapat*

![acuan inventori stok jarak benar](../../modul/hrd/referensi-kumpulan-bug/uji-alur1-13des/acuan-inventori-stok-jarak-benar.png)
*acuan inventori stok jarak benar*

Tangkapan omzet-pagination-rapat (data omzet asli) disimpan di luar repo: `referensi-lokal/uji-alur1/` di laptop, berkas omzet-pagination-rapat.png.
