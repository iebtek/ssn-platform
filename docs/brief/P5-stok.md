# Brief P5 — Stok: Daftar Stok, Detail Stok, Stok Opname, Stok Terbuang (gelombang 1)

> Dari PM, 27 Nov 2026. Untuk Codex **C#3**, chat baru. Baca `AGENTS.md` (terutama "Kerja paralel 3 agent" dan "Hemat jatah Codex") dulu.
> Cabang: `codex/p5` dari `main`. Worktree: `.worktrees/p5`. Jalur lokal: `SSN_JALUR=3`.
> Paralel dengan C#1 (P3 Data induk, jalur 1) dan C#2 (P4 Pembelian, jalur 2).

## Bahan wajib dibaca
- PRD `docs/modul/produksi-ck/PRD.md`: US-2.3, US-2.4, US-2.5 (tanpa email), bagian 2.7, bagian 6.3 dan 6.4 (Telat Input), bagian 7 "Fase 1" kelompok *Stok*, keputusan 80, 93, 129, 130, 133, 134, 144, 145, 146, 148, 153 (email ditunda).
- Fondasi dan kontrak: `DEV-P3a.md`, `DEV-P2b.md` (view `ck_daftar_stok`, `ck_rekap_stok(mulai,akhir)`, `ck_kartu_stok`, RPC `ck_simpan_opname`, `ck_void_opname`, `ck_simpan_terbuang`, `ck_void_terbuang`, galat).
- Acuan susunan: Majoo `referensi-majoo/04-daftar-stok-*.png`, `05-stok-opname-*.png`, `06-stok-terbuang-*.png`; prototipe gaya B yang sudah disetujui owner di `/gaya/b/stok/`.

