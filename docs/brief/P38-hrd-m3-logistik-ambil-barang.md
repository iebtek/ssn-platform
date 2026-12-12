# P38 · M3 Logistik dan Ambil barang (C#3, cabang `codex/p38`)

**Tujuan:** catatan pengiriman dan pengambilan barang punya foto, lokasi, dan jam server, dan pengambilan barang diminta langsung dari Faktur (menggantikan Request jemput barang).

Baca: `docs/brief/P35-P38-aturan-bersama.md`, `docs/modul/hrd/PRD-M3.md` bagian 1, 3, 4. Perilaku lama: `SN-Sistem/src/operations/Logistik.js` dan `Inventory.js` (baca saja).

## Butir (satu commit per butir, urut)
1. **Aturan di `packages/domain`** + tes: batas jam per urutan, Tepat/Telat, Perlu dicek, Di luar jadwal, pengecualian rute, status akhir pengambilan (3 hari otomatis diterima, tidak terambil bila lewat tanggal).
2. **Atur rute** (`aturRute`): hari rute dan pengecualian (Tidak jalan, Diganti, Tambah rute). Nilai awal sesuai PRD. Titik GPS dan radius CK + outlet disimpan di tabel pengaturan (nilai awal fiktif; dipakai juga M4 nanti).
3. **CheckPoint** (`cp`, `cpLuar`): foto kamera, GPS, jam server, penyebab telat, alasan lokasi bila di luar radius/GPS bermasalah, **di luar jadwal tetap bisa dicatat** (Keterangan tidak wajib), antrean offline di HP maksimal 3 hari tanpa catatan ganda.
4. **Pengambilan barang di Faktur pembelian** (`fakturAmbil`, `fakturAlamat`, `fakturKonf`): ikuti halaman Faktur yang ada; jangan mengubah hitungan, nota, atau pembayaran Faktur.
5. **Ambil barang** Logistik (`ambil`, `ambilTidak`, `ambilKoreksi`).
6. **Laporan CheckPoint** (`cpLaporan`, `cpKartuTelat`, `cpTolak`, `cpDetail`): perlu centang massal dari P35 (gabungkan `origin/main` dulu).
7. **Hapus Request jemput barang**: menu dan grup Inventory di Head Office, beserta tesnya.
8. **Foto dihapus otomatis 60 hari**; pemberitahuan "Tidak bisa diambil" → Purchasing lewat lonceng.

## Wilayah berkas
`apps/web/app/head-office/{checkpoint,ambil-barang,laporan-checkpoint,atur-rute}/**`, `central-kitchen/faktur-pembelian/**` (hanya bagian pengambilan dan konfirmasi), `gaya/workspaces.ts` (hanya butir 7), `packages/domain` (berkas baru logistik), `supabase/migrations/` (rentang P38), `supabase/functions/` (bila perlu), tipe database, tes, hub bila ada pola baru.

## Selesai bila
- Alur berangkat → tiba → perlu dicek → setujui/tolak lulus tes per peran; offline tidak menggandakan catatan.
- Faktur → Ambil barang → Tidak bisa diambil → konfirmasi lulus; tes Faktur yang ada tetap lulus.
- `docs/modul/hrd/DEV-P38.md`, `QA-P38.md`.

## Mockup

Tangkapan dari mockup desain asli dengan data contoh atau disamarkan. Klik gambar untuk memperbesar.

### Laporan CheckPoint — Head Office

[![Mockup Laporan CheckPoint — Head Office](../modul/hrd/referensi-mockup/p38/cpLaporan.png)](../modul/hrd/referensi-mockup/p38/cpLaporan.png)

### Faktur pembelian dan pengambilan barang

[![Mockup Faktur pembelian dan pengambilan barang](../modul/hrd/referensi-mockup/p38/fakturAmbil.png)](../modul/hrd/referensi-mockup/p38/fakturAmbil.png)

[File sumber HTML](../modul/hrd/referensi-mockup/mockup-hrd-v3-m0-m3.html) — GitHub menampilkan kode sumbernya.
