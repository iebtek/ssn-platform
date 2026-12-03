# DEV P13b — Opname hari ini

`KartuRingkasHariIni` mengikuti kartu revisi 3 mockup Opname hari ini dan pola Card serta Button yang dipakai Stok Opname.

- `kunci` unik per kartu. `judul`, `ikon`, `keterangan` dan `segarkan` membentuk kepala.
- `nilai`, `total`, `satuan` membentuk angka utama dan persen. `segmen` berisi `{ label, jumlah, warna, sembunyikanJikaNol? }`. Warna ada di `success | warning | blue | destructive | muted`. `tambahanLegenda` menerima isi seperti jumlah di luar rencana.
- `aksi` menerima tombol atau tautan. `children` adalah isi lipat. `kosong` menampilkan pesan kosong. `diam` meniadakan kontrol lipat untuk monitor.

## Sisa untuk PM

Penggabungan pemakai kartu Log Produksi dikerjakan C#3 sesuai brief P13c.
