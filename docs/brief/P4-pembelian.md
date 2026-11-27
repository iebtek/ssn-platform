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

## Tambahan 2 — Samakan UI 100% dengan prototipe (owner, 27 Nov)
Owner mencoba pratinjau: fungsi sudah jalan, tetapi tampilan **tidak sama** dengan prototipe gaya B yang sudah disetujui (`/gaya/b/stok/` dan `/gaya/b/faktur/`). Kode acuan: `apps/web/app/gaya/stock-table.tsx`, `table-filter.tsx`, `invoice.tsx`, `b/stok/page.tsx`, `b/faktur/page.tsx`, dan `b/_ui/*`. Aturan brief P3a "jangan pakai salinan `gaya/b/_ui`" **dicabut** (kesalahan PM): komponen di sana berbeda gaya dengan `packages/ui` (mis. isian 32 px sudut besar vs 36 px).
1. Acuan visual wajib = prototipe itu, sama 100%. Pakai komponen **persis seperti yang dipakai prototipe**, termasuk campurannya: tabel, isian, select, field, card, dialog, filter faceted dari `gaya/b/_ui`; tombol utama, dropdown, dan alert dialog dari `@ssn/ui` seperti di prototipe. Samakan ukuran, jarak, warna, sudut, judul halaman (`text-2xl font-bold tracking-tight` + subjudul abu), toolbar (cari, filter, Kolom), pager, menu Aksi titik tiga, badge status, kartu per bagian, dan bilah Ringkasan menempel.
2. Halaman daftar mengikuti pola Daftar Stok prototipe; halaman form dan detail mengikuti pola Faktur prototipe (owner 3 A). Label dan istilah tetap mengikuti PRD.
3. Boleh mengimpor langsung dari `apps/web/app/gaya/b/_ui/*` dan meniru pola berkas prototipe. **Jangan mengubah berkas di `apps/web/app/gaya/**`** (prototipe tetap acuan).
4. Perilaku, kontrak data, dan tes fungsi yang sudah lolos tidak berubah. Cetak A4 tetap.
5. Form Faktur Pembelian harus identik dengan `invoice.tsx` (prototipe Faktur yang disetujui), begitu pula form PO. `_bersama/` tetap dilarang: bila komponen bersama yang kamu pakai belum sama dengan prototipe, pakai komponen prototipe langsung atau buat versi lokal di foldermu (C#1 sedang menyamakan `_bersama/` di cabangnya; PM merapikan duplikat setelah semua digabung).
6. Mulai dengan `git fetch origin && git merge origin/main`. Cabang **belum** digabung ke main sampai owner menyetujui tampilan (owner 1 B).

Kriteria selesai tambahan:
- [ ] Tes `tests/p4-ui.spec.ts`: dalam satu tes buka prototipe dan layar CK, lalu bandingkan nilai CSS terhitung elemen kunci (tinggi dan sudut isian, tombol, kepala dan baris tabel, warna badge per status, judul, jarak toolbar, kartu) di Chromium 360/1280 dan WebKit 360, terang dan gelap. Nilainya harus sama.
- [ ] Tangkapan berdampingan prototipe vs layar baru untuk tiap layar di `qa-screenshot/p4/banding-*.png` (360 dan 1280, terang dan gelap). Catat di `QA-P4.md`.
- [ ] CI hijau, laporan singkat dengan link pratinjau, lalu tunggu owner mencoba.

## Tambahan 3 — Tinjauan owner di pratinjau (27 Nov)
Lihat `docs/brief/P345-tinjauan-owner-27nov.md` (aturan bersama U1–U9 dan butir per agent).

## Tambahan 4 — Tinjauan owner kedua (27 Nov)
Lihat `docs/brief/P345-tinjauan-owner-27nov-b.md` (aturan U10–U18, butir per agent, cabang mulai dari main terbaru).

## Tambahan 5 — Tinjauan owner ketiga (27 Nov)
Lihat `docs/brief/P345-tinjauan-owner-27nov-c.md`.
