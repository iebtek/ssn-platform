# Brief P4 — Pembelian: Purchase Order dan Faktur Pembelian (gelombang 1)

> Dari PM, 27 Nov 2026. Untuk Codex **C#2**, chat baru. Baca `AGENTS.md` (terutama "Kerja paralel 3 agent" dan "Hemat jatah Codex") dulu.
> Cabang: `codex/p4` dari `main`. Worktree: `.worktrees/p4`. Jalur lokal: `SSN_JALUR=2`.
> Paralel dengan C#1 (P3 Data induk, jalur 1) dan C#3 (P5 Stok, jalur 3).

## Bahan wajib dibaca
- PRD `docs/modul/produksi-ck/PRD.md`: US-2.1, bagian 2.7 (aturan tampilan), bagian 6.3, bagian 7 "Fase 1" kelompok *Pembelian*, keputusan 80, 118, 119, 120, 121, 124, 134, dan keputusan tampilan Faktur yang disetujui owner di P0d/P0e (kartu per bagian, bilah Ringkasan menempel, tombol seragam 36 px, Subtotal rata kiri).
- Fondasi dan kontrak: `DEV-P3a.md` (komponen `DaftarDokumen`, `FormDokumen`, `Pemilih`, `JumlahSatuan`, `jalankanCK`), `DEV-P2b.md` (RPC `ck_simpan_po`, `ck_void_po`, `ck_simpan_faktur`, `ck_void_faktur`, view `ck_sisa_po`, galat).
- Acuan susunan: Majoo `referensi-majoo/02-pemesanan-stok-*.png` dan `03-faktur-pembelian-*.png`; prototipe gaya B yang sudah disetujui owner di `/gaya/b/faktur/`.

## Lingkup
1. **Purchase Order** (`/central-kitchen/purchase-order/`): daftar dengan filter tanggal, status, supplier; buat/ubah dengan Atur Barang, Simpan Draf (tanpa popup) dan Simpan final (selalu popup konfirmasi); nomor terbit saat pertama disimpan; status Menunggu → Diproses → Diterima; detail dengan Sisa per baris; Void dengan alasan; **cetak A4** sesuai keputusan 119 (logo, tanpa diskon/pajak/sisa tagihan, baris kosong tidak ditulis "-").
2. **Faktur Pembelian** (`/central-kitchen/faktur-pembelian/`): daftar; buat manual atau dari PO (semua barang PO tampil tanpa Atur Barang, Sudah diterima + Diterima ≤ Dipesan, Sisa tidak pernah negatif, Simpan nonaktif dengan petunjuk bila semua Diterima 0 atau ada yang melebihi); jumlah per satuan dengan konversi ke satuan dasar; nominal; peringatan Faktur bertanggal mundur; detail; Void dengan alasan (ditolak bila membuat stok minus, tampilkan rincian `STOK_MINUS`).
3. Status PO berubah hanya oleh Faktur final dan kembali saat Faktur di-Void. Faktur Draf tidak mengubah status.
4. Harga beli, harga modal, dan nilai PO/Faktur tidak tampil dan tidak ada di respons jaringan untuk peran tanpa hak lihat harga (keputusan 80).
5. Butuh komponen bersama yang belum ada atau perubahan `_bersama/`, `packages/db`, paket npm: **jangan ubah**, buat versi lokal di folder layarmu bila kecil, atau tanya PM (PM meneruskan ke C#1).

## Wilayah berkas
Boleh: `apps/web/app/central-kitchen/purchase-order/**`, `apps/web/app/central-kitchen/faktur-pembelian/**`, `tests/p4-*.spec.ts`, `docs/modul/produksi-ck/DEV-P4.md`, `QA-P4.md`, `qa-screenshot/p4/`.
Dilarang: folder layar C#1 dan C#3, `_bersama/`, `packages/**`, `package.json`, `pnpm-lock.yaml`, `supabase/**` (perlu fungsi database baru: berhenti dan tanya PM), `.github/**`.

## Kriteria selesai
- [ ] `pnpm install --frozen-lockfile && pnpm typecheck && pnpm lint && pnpm test && pnpm build` lolos. CI hijau di `codex/p4`.
- [ ] Playwright Chromium 360/1280 dan WebKit 360, terang dan gelap, axe lolos: PO draf → final → Faktur dari PO sebagian (Diproses) → Faktur sisa (Diterima) → Void Faktur (status kembali); Faktur manual dengan konversi "2 sak → 50.000 g"; batas Diterima melebihi sisa; Void yang membuat minus ditolak; Faktur bertanggal mundur memberi peringatan; cetak PO; harga tersembunyi di respons untuk peran tanpa hak.
- [ ] Nomor dokumen tetap unik saat dua penyimpanan bersamaan (cukup buktikan lewat dua permintaan paralel di tes).
- [ ] `QA-P4.md` memetakan tiap butir PRD bagian 7 kelompok *Pembelian* ke lolos/gagal + bukti; butir khusus Apps Script ditandai "tidak berlaku di platform baru".
- [ ] Tangkapan di `qa-screenshot/p4/`. Diff hanya di wilayah berkas. Laporan singkat dengan link pratinjau `https://codex-p4-stag.sngroup.workers.dev`, lalu tunggu owner mencoba.

## Di luar lingkup
Data induk (P3), Daftar Stok dan Opname (P5), pembayaran/tagihan supplier, pajak dan diskon.

## Tambahan 1 — Tautan langsung ke dokumen (PM, 27 Nov)
Kesepakatan untuk semua layar dokumen CK: alamat `?id=<id-dokumen>` membuka Detail Dokumen itu langsung (mis. `/central-kitchen/faktur-pembelian/?id=<id>` dan `/central-kitchen/purchase-order/?id=<id>`); id tidak dikenal atau bukan hak peran menampilkan pesan yang jelas dan tautan kembali ke daftar. Dipakai ikon mata di Detail Stok P5 (keputusan 130). Tambahkan tes Playwright untuk keduanya.
