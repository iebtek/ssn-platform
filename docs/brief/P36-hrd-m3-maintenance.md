# P36 · M3 Maintenance (C#1, cabang `codex/p36`, setelah P35 digabung)

**Tujuan:** laporan kerusakan, validasi, pengerjaan, dan verifikasi pindah dari Sheet ke aplikasi, supaya tunjangan pelaksana dihitung dari bukti foto dan jam server tanpa menyunting Sheet.

Baca: `docs/brief/P35-P38-aturan-bersama.md`, `docs/modul/hrd/PRD-M3.md` bagian 1, 2, 4. Rumus pembanding ada di PRD (jangan membuka berkas Sheet). Perilaku lama: `SN-Sistem/src/operations/Maintenance.js` dan `kpi/KPI Maintenance.js` (baca saja).

## Butir (satu commit per butir)
1. **Aturan di `packages/domain`** + tes: nominal tunjangan (tabel PRD, manual wajib catatan), status akhir, lewat SLA, skor bulan, pokok maintenance, tunjangan per laporan, lintas bulan.
2. **Database**: laporan kerusakan, foto, pengaturan maintenance (nilai awal sesuai PRD), RPC + RLS. Nomor `KR-MMDD-NN`.
3. **Lapor kerusakan** (layar `lapor`): lokasi (outlet, Kendaraan, Lainnya), nama aset, deskripsi, 1–3 foto, daftar "Laporan outlet ini". Tanpa antrean offline di versi ini.
4. **Maintenance** Owner/Manager (`mtValidasi`, `mtKartuTutup`, `mtKartuValidasi`, `mtDet1`, `mtDet2`, `mtTolak`, `mtKoreksi`): Sesuai/Belum sesuai di baris dan massal (hanya Perlu verifikasi, satu alasan untuk semua), validasi satu per satu, koreksi dengan alasan.
5. **Tugas maintenance** pelaksana = peran Logistik (`mtTugas`, `mtTunjangan`, `mtDet0`, `mtDet3`, `mtDet4`): tanpa tombol Mulai; **Simpan draf** pertama mencatat jam mulai; Selesai butuh foto + catatan.
6. **Pemberitahuan** lonceng: laporan baru → Owner/Manager; tugas baru dan Belum sesuai → Logistik.
7. **Foto dihapus otomatis 60 hari** setelah laporan dibuat (data laporan tetap).

## Wilayah berkas
`apps/web/app/outlet/lapor-kerusakan/**`, `head-office/{maintenance,tugas-maintenance}/**`, `packages/domain` (berkas baru maintenance), `supabase/migrations/` (rentang P36), `supabase/functions/` (bila perlu untuk hapus foto), tipe database, tes, hub bila ada pola baru.

## Selesai bila
- Alur lapor → validasi → draf → selesai → belum sesuai → selesai → sesuai lulus tes per peran; Crew hanya melihat laporan outletnya.
- Tunjangan Rp0 bila selesai lewat jatuh tempo; contoh tiap tingkat dan pelaksana dites.
- Layar sama dengan mockup di 360 dan 1280 px. `docs/modul/hrd/DEV-P36.md`, `QA-P36.md`.

## Mockup

Tangkapan dari mockup desain asli dengan data contoh atau disamarkan. Klik gambar untuk memperbesar.

### Lapor kerusakan — Team Outlet

[![Mockup Lapor kerusakan — Team Outlet](../modul/hrd/referensi-mockup/p36/lapor.png)](../modul/hrd/referensi-mockup/p36/lapor.png)

### Maintenance dan validasi — Head Office

[![Mockup Maintenance dan validasi — Head Office](../modul/hrd/referensi-mockup/p36/mtValidasi.png)](../modul/hrd/referensi-mockup/p36/mtValidasi.png)

[File sumber HTML](../modul/hrd/referensi-mockup/mockup-hrd-v3-m0-m3.html) — GitHub menampilkan kode sumbernya.
