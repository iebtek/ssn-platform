# DEV P0g · Stabilitas WebKit dan durasi Playwright

Pada CI P14z2 47562123456, kedua skenario WebKit menghabiskan batas keseluruhan 120 detik pada percobaan pertama lalu lulus saat retry. Untuk Manager, log berakhir saat menunggu tombol Lihat rencana. Untuk Faktur, log berhenti tanpa menunjukkan aksi. Durasi retry dan sisa waktu tepat sebelum aksi terakhir tidak tercatat. Beban satu menit saat suite mulai 6,79 pada 8 CPU dengan 3 worker.

Di baseline lokal dengan skema yang sesuai, kedua skenario lulus pada percobaan pertama. Perbaikan membatasi pencarian ke identitas data uji dan mengurangi pekerjaan yang sudah tidak diperlukan dalam skenario. Setelah Manager atau Inventory menyimpan dan membatalkan Rencana uji, tes kembali ke daftar dari detail yang sudah terbuka. Pencarian tetap menggunakan nama produk dan baris dipatok ke aksi tanggal produksi hari ini. Satu produk uji memang muncul pada dua Rencana, karena alur operator lebih dulu menyimpan lalu Void pada tanggal berbeda. Putaran pengembangan membuktikan pencari nama saja bisa cocok dengan dua baris. P14z menyiapkan bahan dan Supplier tanpa membuat PO yang tidak dipakai. Tes mencari nomor Faktur sendiri sebelum memeriksa hasil filter Tanpa nota, sehingga dokumen tidak tersisih karena pagination data lain. Pemeriksaan peran, produksi, status Faktur, harga, dan hasil filter tetap dijalankan.

Kedua skenario menandai tahapan dengan `test.step`. Manager mencatat fixture, buka daftar, pencarian sampai baris tampil, dan klik detail secara terpisah. Faktur mencatat fixture, pengisian, unggah dan Final, cek harga, dan filter. Hasil lokal belum mereproduksi timeout CI, jadi tahap terakhir yang terlihat di CI belum membuktikan akar timeout atau kontribusi tiap tahap terhadap 120 detik. Tidak ada perubahan aplikasi, batas waktu, retry CI, profil, atau kebijakan worker.

Reporter mengurutkan maksimal 10 kasus per pemanggilan dari total durasi percobaan yang dijalankan. Percobaan gagal sebelum retry ikut dijumlahkan. Identitas memakai profil, lokasi sumber, dan judul lengkap. Durasi seri diurutkan menurut identitas itu. Laporan hanya memakai metadata tes, tampil di log dan ringkasan GitHub Actions, serta menandai pemanggilan terpisah untuk alamat aplikasi lama kosong. Detik kerja kasus dapat tumpang tindih dengan kasus lain saat beberapa worker aktif.

## Temuan putaran awal

Uji gabungan lokal menemukan timeout pada P11o Inventory di pencarian Inventori Stok setelah Nota final (`tests/p11l-alur-satu-hari.spec.ts:73`). Konteks menunjukkan kolom pencarian kosong. Langkah ini sama seperti pada basis cabang. QA mencatat kegagalan terpisah ini dan dua skenario sasaran yang lulus. Run CI cabang diperlukan untuk mengukur durasi suite penuh dan memeriksa apakah timeout historis berulang.

## Revisi tinjauan PM 6 Des

- Rencana Produksi. Tes menunggu tabel terlihat dan `aria-busy` selesai sebelum mengetik, memeriksa nilai pencarian, lalu menunggu baris yang memuat produk dan aksi bertanggal fixture. Kesiapan tabel masih diperiksa saat membuka baris. Penantian mengikuti sisa batas tes 120 detik. Tidak ada perubahan konfigurasi timer, retry, atau aplikasi.
- Faktur. Fixture membuat satu Faktur Final pembanding dengan foto nota uji yang benar-benar diunggah dan Supplier yang sama. Pencarian Supplier menampilkan kedua nomor. Tes memastikan keduanya terlihat sebelum filter, lalu memastikan Faktur tanpa nota tetap ada dan Faktur dengan nota hilang. Pemeriksaan simpan dan harga Faktur awal tetap ada.
- Reporter. Hasil `skipped` tanpa langkah badan tes dilewati dari perhitungan, termasuk yang hanya mencatat hook. Jika sudah ada langkah badan tes, durasi dan jumlah percobaan ikut dihitung. Identitas menyimpan susunan grup dan judul sebagai daftar terpisah. Bagian judul yang mengandung pemisah diberi tanda kutip agar dua susunan bisa dibedakan pada tabel.

### Sisa untuk PM

Pencarian Inventori Stok yang kosong pada uji sebelumnya tetap merupakan temuan terpisah. Di fixture P11l, tanggal yang dipakai tes diambil sekali saat modul dimuat (`tests/fixture-produksi-db.ts:7`), sedangkan penyiapan Rencana mengambil tanggal WIB database saat perintah dijalankan (`tests/p11l-fixture.ts:72`). Jika dua operasi itu melintasi tengah malam WIB, tanggal bisa berbeda. Log CI tinjauan menyebut tanggal target 6 Desember 2026 dan kegagalan pengecekan baris, tetapi tidak memuat tanggal kepala Rencana dari fixture. Belum ada bukti bahwa pergantian hari menyebabkan kegagalan Manager tersebut.

Dalam uji gabungan revisi, Inventory lulus langsung. P11l Owner mencapai batas waktu pada pemanggil lain dari langkah pencarian Inventori Stok yang sama, setelah Log selesai, lalu lulus saat retry. Temuan pencarian stok tetap terbuka untuk PM.
