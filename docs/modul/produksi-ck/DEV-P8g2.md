# DEV P8g2 · Rencana Produksi

- Jumlah kemasan disimpan per varian pada baris Rencana. Jumlah kosong dihitung nol. Log terkait memakai jumlah tersebut untuk packing pertama, dan petugas dapat mengubahnya sebelum menyimpan.
- Form dan cetak menghitung bahan packing dari komposisi Acuan Packing yang sama dengan Log. Cetakan mengambil Rencana yang sudah tersimpan. Kolom Dibuat oleh menampilkan peran penyimpan awal.
- Cetak mengikuti susunan layar 2b dan memakai logo cetak Log P8e2 sesuai brief. Angka contoh mengikuti resep dan stok prototipe.
- Cabang membawa perubahan P8e2 serta hasil merge `origin/main` agar form memakai `InputAngka` bersama dari P8e3.

## Revisi PRD 193–194

- Ringkasan Tahap Log pada detail dan cetak memecah isi packing dan jumlah masuk stok menjadi sub-baris per varian. Jumlah terbuang memakai sub-baris sendiri. Tabel Rencana dan cetak Rencana sudah memakai satu baris per varian dan per bahan.
- Foto QC disimpan bersama packing di memori sesi prototipe. Canvas membatasi sisi terpanjang hingga 1.600 px dengan keluaran JPEG kualitas 0,7. Detail menampilkan foto per packing dan cetakan menampilkan jumlahnya.
- Pagination daftar Log memakai komponen bersama P8e3 melalui TabelCK.
