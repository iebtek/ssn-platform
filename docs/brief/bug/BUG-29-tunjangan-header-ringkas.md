# BUG-29 · Header Tunjangan/Penyesuaian: buang kalimat dan tautan yang tidak perlu

**Tujuan:** Header hanya memuat yang dibutuhkan.

Temuan uji Owner 13 Des 2026 (end-to-end Alur 1 Pengaturan, Staging, akun Owner). Peran dan istilah baru: Crew, Crew Outlet, Crew CK (Owner 13 Des, Q7 A). Brief gabungan dibuat setelah Owner bilang "selesai tes"; kartu ini tampungan, belum diluncurkan.

## Masalah
Header memuat "Nilai tetap per karyawan ada di Pengaturan gaji." dan tautan "Buka Rekap gaji" di samping pilihan periode. Owner: tidak perlu.

## Cara melihat
HRD › Gaji › Tunjangan/Penyesuaian.

## Hasil diminta
1. Buang kalimat "Nilai tetap per karyawan ada di Pengaturan gaji." dan tautan "Buka Rekap gaji". Sisakan "Isi sebelum TF 2 (…)". Tes yang menyebut keduanya disesuaikan.

## Tangkapan
![tunjangan header](../../modul/hrd/referensi-kumpulan-bug/uji-alur1-13des/tunjangan-header.png)
*tunjangan header*
