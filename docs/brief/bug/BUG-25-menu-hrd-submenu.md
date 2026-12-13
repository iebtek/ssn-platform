# BUG-25 · Menu HRD: Absensi dan Gaji jadi submenu di dalam HRD

**Tujuan:** Menu HRD ringkas, dan ada pola submenu untuk menu yang makin banyak.

Temuan uji Owner 13 Des 2026 (end-to-end Alur 1 Pengaturan, Staging, akun Owner). Peran dan istilah baru: Crew, Crew Outlet, Crew CK (Owner 13 Des, Q7 A). Brief gabungan dibuat setelah Owner bilang "selesai tes"; kartu ini tampungan, belum diluncurkan.

## Masalah
Sekarang Absensi HRD dan Gaji adalah grup sendiri di Head Office. Owner ingin semuanya di bawah HRD, dan susunan submenu ini jadi pola design system untuk menu yang makin banyak.

## Cara melihat
Sidebar Head Office sebagai Owner, HRD, Finance, dan Manager.

## Hasil diminta
1. **Keputusan Owner (Q5 A):** grup HRD berisi Data Karyawan, Freelance, Verifikasi pengajuan, Jadwal, **Absensi** (Dashboard HRD, Rekap absen, Periksa foto), **Gaji** (Periode gaji, Tunjangan/Penyesuaian, Pengaturan gaji). Komunikasi, Maintenance, Logistik, Finance tetap grup biasa.
2. Hak akses tidak berubah: Finance hanya Gaji › Periode gaji (+ grup Finance), Manager tanpa Tunjangan/Penyesuaian, HRD melihat HRD + Komunikasi. Ubah `apps/web/app/gaya/workspaces.ts` dan komponen sidebar (tipe `MenuGroup` mendukung dua tingkat); breadcrumb Head Office › HRD › Gaji › Periode gaji.
3. Tambah komponen "menu dua tingkat" ke design system hub (nama, buka/tutup, keyboard, indentasi). Perbarui tes yang menyebut grup lama.

## Syarat sebelum jalan
Perlu mockup M5 disetujui Owner.

## Tangkapan
![sidebar gaji submenu sekarang](../../modul/hrd/referensi-kumpulan-bug/uji-alur1-13des/sidebar-gaji-submenu-sekarang.png)
*sidebar gaji submenu sekarang*
