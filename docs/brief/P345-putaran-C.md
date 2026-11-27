# P3–P5 · Putaran C — Tinjauan owner di Staging (28 Nov 2026)

> Dipecah ke 3 agent (owner 1 A, 28 Nov): **C#1** butir 1, 2, 5, 6, 8 di `codex/p3` (sudah berisi perbaikan "Memuat…" `d358420`); **C#2** butir 3, 7 di `codex/p4`; **C#3** butir 4 di `codex/p5`. PM menggabungkan ketiganya ke `main`, owner mengecek sekali di Staging (owner 2 A). Gambar: `docs/modul/produksi-ck/referensi-owner-tinjauan-28nov/`. Mockup disetujui owner (1 A, 2 A, 3 A): `referensi-owner-tinjauan-28nov/mockup-revisi-28nov.html`. Aturan U1–U20 tetap; aturan baru U21–U23 di bawah juga ditulis PM di `P345-tinjauan-owner-27nov-b.md` dan `AGENTS.md`.

## Cara mulai
`git fetch origin && git merge origin/main` di cabangmu. **C#1**: buang perubahan `apps/web/app/gaya/workspaces.ts` lokal dari langkah 15 (`git restore` berkas itu saja), karena menu dikerjakan C#2. Jangan mengubah berkas di wilayah agen lain; bila perlu, tulis di laporan.

## Pekerjaan
1. **U21 · Isi tabel tidak turun 2 baris** (`1-*.png`, `2-*.png`, mockup bagian U21). Berlaku di semua tabel (isi dan baca saja):
   - Kolom Bahan/Produk di tabel formulir maks. ±360 px di laptop; kolom Satuan cukup untuk satuan terpanjang (mis. "Dus (1.000pcs)").
   - Teks dan isian di sel `white-space: nowrap`; bila tetap kepanjangan, dipotong "…" dengan teks lengkap di `title`/tooltip. Tidak ada teks yang turun baris di dalam sel, termasuk kotak baca saja.
   - Diatur di komponen bersama (tabel/`Pilihan`/isian baca saja), bukan per layar. Tambah tes bersama: tidak ada sel tabel CK yang tingginya lebih dari satu baris isian (cek beberapa tabel dengan satuan panjang).
2. **Tinggi isian seragam** (`4-*.png`): `Pilihan` (Select) dan isian teks dalam satu baris tingginya sama (36 px), juga kotak baca saja. Perbaiki di komponen bersama.
3. **Menu "Data Utama"** (owner 1 A): grup menu baru tepat di bawah "Beranda Central Kitchen" berisi **Bahan Baku** dan **Supplier** (pindahkan Supplier dari Pembelian). Breadcrumb: Central Kitchen › Data Utama › Bahan Baku. Sembunyikan grup "Contoh gaya" dari menu (butir langkah 15).
4. **Satuan bahan model tabel** (`6-*.png`, mockup bagian 1): di formulir Bahan Baku, satuan jadi tabel seperti Barang Dipesan PO: kolom Nama Satuan, Konversi ke <satuan dasar>, SKU Satuan, Harga Beli (Rp), Harga Modal (Rp), ikon hapus merah; baris satuan dasar abu dengan label "· satuan dasar" dan ikon gembok (tidak bisa dihapus); tombol "+ Tambah Satuan" kanan atas kartu. HP: tabel geser dengan kolom Nama Satuan beku. Aturan simpan/validasi tidak berubah.
5. **U22 · Paging di halaman detail** (`7-*.png`): tabel di dalam halaman **detail/formulir** tanpa bilah paging bila barisnya ≤ 10; bila > 10, paging bawaan **10** baris (pilihan 10/25/50/100). Daftar di menu utama tetap seperti sekarang (25/50/75/100).
6. **U23 · Status berwarna dengan ikon** (`8-*.png`, mockup bagian 3): satu komponen status bersama dipakai di daftar, judul detail, Riwayat Status, dan tempat lain. Warna + ikon sesuai mockup (Draf abu pensil; Menunggu kuning jam; Diproses biru panah putar; Tersimpan/Diterima/Normal/Aktif hijau centang; Void merah dilarang; Minus merah minus; Menipis kuning segitiga; Nonaktif abu). Token tema, terang dan gelap. Riwayat Status menampilkan tanggal + jam.
7. **Breadcrumb** (`9-*.png`, owner 3 A): tautan breadcrumb bergaris bawah saat disorot/fokus. Klik nama **grup** (mis. "Stok ▾") membuka menu kecil berisi menu grup itu dengan menu aktif tersorot; pilih untuk pindah. Bisa dipakai keyboard dan di HP. "Central Kitchen" tetap ke Beranda.
8. **Cadangan untuk browser lama**: `packages/db/src/permintaan.ts` memakai `AbortSignal.any` dan `AbortSignal.timeout`; sediakan cadangan bila tidak tersedia (Safari/iOS lama) supaya permintaan tetap jalan.

## Wilayah
- **C#1** (butir 1, 2, 5, 6, 8): `apps/web/app/central-kitchen/_bersama/**`, layar daftar/detail CK hanya untuk memakai komponen bersama baru (kecuali bagian Satuan di formulir Bahan Baku milik C#3), `packages/db/src/permintaan.ts`, `tests/bersama-*.spec.ts`, `tests/p3-*.spec.ts` dan penyesuaian tes lain yang memeriksa status/paging, `docs/modul/produksi-ck/{DEV,QA}-P3.md`, `qa-screenshot/p3/`.
- **C#2** (butir 3, 7): `apps/web/app/_kerangka/**`, `apps/web/app/gaya/workspace-shell.tsx`, `apps/web/app/gaya/workspaces.ts`, `tests/area.spec.ts`, `tests/p3a-*.spec.ts`, spec baru `tests/kerangka-*.spec.ts`, `docs/modul/produksi-ck/{DEV,QA}-P4.md`, `qa-screenshot/p4/`.
- **C#3** (butir 4): `apps/web/app/central-kitchen/bahan-baku/**` (bagian Satuan bahan), `tests/p3-data-induk.spec.ts` bila perlu, spec baru `tests/satuan-bahan.spec.ts`, `docs/modul/produksi-ck/{DEV,QA}-P5.md`, `qa-screenshot/p5/`. Pakai komponen tabel yang ada sekarang (`_bersama/tabel-dasar.tsx`); jangan mengubah `_bersama/`.
- Tidak ada yang mengubah migrasi.

## Kriteria selesai
- Semua butir sesuai mockup di 360 dan 1280 px, terang dan gelap; U1–U23 terpenuhi.
- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` + Playwright: C#1 seluruh tes sekali (komponen bersama berubah); C#2 dan C#3 spec terdampak.
- Tangkapan layar hanya layar yang berubah (terang 360/1280, gelap 1280).
- Matikan Supabase jalurmu, push cabangmu, laporan singkat dengan link pratinjau, berhenti.
