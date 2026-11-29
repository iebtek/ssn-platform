# DEV P9u — Induk dan varian Inventori Stok

- Meniru Harga Produk di `apps/web/app/central-kitchen/harga-produk/page.tsx:67–81` untuk judul, jumlah varian, label pendek, dan perilaku HP. Gaya abu dan jarak mengikuti `_bersama/kelompok-tabel.tsx:13–18` dan indentasi panah mengikuti `_bersama/tabel.tsx:116–120`. Kelompok selalu terbuka. Baris abu tetap memakai kolom satuan, saldo, dan Aksi milik Inventori Stok sehingga stok induk bisa dibuka.
- Memakai pemotong baris yang sama dengan Harga Produk di `_bersama/paging-kelompok.ts:1–7`. Jika varian melewati batas halaman, baris induk diulang dengan teks “(lanjutan)”. Ini mengikuti pengecualian dalam brief dan PRD 189. Bahan baku dan produk biasa tetap masing-masing satu baris.
- Pencarian nama atau SKU induk mempertahankan semua varian, lalu filter jenis, kategori, dan status berlaku seperti biasa. Pencarian varian mempertahankan baris induk sebagai konteks. Jumlah varian pada judul menunjukkan jumlah keseluruhan kelompok.
- Kelompok Minyak Bawang dan saldonya berasal dari contoh lokal khusus Inventori Stok. Detail contoh memakai tampilan Detail Stok yang sama dan tidak meminta mutasi contoh ke RPC. Bahan dan produk fase 1 tetap menggunakan katalog dan saldo database.

## Sisa untuk PM

- Sambungkan relasi induk–varian, saldo per periode, dan mutasi masing-masing barang saat integrasi fase 2 sesuai `skema-fase2.md` bagian 7 butir 10. Saldo contoh saat ini tetap untuk semua periode.
