# BUG-31 · Dashboard HRD umum di atas Data Karyawan

Temuan Owner · Staging, akun Owner · Alur 2, 13 Des 2026. Termasuk [P86](../P86-revisi-uji-alur2.md), Locked 14 Des 2026.

## Cara melihat

Head Office › Absensi HRD › Dashboard HRD: empat kartu dan tabel absen harian. Di calon P84 menu masih di dalam Absensi.

## Keputusan desain Owner · 13 Des 2026

Dashboard HRD menjadi menu pertama HRD, di atas Data Karyawan. Angka → pekerjaan menunggu → rincian per Outlet. Karyawan, absensi, pekerjaan verifikasi, jadwal dan progres gaji tanpa nominal. Hak akses tetap. Enam status: Belum ada jadwal, Semua libur, Belum waktunya, Menunggu, Lengkap, Perlu dicek. Nol terjadwal bukan otomatis Lengkap. Peringatan jika pembatalan meninggalkan Outlet tanpa jadwal.

**Revisi tampilan 13 Des:** Beranda HRD meniru Beranda CK: empat kartu angka dan panel dua kolom, lalu tabel enam Outlet langsung terlihat tanpa Cari Outlet. Pertahankan Kolom di kanan judul. Uji keenam baris, Kolom dan tampilan 360/1280. Lampiran 398 dan 402 tetap di luar repo.

## Acuan kode

apps/web/app/head-office/dashboard-hrd/page.tsx; apps/web/app/gaya/workspaces.ts (lihat juga P84).

## Tangkapan

[![Tangkapan 389](../../modul/hrd/referensi-kumpulan-bug/uji-alur2-13des/389.png)](../../modul/hrd/referensi-kumpulan-bug/uji-alur2-13des/389.png)
