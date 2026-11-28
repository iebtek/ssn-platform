# DEV P8b · Revisi P8r Rencana dan Log Produksi

- Rencana dibuka dari daftar dokumen, satu baris per tanggal. Tanggal menjadi identitas tetap setelah disimpan. Form Buat Rencana menyarankan tanggal kosong terdekat dan menolak tanggal yang sudah punya dokumen, termasuk Void. PIC tetap teks bebas dengan penghitung 40 karakter. Baris dengan Log aktif menjadi baca saja. Void Rencana membatalkan baris yang belum dimasak.
- Satu Log memegang hasil masak, daftar packing bertanggal, status QC per baris, dan hasil penyelesaian. Packing yang gagal QC tetap termasuk jumlah dipacking dan pemakaian curah, tetapi hanya yang lolos masuk stok kemasan. Prototipe menampilkan kejadian Stok Terbuang dan tanggalnya.
- Inventory melihat modal aktual sesuai keputusan 169. Rencana dan Log menyimpan keadaan di memori, memakai sesi login dari platform, dan memakai fixture bersama untuk kedua layar.
- Pembungkus U30 memakai lebar area isi 1.000 px. Ringkasan menempel di kanan pada area lebar. Pada area sempit, ringkasan di atas dan satu angka ada di bilah bawah. Pembungkus berada dalam folder Rencana Produksi untuk digabung PM nanti.
- Mengikuti mockup layar 5, produk Hari Ini muncul di tabel Log yang sama dengan baris historis. PRD 168 menyebut kartu Hari Ini. Layar 7–11 menampilkan curah dan QC dari penyimpanan yang sama. Produk tanpa kemasan jual mengikuti alur Sub Produk.
- Menu Produksi gabungan dan identitas U29 tersedia melalui perubahan C#3 yang sudah masuk ke main.
- Tinjauan Owner putaran B: daftar menghitung kemajuan dari produk aktif. Setelah Void sebagian, produk yang dibatalkan keluar dari hitungan. Jika semua produk divoid, dokumen tetap tampil dengan status Void dan jumlah awal. Batal meninggalkan form dan mengabaikan perubahan yang belum disimpan.
- Detail Log mengikuti bilah bawah PO pada konten pendek dan panjang. Log Dimasak dengan Acuan Packing membuka Packing ke-1 langsung. Tabel memakai latar Fase 1 termasuk pada sel beku dan saat baris disorot.
- Tinjauan Owner putaran C: hasil masak tanpa kemasan jual bisa dikoreksi sebelum Selesaikan Log. Koreksi mengganti hasil masak pada Log yang sama dan saldo contoh memakai selisih dari hasil sebelumnya. Pemilih produk Log di luar rencana ada di kartu Kebutuhan Bahan, bersama tabel timbang. Kencur ditandai menyusut.
- Tinjauan Owner putaran A: form, bagian baca saja, dan ringkasan memakai Card beserta `kartuIsian` Fase 1. Pesan berada sesudah kepala dokumen seperti PO dan Opname. Pemilih Produk dan Kemasan memakai pola tabel Atur Barang PO, dengan pencarian nama, pilih semua hasil, jumlah terpilih, Batal, dan Terapkan. Kolom pemilih mengikuti data yang tersedia, yaitu satuan produk atau isi per kemasan.

## Keputusan untuk integrasi

1. Void Rencana hanya membatalkan baris yang belum dimasak. Jika semua baris sudah dimasak, tombol Void nonaktif dan tampilkan petunjuk “Semua produk sudah dimasak. Batalkan lewat Void di Log.”
2. Saat mengoreksi packing tersimpan, balik baris lama pada tanggal packing lama dan catat ulang pada tanggal packing baru. Kedua transaksi memakai label “Koreksi” dan nomor Log.
