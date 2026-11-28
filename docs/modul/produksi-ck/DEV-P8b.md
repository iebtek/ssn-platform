# DEV P8b · Revisi P8r Rencana dan Log Produksi

- Rencana tampil langsung per tanggal. PIC tetap teks bebas dengan penghitung 40 karakter. Baris dengan Log aktif menjadi baca saja. Void Rencana membatalkan baris yang belum dimasak.
- Satu Log memegang hasil masak, daftar packing bertanggal, status QC per baris, dan hasil penyelesaian. Packing yang gagal QC tetap termasuk jumlah dipacking dan pemakaian curah, tetapi hanya yang lolos masuk stok kemasan. Prototipe menampilkan kejadian Stok Terbuang dan tanggalnya.
- Inventory melihat modal aktual sesuai keputusan 169. Rencana dan Log menyimpan keadaan di memori, memakai sesi login dari platform, dan memakai fixture bersama untuk kedua layar.
- Pembungkus U30 memakai lebar area isi 1.000 px. Ringkasan menempel di kanan pada area lebar. Pada area sempit, ringkasan di atas dan satu angka ada di bilah bawah. Pembungkus berada dalam folder Rencana Produksi untuk digabung PM nanti.
- Mengikuti mockup layar 5, produk Hari Ini muncul di tabel Log yang sama dengan baris historis. PRD 168 menyebut kartu Hari Ini. Layar 7–11 menampilkan curah dan QC dari penyimpanan yang sama. Bahan tanpa varian packing dapat diselesaikan langsung dengan sisa tetap sebagai curah.
- P8b menghapus tautan Daftar Log dari layar Log. Perubahan menu utama dan identitas U29 berada di wilayah C#3. Hasil Fase 1 lainnya dipertahankan.

## Keputusan untuk integrasi

1. Void Rencana hanya membatalkan baris yang belum dimasak. Jika semua baris sudah dimasak, tombol Void nonaktif dan tampilkan petunjuk “Semua produk sudah dimasak. Batalkan lewat Void di Log.”
2. Saat mengoreksi packing tersimpan, balik baris lama pada tanggal packing lama dan catat ulang pada tanggal packing baru. Kedua transaksi memakai label “Koreksi” dan nomor Log.
