# BUG-33 · Pembatalan rencana dan koreksi versi jadwal

Temuan Owner · Staging, akun Owner · Alur 2, 13 Des 2026. Termasuk [P86](../P86-revisi-uji-alur2.md), Locked 14 Des 2026.

## Cara melihat

Jadwal › Riwayat versi. Baris Direncanakan, Aktif, Diganti saat ini hanya menyediakan aksi lihat. Ada juga status Berakhir.

## Keputusan desain Owner · 13 Des 2026

Owner, Manager dan HRD boleh membatalkan rencana dengan alasan wajib. Simpan waktu, pelaku dan riwayat Dibatalkan; tanpa hapus permanen. Jadwal sebelumnya berlanjut hingga versi sah berikutnya. Bila tidak ada jadwal sebelumnya, kembali ke Belum ada jadwal dan beri peringatan Dashboard. Versi aktif direvisi paling cepat besok WIB tanpa pengecualian. Diganti dan Berakhir bisa dilihat atau disalin sebagai versi baru; Dibatalkan hanya bisa dilihat.

**Revisi tampilan 13 Des:** Batalkan rencana langsung lewat popup dari Aksi pada baris Direncanakan di Riwayat versi, bukan halaman tersendiri. Sesudah konfirmasi kembali ke Riwayat. Lampiran 400 tetap di luar repo.

## Acuan kode

supabase/migrations/20261214004900_hrd_jadwal_outlet.sql:33–75,166–217,232–258; apps/web/app/head-office/jadwal/riwayat.tsx. Cek bentrok lintas Outlet, Crew, Berkah, periode gaji dan draf yang sedang dibuka pengguna lain.

## Tangkapan

[![Tangkapan 391](../../modul/hrd/referensi-kumpulan-bug/uji-alur2-13des/391.png)](../../modul/hrd/referensi-kumpulan-bug/uji-alur2-13des/391.png)
