# DEV P9j · Kecepatan menu fase 1

- PO dan Faktur memakai daftar dengan supplier dan izin harga. Katalog barang serta kode form dimuat saat membuka form atau detail. Faktur membaca daftar PO saat memilih **Dari PO**. Tautan langsung dari PO dan detail Faktur dengan PO tetap memuat referensi yang diperlukan.
- Setelah RPC simpan PO/Faktur selesai, detail dan pesan berhasil memakai hasil simpan. Daftar segera menerima baris itu. Daftar dan rincian dari database disegarkan di latar lewat cache CK. Penyegaran detail melewati dokumen yang sudah ditinggalkan atau sedang diubah.
- Stok Opname dan Terbuang menampilkan daftar dokumen tanpa membaca katalog barang. Katalog dan kode form diperlukan untuk membuat, membuka, atau memproses dokumen.
- Bahan Baku membaca nama satuan dasar untuk daftar. Form memulai pembacaan izin, harga satuan, dan modal dalam giliran yang sama. View database masih menyaring harga menurut peran. Permintaan satuan tanpa harga di stok memakai cache terpisah.
- Beranda memakai jeda sebelum mengunduh Recharts, dengan ukuran kerangka grafik tetap. Klik tautan sidebar dari Beranda menyiapkan data daftar rute fase 1 yang tepat. Satuan hanya diminta untuk Bahan Baku dan Daftar Stok. Hasil yang sudah selesai boleh dipakai sekali selama tiga detik, agar layar tujuan tidak meminta ulang data yang baru saja selesai dimuat.
- Keputusan PM 1 A berlaku di Stok Terbuang. Kompresi JPEG sudah dimulai saat foto dipilih dan dipakai ulang saat simpan. Unggah tetap setelah Simpan, pada jalur baris draf yang disetujui Storage. Beberapa foto dapat diunggah bersamaan. Bila sebagian gagal, skrip menunggu seluruh unggahan sebelum memperbarui draf agar foto yang berhasil tetap tersimpan. Pembersihan foto yang dilepas dan pengecekan foto wajib tetap mengikuti alur sebelumnya.

Tata letak memakai JSX form dan detail yang sudah ada. Kelas bersama dipindahkan untuk memungkinkan daftar memuat gaya tombol tanpa ikut memuat komponen tabel yang tidak dipakai. Bagian fase 2 menggunakan ekspor bersama yang sama. Tidak ada migrasi.

Pengukuran memakai [cara ulang P9h](DEV-P9h.md) di database lokal jalur 3 yang direset. Lihat [QA P9j](QA-P9j.md) untuk perbandingan 15 menu.
