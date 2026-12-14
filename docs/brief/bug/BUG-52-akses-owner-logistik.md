# BUG-52 · Owner belum bisa lapor kerusakan, mencatat CheckPoint, dan lapor ambil barang

Locked 14 Des 2026 · dikerjakan di [P91](../P91-revisi-uji-alur4.md). Bila berbeda, P91 yang berlaku.

Ditemukan 14 Des 2026 saat menyiapkan uji Alur 4. Keputusan Owner (2 A): dikerjakan bersama temuan Alur 4, setelah Owner bilang "selesai tes".

## Cara melihat

Dengan akun Owner: menu **Lapor kerusakan** tidak ada di ruang Outlet; halaman CheckPoint dan Ambil barang hanya bisa dilihat, tanpa tombol mencatat atau melapor.

## Hasil diminta

Sesuai aturan "Owner = superadmin aplikasi": Owner bisa melakukan ketiga aksi itu dari menu, tautan langsung, dan server, dengan jejak pelaku sebenarnya. Hak peran lain tidak berubah.

## Acuan kode (dicek di `main`)

- Lapor kerusakan: `hrd_lapor_kerusakan` hanya `crew` (`20261210002000_hrd_maintenance.sql`); menu disembunyikan di `apps/web/app/gaya/workspaces.ts`.
- Catat CheckPoint: `hrd_catat_checkpoint` hanya `logistik` (`20261210004700_hrd_checkpoint_jam_percobaan.sql`); `boleh_catat` di `hrd_checkpoint_hari`.
- Lapor ambil barang: `hrd_lapor_ambil` hanya `logistik` (`20261210004400_hrd_ambil_barang.sql`).
- Terkait, ditemukan sekalian: mengatur jadwal pengambilan di Faktur pembelian hanya `purchasing` (`20261210004300_hrd_pengambilan_faktur.sql`).

## Belum diputuskan saat dikerjakan

Laporan kerusakan dan CheckPoint memakai data karyawan atau Outlet pencatat. Akun Owner belum tentu tertaut ke karyawan; brief pengerjaan harus menjawab Outlet dan nama pelapor yang dipakai.

## Tangkapan

Tidak ada lampiran Owner; temuan dari pembacaan kode.
