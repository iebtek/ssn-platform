# P14u: maskot tanpa noda putih + label "Owner" menjadi "Management"

> **Revisi owner 5 Des 2026:** bagian 2 (label Management) **dibatalkan**, label tetap "Owner" karena bisa salah tafsir. Yang dipakai hanya bagian 1 (maskot) ditambah logo besar bersih.

> Dibuat PM 4 Des 2026 atas feedback owner (mockup HRD) + keputusan owner "2 A". Perbaikan kecil, hanya ke Staging.

## 1. Maskot
`apps/web/public/brand/maskot.png` (192×192) punya piksel putih tak tembus warna di ujung api (sekitar x 50–52, y 53–57) dan di rambut sisi kanan (sekitar x 144–150, y 140–148). Terlihat di panel merah halaman Masuk dan di menu samping.

- Ganti berkas itu dengan `docs/modul/produksi-ck/referensi-maskot/maskot-bersih.png` (sudah dibersihkan PM; ukuran dan transparansi sama, hanya dua noda itu yang diisi warna api/rambut).
- Pemakaian (`app/layout.tsx` ikon, `gaya/navigation.tsx`, halaman Masuk) tetap tampil dengan ukuran yang sama.

## 2. Label peran
Peran `owner` tetap sama di database dan kode (enum, RLS, RPC). Yang berubah **hanya teks yang tampil ke pengguna**: "Owner" → "Management".

- Label peran: `packages/domain/src/peran.ts` (dipakai undangan, layar Pengguna, kolom "Dibuat oleh", tanda tangan cetak).
- Teks aplikasi yang menyebut Owner, antara lain `masuk/page.tsx`, `privasi/page.tsx`, `head-office/pengguna/page.tsx`, `penjualan-ke-outlet/*`, `packages/domain/src/penjualan.ts`. Cari ulang dengan `rg "Owner" apps/web/app packages/domain/src`.
- Pesan galat dari database (4 pesan di `supabase/migrations`: Harga Jual, aksi pembelian, harga baris, harga beli): ganti lewat **migrasi baru** yang mendefinisikan ulang fungsi terkait dengan teks yang sama kecuali kata Owner → Management. Jangan mengubah logika.
- Teks internal kode, nama variabel, dan dokumen lama tidak perlu diubah.

## Uji
- Tes yang memeriksa teks "Owner" disesuaikan ke "Management"; asersi lain tetap.
- Tes penjaga statis: tidak ada kata "Owner" tampil di `apps/web/app` dan pesan `packages/domain/src` (selain nama kode `owner`).
- Typecheck/lint/build, `supabase test db` penuh, spes Masuk, Pengguna, Penjualan, PO/Faktur (pesan Purchasing) di Chromium 360/1280 + WebKit 360.
- Tangkapan halaman Masuk 1280, menu samping 360 (terang + gelap), layar Pengguna 1280 → `docs/modul/produksi-ck/qa-screenshot/p14u/`.

## Kriteria selesai
Semua uji lulus, `docs/modul/produksi-ck/DEV-P14u.md` (+ "Sisa untuk PM") dan `QA-P14u.md`. Commit, push `codex/p14u`, lapor singkat, berhenti.
