# P11k: Gladi impor hari-H di database lokal + runbook Owner

> Dibuat PM 30 Nov 2026. Untuk **C#3**, cabang `codex/p11k` dari `origin/main` (`.worktrees/p5`, jalur 3).
> Dasar: STATUS "Ringkasan langkah menuju LIVE" (impor data Prod), DEV-P11h (sisa hari-H), P11i (urutan kunci impor).

## Tujuan
Sebelum Prod dibuka, jalankan seluruh urutan impor hari-H sekali dari nol di database lokal, persis seperti yang akan dilakukan Owner di Prod, lalu tulis runbook klik demi klik.

## Lingkup
1. Database lokal bersih (`supabase db reset`, tanpa seed contoh). Urutan:
   1. Impor data induk dari workbook owner lewat jalur yang dipakai aplikasi (dialog Impor Bahan Baku / `ck_impor_awal`): bahan, produk, supplier. Catat jumlah dibuat/diperbarui/dilewati.
   2. Siapkan master hasil keputusan K2: produk "Bumbu Kuah Creamy Kerry" + 3 bahan (CK Cheese kerry Pure, CK Keju Bubuk Kerry Mix, Premix F), Sub Produk "Adonan Wonton tanpa daun Pre" — lewat RPC yang sama dengan form aplikasi.
   3. Impor Resep Draf (dialog Impor P11c / `ck_impor_resep_draf`). Catat jumlah Draf, perlu ditinjau, dilewati, dan alasan.
   4. Pastikan Draf Creamy Kerry tersimpan dan Draf Dimsum Goreng Keju bisa diarahkan ke sub-resep baru.
   5. Stok Opname awal (satu contoh barang) dan pengaturan `ck.aturan_stok_produksi.mulai`.
2. Ukur waktu tiap langkah. Ulangi impor data induk sekali lagi (impor ulang) dan pastikan tidak menggandakan data.
3. Tulis `docs/rilis/runbook-impor-prod.md`: langkah klik demi klik untuk Owner (menu, tombol, apa yang harus terlihat, apa yang dilakukan bila galat), urutan, perkiraan waktu, dan daftar periksa akhir. Sebut peran, bukan nama.
4. Bila menemukan bug impor: perbaiki bila kecil (database/domain), atau tulis di "Sisa untuk PM".

## Batas data
- Workbook owner **tidak disalin ke repo**. Laporan dan dokumen hanya memuat jumlah dan nama, tanpa takaran/harga.

## Wilayah berkas
- `docs/rilis/runbook-impor-prod.md`, `docs/modul/produksi-ck/DEV-P11k.md`, `scripts/ck/` bila perlu skrip gladi, perbaikan kecil di `supabase/` atau `packages/domain/src/impor/` bila ada bug. Tanpa perubahan layar `apps/`.

## Kriteria selesai
- Commit, push, lapor singkat (jumlah per langkah, waktu, bug), berhenti.
