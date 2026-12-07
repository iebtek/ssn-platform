# BUG-7: Tabel "Barang di nota" terpotong di HP

> Temuan tinjauan PM 7 Des (gambar banding P14c-6, 360 px). Modul Finance. Kecil, ditampung sampai "selesai tes".

- **Cara melihat:** Cek harga di HP, Faktur yang punya barang di nota di luar Faktur.
- **Sekarang:** hanya kolom Barang, Jml, Harga yang terlihat; Bahan Baku dan tombol Tambahkan di luar layar.
- **Diminta:** di HP, pilihan Bahan Baku dan Tambahkan terlihat tanpa geser ke samping (mockup dulu).
- **Acuan kode:** `apps/web/app/central-kitchen/faktur-pembelian/barang-luar-po.tsx`.
- **Gambar:** `docs/modul/finance/referensi-kumpulan-bug/bug-7-barang-di-nota-hp.png`
