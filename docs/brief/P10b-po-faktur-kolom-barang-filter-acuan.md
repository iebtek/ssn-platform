# P10b: PO dan Faktur — kolom Barang, cari per barang; filter Acuan Produksi

> Dibuat PM 30 Nov 2026 dari temuan owner (3 A, 4 A). Untuk **C#2**, cabang `codex/p10b` dari `origin/main` setelah P9x digabung (`.worktrees/p4`, jalur 2).
> Acuan: **mockup yang disetujui owner** `docs/modul/produksi-ck/referensi-owner-fase2-minor/mockup-21-kolom-barang.html`, tab Purchase Order dan Acuan Produksi (filter). Lihat juga `docs/modul/produksi-ck/referensi-owner-fase2-minor/18-acuan-tanpa-filter.png`.

## Lingkup
1. **Kolom Barang + Total barang (Purchase Order dan Faktur Pembelian, keduanya memakai `purchase-order/daftar.tsx`).**
   - Urutan kolom: Nomor, Tanggal, Status, Supplier, **Barang**, **Total barang**, Total, Aksi.
   - Kedua kolom baru masuk pilihan tombol **Kolom** dan tampil secara bawaan.
   - Total barang = jumlah baris barang di dokumen, rata kanan.
2. **Pencarian per barang.**
   - Placeholder "Cari nomor, supplier, atau barang…".
   - Dokumen cocok bila nomor, supplier, nomor supplier, atau salah satu nama barangnya memuat teks yang diketik.
   - Pada baris yang cocok, nama barang yang cocok dipindah ke depan dan diberi `<mark>`.
3. **Sel Barang memakai komponen bersama** `_bersama/sel-barang.tsx`.
   - API: `SelBarang({ barang: string[]; cari: string })`, yang mengurus pemotongan "…" (±16rem), `title` berisi daftar lengkap, urutan cocok di depan, dan `<mark>` bertoken tema.
   - Pemilik berkas ini **C#1 (P10a)**. Bila P10a belum masuk main saat kamu mulai, buat berkas dengan API persis di atas. Saat rebase setelah P10a digabung, ambil versi main dan hapus versimu.
4. **Data barang.**
   - Tambahkan kolom `barang text[]` di akhir view `public.ck_purchase_order` dan `public.ck_faktur`: nama barang per dokumen, urut `urutan`.
   - Gunakan migrasi `supabase/migrations/20261129000600_ck_daftar_barang_pembelian.sql`. Nomor ini sengaja di bawah migrasi P9f/P9l yang masih ditahan.
   - Salin definisi view terbaru apa adanya, lalu tambah kolom di akhir. Pertahankan `security_barrier` dan izin.
   - Perbarui tipe `packages/db`. Sebelum migrasi terpasang, daftar tetap jalan dan kolom Barang menampilkan "—" (fallback 42703/PGRST204 seperti `bahan-baku/data.ts`).
5. **Filter Acuan Produksi** (`acuan-produksi/page.tsx`, masih prototipe).
   - Tambah tiga filter di bilah, meniru `ProductFilter` di menu lain: **Jenis** (Produk, Sub Produk), **Status** (Aktif, Nonaktif), dan **Draf** (Ada draf, Tanpa draf).
   - Filter kosong = semua tampil. Halaman kembali ke 1 saat filter berubah. Tata letak bilah meniru Log Produksi.

## Di luar lingkup
- Stok Opname, Stok Terbuang, Rencana (P10a).
- Inventori Stok (P10c).
- Acuan Packing.

## Tes
- `tests/p10b-kolom-barang-pembelian.spec.ts`, Chromium 360 dan 1280:
  - PO dan Faktur menampilkan Barang dan Total barang.
  - Cari nama barang menyaring dokumen dan memberi `mark`.
  - Kolom dapat disembunyikan lewat tombol Kolom.
  - Filter Acuan Jenis, Status, dan Draf menyaring baris contoh.
- Tes SQL view.
- Regresi `p4-*`, `p9t-*`, `p8a-acuan`, `p8h1-filter-cetak`, `p9x`, dan `keseragaman-daftar`.

## Wilayah berkas
- `apps/web/app/central-kitchen/purchase-order/**`, `faktur-pembelian/**`, `acuan-produksi/page.tsx`.
- `_bersama/sel-barang.tsx` hanya sesuai butir 3.
- Migrasi di atas, `packages/db` (tipe).
- Tes.
- `docs/modul/produksi-ck/DEV-P10b.md`, `QA-P10b.md`, dan `qa-screenshot/p10b/`.

## Kriteria selesai
- Tampilan sama dengan mockup tab Purchase Order dan Acuan Produksi.
- Migrasi lulus lokal. Typecheck, lint, unit, build, dan spec terkait lulus.
- DEV memuat bagian "Sisa untuk PM".
- Commit, push, lapor singkat, berhenti.
