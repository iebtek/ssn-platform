# BUG-7: Tabel "Barang di nota" terpotong di HP

> Temuan tinjauan PM 7 Des (gambar banding P14c-6, 360 px). Modul Finance. Kecil, ditampung sampai "selesai tes".

- **Cara melihat:** Cek harga di HP, Faktur yang punya barang di nota di luar Faktur.
- **Sekarang:** hanya kolom Barang, Jml, Harga yang terlihat; Bahan Baku dan tombol Tambahkan di luar layar.
- **Diminta (mockup A di-ACC Owner 7 Des):** di HP, tiap barang jadi kartu: nama + harga nota, "Di nota <jumlah>", pilihan Bahan Baku selebar kartu, tautan Tambah Bahan Baku, tombol Tambahkan selebar kartu. Barang yang sudah ada di PO lain: lencana biru "Ada di <PO>" + "Dibayar lewat PO itu", tanpa pilihan dan tombol. Laptop tetap tabel.
- **Acuan visual wajib:** `docs/modul/finance/referensi-mockup/mockup-bug7-barang-di-nota-hp.html` (kolom A). Kartu meniru daftar perbandingan HP di layar yang sama; tangkapan banding HP terang dan gelap.
- **Acuan kode:** `apps/web/app/central-kitchen/faktur-pembelian/barang-luar-po.tsx`.
- **Gambar:** `docs/modul/finance/referensi-kumpulan-bug/bug-7-barang-di-nota-hp.png`
