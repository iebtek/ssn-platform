# BUG-57 · Batas tiba berbeda antara rute dan tombol

Locked 14 Des 2026 · dikerjakan di [P91](../P91-revisi-uji-alur4.md). Bila berbeda, P91 yang berlaku.

**Cara melihat:** Pilih outlet kedua sebagai kedatangan pertama.

**Hasil diminta / usulan audit:** Daftar mengacu posisi rute, aksi dan server urutan tiba aktual. Selaraskan sesuai putusan Owner; periksa juga antrean offline, laporan dan koreksi.

**Acuan** (`origin/main` `9985ea03`): `apps/web/app/head-office/checkpoint/layar.tsx:61,192–196,322; packages/domain/src/logistik.ts`.

**Keputusan desain Owner (14 Des 2026, draf untuk review):** Batas melekat pada outlet, bukan urutan kunjungan aktual. Warujayeng tetap 10.10 meski pertama. Samakan di daftar, form, aksi, server, laporan dan antrean offline. Jangan tulis ulang riwayat.

## Tangkapan

![Tangkapan 435](../../modul/hrd/referensi-kumpulan-bug/alur4-435.png)
