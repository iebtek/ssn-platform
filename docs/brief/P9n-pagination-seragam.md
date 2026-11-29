# P9n — Pagination menempel di dasar kartu di semua menu + tes keseragaman

> Dibuat PM 30 Nov 2026 (owner: "kenapa pagination masih salah mulu untuk menu baru", minta jadi evaluasi). Untuk **C#2**, cabang `codex/p9n` dari `origin/main` (`.worktrees/p4`, jalur 2). Gambar owner: `docs/modul/produksi-ck/referensi-owner-fase2-minor/8-pagination-pembeli-melayang.png`, `9-pagination-penjualan-melayang.png`. Acuan benar: Supplier (`qa-screenshot/p8e3/pagination-supplier-1280.png`).

## Akar masalah
`TabelCK` (`_bersama/tabel.tsx`) dan `DaftarInduk` (`_bersama/induk.tsx`) punya prop `ringkas` yang menghapus `flex-1` pada wadah tabel. Akibatnya tabel tidak mengisi tinggi kartu dan pagination melayang tepat di bawah baris terakhir. Prop ini dipakai **Pembeli** (`data-pembeli/page.tsx:91`), **Penjualan** (`penjualan-ke-outlet/page.tsx:399`), dan **Harga Produk** (`harga-produk/page.tsx:51`). Tes P8e3 hanya memeriksa pagination satu baris, bukan posisinya.

## Lingkup
1. **Hapus prop `ringkas`** dari `TabelCK` dan `DaftarInduk`, beserta pemakaiannya di tiga layar itu, supaya tidak ada lagi jalan keluar tata letak. Perubahan di `_bersama/tabel.tsx` dibuat sekecil mungkin, karena cabang P9j (C#3) juga mengubah berkas itu.
2. Cek juga `deskripsi={null}` di Pembeli: menu daftar lain punya subjudul (mis. Supplier "Daftar pemasok Central Kitchen"). Samakan dengan pola menu Data Utama lain.
3. **Tes baru `tests/keseragaman-daftar.spec.ts`**:
   - Membuka **setiap menu daftar di sidebar CK**, dengan daftar menu diambil otomatis dari tautan sidebar. Menu baru kelak otomatis ikut dites.
   - Di 1280 dan 360 (Chromium), cek:
     - (a) jarak dasar pagination ke dasar kartu halaman sama di semua menu (selisih ≤ 2 px), juga saat data sedikit atau kosong;
     - (b) pagination satu baris;
     - (c) bilah cari dan tabel mulai di posisi kiri yang sama.
   - Beranda dan halaman tanpa tabel dikecualikan lewat daftar eksplisit di tes.
4. Tangkapan bersebelahan Supplier vs Pembeli vs Penjualan vs Harga Produk (1280 + 360) di `qa-screenshot/p9n/`.

## Wilayah berkas
`apps/web/app/central-kitchen/_bersama/{tabel,induk}.tsx` (hanya prop `ringkas`), `data-pembeli/page.tsx`, `penjualan-ke-outlet/page.tsx`, `harga-produk/page.tsx`, `tests/keseragaman-daftar.spec.ts`, tes lama yang terdampak, `docs/modul/produksi-ck/DEV-P9n.md`, `QA-P9n.md`.

## Kriteria selesai
Tes keseragaman lolos untuk semua menu daftar. Typecheck, lint, build, dan Playwright terkait lolos di 360/1280. Commit, push, lapor singkat (daftar menu yang dites), berhenti.
