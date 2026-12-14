# BUG-55 · Jatuh tempo Maintenance cukup tanggal

Locked 14 Des 2026 · dikerjakan di [P91](../P91-revisi-uji-alur4.md). Bila berbeda, P91 yang berlaku.

**Cara melihat:** Pilih Valid dan isi tanggal. Simpan masih mensyaratkan jam.

**Hasil diminta / usulan audit:** Hapus input jam. Batas waktu menentukan tunjangan. Jaga riwayat, periode Final dan jam pelaporan/mulai/selesai.

**Acuan** (`origin/main` `9985ea03`): `apps/web/app/head-office/maintenance/detail.tsx:63–100; packages/domain/src/hrd/maintenance.ts:44–54`.

**Keputusan desain Owner (14 Des 2026, draf untuk review):** Tanggal saja, batas sampai akhir tanggal itu di WIB. Riwayat lama tidak diubah.

## Tangkapan

![Tangkapan 430](../../modul/hrd/referensi-kumpulan-bug/alur4-430.png)