## Lingkup
1. **Daftar Stok** (`/central-kitchen/daftar-stok/`): bahan dan produk, pilih periode, kolom Nama Barang, Jenis, Kategori, Satuan, Min, Awal, Masuk, Keluar, Selisih Opname, Akhir, Status, Aksi dengan `Akhir = Awal + Masuk − Keluar + Selisih Opname`; panel **Kolom** untuk rincian (tersembunyi bawaan) dengan judul dua tingkat; status Normal/Menipis/Minus dan filter Menipis (pengganti email, keputusan 153); kolom kiri beku dan gulir yang disengaja di HP.
2. **Detail Stok**: Stok Sekarang, Harga Modal Rata-rata per semua satuan dalam satu baris (hanya peran berhak), Pergerakan Stok dengan Stok Setelah, ikon mata membuka Detail Dokumen rujukan (keputusan 130). Boleh berupa halaman atau panel di dalam folder Daftar Stok.
3. **Stok Opname** (`/central-kitchen/stok-opname/`): daftar dan form dengan Atur Barang (termasuk pilihan semua bahan untuk **opname awal**), isian per satuan (`1 sak + 2 kg + 3 g` → 27.003 g, dibuka lagi menampilkan isian sama), baris kosong = belum dihitung, nol sah; Detail Dokumen menampilkan Selisih saat hitung, Telat Input, dan Total; opname pertama barang tercatat sebagai **Awal** (keputusan 148); Void dengan alasan, ditolak bila membuat minus.
4. **Stok Terbuang** (`/central-kitchen/stok-terbuang/`): daftar dan form (barang, jumlah per satuan, alasan wajib); Simpan final ditolak dengan galat per baris bila saldo pada tanggal itu atau sesudahnya jadi minus; Simpan Draf tetap boleh; Void.
5. Harga tidak tampil dan tidak ada di respons jaringan untuk peran tanpa hak lihat harga (keputusan 80).
6. Butuh komponen bersama yang belum ada atau perubahan `_bersama/`, `packages/db`, paket npm: **jangan ubah**, buat versi lokal di folder layarmu bila kecil, atau tanya PM (PM meneruskan ke C#1).

## Wilayah berkas
Boleh: `apps/web/app/central-kitchen/daftar-stok/**`, `apps/web/app/central-kitchen/stok-opname/**`, `apps/web/app/central-kitchen/stok-terbuang/**`, `tests/p5-*.spec.ts`, `docs/modul/produksi-ck/DEV-P5.md`, `QA-P5.md`, `qa-screenshot/p5/`.
Dilarang: folder layar C#1 dan C#2, `_bersama/`, `packages/**`, `package.json`, `pnpm-lock.yaml`, `supabase/**` (perlu fungsi database baru: berhenti dan tanya PM), `.github/**`.

## Kriteria selesai
- [ ] `pnpm install --frozen-lockfile && pnpm typecheck && pnpm lint && pnpm test && pnpm build` lolos. CI hijau di `codex/p5`.
- [ ] Playwright Chromium 360/1280 dan WebKit 360, terang dan gelap, axe lolos, memakai data contoh jalur 3: rumus Daftar Stok per periode; panel Kolom; opname awal tercatat Awal; skenario PRD "opname −10 g lalu Faktur +20 g bertanggal sebelum opname" (Selisih Opname −30 = Selisih Hitung −10 + Telat Input −20); dua opname +5 dan −3 → Selisih Hitung +2; opname per satuan 27.003 g; Stok Terbuang minus ditolak per baris; Void Stok Terbuang mengurangi Terbuang; harga tersembunyi di respons.
- [ ] `QA-P5.md` memetakan tiap butir PRD bagian 7 kelompok *Stok* ke lolos/gagal + bukti; butir email ditandai "ditunda, keputusan 153"; butir khusus Apps Script ditandai "tidak berlaku di platform baru".
- [ ] Tangkapan di `qa-screenshot/p5/`. Diff hanya di wilayah berkas. Laporan singkat dengan link pratinjau `https://codex-p5-stag.sngroup.workers.dev`, lalu tunggu owner mencoba.

## Di luar lingkup
Data induk (P3), Pembelian (P4), email stok menipis (keputusan 153), produksi dan penjualan (fase 2).

## Tambahan 1 — Tautan langsung ke dokumen (PM, 27 Nov)
Kesepakatan untuk semua layar dokumen CK: alamat `?id=<id-dokumen>` membuka Detail Dokumen itu langsung. Ikon mata di Detail Stok memakai `/central-kitchen/faktur-pembelian/?id=<id>` (dibangun C#2 di P4) dan alamat yang sama untuk Stok Opname dan Stok Terbuang (dibangun C#3). Jangan membuat tampilan Faktur kedua di P5. Selama P4 belum digabung, tes P5 cukup memeriksa bahwa tautannya benar.

## Tambahan 2 — Samakan UI 100% dengan prototipe (owner, 27 Nov)
Owner mencoba pratinjau: fungsi sudah jalan, tetapi tampilan **tidak sama** dengan prototipe gaya B yang sudah disetujui (`/gaya/b/stok/` dan `/gaya/b/faktur/`). Kode acuan: `apps/web/app/gaya/stock-table.tsx`, `table-filter.tsx`, `invoice.tsx`, `b/stok/page.tsx`, `b/faktur/page.tsx`, dan `b/_ui/*`. Aturan brief P3a "jangan pakai salinan `gaya/b/_ui`" **dicabut** (kesalahan PM): komponen di sana berbeda gaya dengan `packages/ui` (mis. isian 32 px sudut besar vs 36 px).
1. Acuan visual wajib = prototipe itu, sama 100%. Pakai komponen **persis seperti yang dipakai prototipe**, termasuk campurannya: tabel, isian, select, field, card, dialog, filter faceted dari `gaya/b/_ui`; tombol utama, dropdown, dan alert dialog dari `@ssn/ui` seperti di prototipe. Samakan ukuran, jarak, warna, sudut, judul halaman (`text-2xl font-bold tracking-tight` + subjudul abu), toolbar (cari, filter, Kolom), pager, menu Aksi titik tiga, badge status, kartu per bagian, dan bilah Ringkasan menempel.
2. Halaman daftar mengikuti pola Daftar Stok prototipe; halaman form dan detail mengikuti pola Faktur prototipe (owner 3 A). Label dan istilah tetap mengikuti PRD.
3. Boleh mengimpor langsung dari `apps/web/app/gaya/b/_ui/*` dan meniru pola berkas prototipe. **Jangan mengubah berkas di `apps/web/app/gaya/**`** (prototipe tetap acuan).
4. Perilaku, kontrak data, dan tes fungsi yang sudah lolos tidak berubah. Cetak A4 tetap.
5. Daftar Stok harus identik dengan `stock-table.tsx` (toolbar, panel Kolom, judul dua tingkat, pager, Aksi, badge). Label status tetap Normal/Menipis/Minus sesuai PRD dan keputusan 153, gayanya mengikuti badge prototipe. `_bersama/` tetap dilarang: pakai komponen prototipe langsung atau versi lokal di foldermu.
6. Mulai dengan `git fetch origin && git merge origin/main`. Cabang **belum** digabung ke main sampai owner menyetujui tampilan (owner 1 B).

Kriteria selesai tambahan:
- [ ] Tes `tests/p5-ui.spec.ts`: dalam satu tes buka prototipe dan layar CK, lalu bandingkan nilai CSS terhitung elemen kunci (tinggi dan sudut isian, tombol, kepala dan baris tabel, warna badge per status, judul, jarak toolbar, kartu) di Chromium 360/1280 dan WebKit 360, terang dan gelap. Nilainya harus sama.
- [ ] Tangkapan berdampingan prototipe vs layar baru untuk tiap layar di `qa-screenshot/p5/banding-*.png` (360 dan 1280, terang dan gelap). Catat di `QA-P5.md`.
- [ ] CI hijau, laporan singkat dengan link pratinjau, lalu tunggu owner mencoba.

Keputusan owner sesudah tinjauan PM (27 Nov): badge status **Minus berwarna merah** (gaya badge merah/destructive prototipe), supaya beda dari Menipis yang kuning. Normal hijau dan Menipis kuning tetap seperti prototipe.

## Tambahan 3 — Tinjauan owner di pratinjau (27 Nov)
Lihat `docs/brief/P345-tinjauan-owner-27nov.md` (aturan bersama U1–U9 dan butir per agent).

## Tambahan 4 — Tinjauan owner kedua (27 Nov)
Lihat `docs/brief/P345-tinjauan-owner-27nov-b.md` (aturan U10–U18, butir per agent, cabang mulai dari main terbaru).

## Tambahan 5 — Tinjauan owner ketiga (27 Nov)
Lihat `docs/brief/P345-tinjauan-owner-27nov-c.md`.
