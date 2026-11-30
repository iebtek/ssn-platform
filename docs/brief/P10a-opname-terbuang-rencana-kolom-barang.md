# P10a: Stok Opname, Stok Terbuang, Rencana Produksi — ikon mata untuk Void dan kolom Barang

> Dibuat PM 30 Nov 2026 dari temuan owner (1 A, 2 A, 3 A). Untuk **C#1**, cabang `codex/p10a` dari `origin/main` setelah P9x digabung (`.worktrees/p3`, jalur 1).
> Acuan: `docs/modul/produksi-ck/referensi-owner-fase2-minor/16-void-nomor-bergaris.png` (masalah) dan **mockup yang disetujui owner** `docs/modul/produksi-ck/referensi-owner-fase2-minor/mockup-21-kolom-barang.html`, tab Stok Opname dan Rencana Produksi. Buka mockup di browser.

## Latar
- Di Stok Opname dan Stok Terbuang (`stok-opname/layar.tsx` sekitar baris 467), nomor baris Void ditampilkan sebagai tautan bergaris bawah, dan kolom Aksi kosong. Menu lain (PO, Faktur, Penjualan, Log) sudah memakai ikon mata `Eye` lewat `AksiBaris`.
- Di daftar Rencana Produksi (`rencana-produksi/page.tsx` sekitar baris 84), tanggal juga berupa tombol `variant="link"`, padahal ikon mata di kolom Aksi sudah ada.
- Owner ingin tiap daftar menampilkan daftar barang dan jumlahnya, dan pencarian bisa menemukan dokumen dari nama barang di dalamnya, seperti Log Produksi.

## Lingkup
1. **Ikon mata untuk baris Void (Stok Opname + Stok Terbuang).**
   - Nomor selalu teks biasa, tanpa tautan.
   - Baris Void mendapat satu tindakan "Lihat detail" berikon `Eye`, meniru pola `AksiBaris` di menu lain.
   - Baris non-Void tetap memakai menu titik tiga yang sekarang.
2. **Rencana Produksi.** Tanggal produksi jadi teks biasa. Detail tetap dibuka lewat ikon mata yang sudah ada.
3. **Kolom Barang + Total barang (Stok Opname + Stok Terbuang).**
   - Urutan kolom: Nomor, Tanggal, **Barang**, **Total barang**, Status, Aksi.
   - Kedua kolom baru masuk pilihan tombol **Kolom** dan tampil secara bawaan.
   - "Barang" berisi nama barang dipisah koma, satu baris, dipotong "…" bila panjang (lebar maksimum ±16rem). Daftar lengkapnya ada di `title`.
   - "Total barang" = jumlah baris barang di dokumen, rata kanan (`kolomAngka`).
4. **Kolom Produk + Total produk (Rencana Produksi).** Kolom "Produk" yang sekarang berisi angka diganti daftar nama produk, dengan perilaku sel sama seperti nomor 3. Angkanya pindah ke kolom baru "Total produk", rata kanan.
5. **Pencarian per barang.**
   - Stok Opname dan Stok Terbuang: placeholder "Cari nomor atau barang…". Dokumen cocok bila nomor atau salah satu nama barangnya memuat teks yang diketik (tanpa beda huruf besar/kecil).
   - Pada baris yang cocok, nama barang yang cocok dipindah ke depan dan diberi `<mark>` memakai token tema, seperti di mockup.
   - Rencana: pencarian produk sudah ada. Tambahkan perilaku pindah ke depan dan `<mark>`.
6. **Komponen bersama** `apps/web/app/central-kitchen/_bersama/sel-barang.tsx`.
   - API: `SelBarang({ barang: string[]; cari: string })`. Komponen ini mengurus pemotongan "…", `title`, urutan cocok di depan, dan `<mark>`.
   - C#2 (P10b) memakai komponen yang sama untuk PO dan Faktur. Kamu pemilik berkas ini. Jangan ubah API-nya setelah push pertama.
7. **Data barang di daftar.**
   - View daftar `public.ck_stok_opname` dan `public.ck_stok_terbuang` belum memuat barang. Tambahkan satu kolom di akhir view, `barang text[]`: nama barang aktif per dokumen, urut sesuai `urutan` baris.
   - Gunakan migrasi `supabase/migrations/20261129000500_ck_daftar_barang_opname.sql`. Nomor ini sengaja di bawah migrasi P9f/P9l yang masih ditahan.
   - Salin definisi view terbaru apa adanya, lalu tambah kolom di akhir. Pertahankan `security_barrier` dan izin yang ada.
   - Perbarui tipe di `packages/db`. Daftar harus tetap jalan sebelum migrasi terpasang (kolom tidak ada → kolom Barang tampil "—"), meniru fallback 42703/PGRST204 di `bahan-baku/data.ts`.
8. **Aturan tetap dan tes penjaga.**
   - Tambahkan satu baris di `AGENTS.md` bagian Aturan kode: "**Daftar tanpa tautan bergaris (owner 30 Nov)**: nomor atau tanggal di tabel daftar selalu teks biasa; lihat detail lewat ikon mata `Eye` di kolom Aksi, termasuk baris Void."
   - Tambahkan pemeriksaan di `tests/keseragaman-daftar.spec.ts` untuk semua menu daftar CK yang punya data contoh: sel pertama tidak berisi `a`/`button` bertautan, dan baris Void punya tombol "Lihat detail"/"Lihat".

## Di luar lingkup
- PO, Faktur, dan Acuan Produksi (P10b).
- Inventori Stok (P10c).
- Isi detail dokumen.

## Tes
- `tests/p10a-kolom-barang.spec.ts`, Chromium 360 dan 1280:
  - Kolom Barang dan Total barang tampil.
  - Mengetik nama barang menyaring dokumen dan memberi `mark`.
  - Baris Void punya ikon mata, dan nomornya bukan tautan.
  - Rencana: kolom Produk berisi nama, dan Total produk berisi angka.
- Tes SQL view di `supabase/tests/`.
- Regresi `p5-stok`, `alur-stok`, `p9t-*`, P8b, `p9y`, `p9x`, dan `keseragaman-daftar`.

## Wilayah berkas
- `apps/web/app/central-kitchen/stok-opname/**`, `stok-terbuang/**`, `rencana-produksi/page.tsx`, `rencana-produksi/tampilan.tsx`, `_bersama/sel-barang.tsx` (baru).
- Migrasi di atas, `packages/db` (tipe), `AGENTS.md` (satu baris).
- Tes.
- `docs/modul/produksi-ck/DEV-P10a.md`, `QA-P10a.md`, dan `qa-screenshot/p10a/`.

## Kriteria selesai
- Tampilan sama dengan mockup tab Stok Opname dan Rencana.
- Migrasi lulus di Supabase lokal. Typecheck, lint, unit, build, dan spec terkait lulus.
- Tangkapan layar 360/1280 menampilkan kolom baru, serta hasil cari "kencur" atau nama barang contoh lain.
- DEV memuat bagian "Sisa untuk PM".
- Commit, push, lapor singkat, berhenti.
