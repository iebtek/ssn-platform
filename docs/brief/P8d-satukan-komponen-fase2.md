# P8d — Satukan komponen kembar fase 2 + stabilkan tes Penjualan WebKit

> Dibuat PM 28 Nov 2026. Cabang `codex/p8d` dari `origin/main`. Agent: C#3 (pemilik `_bersama`).
> Latar: P8a, P8b, dan P7k sudah digabung. Brief P8r baris 35 dan 227 menjanjikan pembungkus dua kolom disatukan ke `_bersama` setelah digabung.

## Lingkup
1. **Pembungkus dua kolom (U30)**
   - Ada dua salinan: `acuan-produksi/_dua-kolom.tsx` (C#1) dan `rencana-produksi/dua-kolom.tsx` + `dua-kolom.module.css` (C#2).
   - Jadikan satu komponen di `_bersama/` dengan perilaku U30 persis:
     - dua kolom bila area isi ≥ ±1.000 px (container query);
     - kartu ringkasan kanan sticky;
     - di bawah ukuran itu satu kolom, ringkasan di atas, satu angka di bilah bawah.
   - Semua pemakai diarahkan ke komponen bersama, lalu salinan lama dihapus.
2. **Dialog Atur Kategori**
   - Ada `_bersama/atur-kategori.tsx` (P7k, tersambung database) dan `acuan-produksi/atur-kategori.tsx` (C#1, data contoh).
   - Acuan Produksi memakai komponen bersama. Mode data contoh tetap jalan selama Acuan masih prototipe, misalnya lewat properti sumber data, tanpa menyalin UI.
   - Tampilan mengikuti U33 dan mockup `referensi-owner-p8r-b/mockup-ringkasan-kategori.html`.
3. **Tes WebKit Penjualan**
   - `tests/p8c-prototipe.spec.ts:50` pernah gagal di webkit-360 runner Mac: axe color-contrast pada `#jumlah-*` dan `#harga-*`. Lolos saat diulang.
   - Pakai pola tunggu animasi tenang dan pengecualian penjaga fokus Base UI seperti di `tests/p8a-acuan.spec.ts` dan `tests/p8b-produksi.spec.ts`. Lebih baik lagi, satukan ke satu helper `tests/` yang dipakai ketiganya.
   - Jangan mematikan cek axe.

## Kriteria selesai
- Tampilan semua layar yang terdampak sama persis dengan sebelum disatukan: Acuan Produksi, Acuan Packing, Rencana, Log, Bahan Baku, Atur Kategori. Bukti tangkapan 360 dan 1280 sebelum/sesudah ada di QA.
- Tidak ada lagi berkas kembar.
- Typecheck, lint, unit, build lolos. Playwright penuh jalur `ci` di tiga proyek, dengan 0 gagal; p8c, p8a, dan p8b masing-masing 3 kali di webkit-360.
- QA di `docs/modul/produksi-ck/QA-P8d.md`.
