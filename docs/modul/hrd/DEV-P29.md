# DEV P29 · Dokumen HRD dan salinan SPK

Owner 9 Des (kebutuhan uji butir 8 dan mockup 6–7) menetapkan dokumen baru langsung tersedia mengikuti kategori. PM mengonfirmasi pengecualian untuk menyelaraskan PRD HRD §5.2. Publikasi awal memakai sasaran, Wajib dibaca, dan langkah onboarding kategori. Migrasi juga menyelesaikan antrean pengaturan dokumen lama. Panduan tetap memeriksa sasaran, kategori aktif, dan keberadaan dokumen di Drive. Revisi atas dokumen wajib yang sudah tampil tetap memakai keputusan Perubahan kecil/penting.

- Sumber dokumen dan Atur dokumen memakai pilihan tunggal dari Supplier CK, pola sakelar Induk CK dan dialog salinan SPK untuk garis serta tata letak kepala, area isi gulir, dan kaki. `Switch` menjadi komponen UI bersama dan tercatat di hub. `AksiBaris` memakai ikon Pencil, Ban, dan Eye dari CK. Aksi nonaktif bisa dimatikan per tombol. Daftar tetap memakai DaftarHRD dan TabelCK.
- Uji link menampilkan hasil tepat di bawah tombol. Konfirmasi Nonaktifkan memakai hitungan dokumen dari database. Sumber Template SPK aktif dilindungi di layar, Edge Function, dan SQL. Setelah kategori pengganti dipilih, sumber sebelumnya melepas link dan dapat dinonaktifkan. Isi lama tetap tersimpan dan tersembunyi dari Panduan. Sinkron manual dan dialog hasil ada di Sumber dokumen.
- Kop cetak SPK memakai varian Seblak Ngambek pada komponen cetak CK dan token merah tema. Pemakai CK memakai varian bawaan Snara Food.
- SPK pertama memakai nomor versi 1, termasuk ketika langkah SPK karyawan lama sudah disiapkan oleh P28. Tabel menyimpan riwayat per nomor versi dan RPC salinan menampilkan versi tertinggi. RPC tanda tangan onboarding tetap menolak pengiriman ulang. Alur menerbitkan SPK lanjutan tidak termasuk brief P29.
- Urutan penerapan untuk PM setelah penggabungan adalah migrasi, Edge Function `dokumen-sinkron`, lalu verifikasi bersama P28. Pengujian browser memakai respons Google Drive tiruan.

## Revisi sinkron gambar SOP Outlet

Staging melaporkan penolakan sumber gambar setelah Uji link menemukan lima Google Docs. Uji link memeriksa daftar, sedangkan sinkron membaca isi dan mengunduh gambar. Host aktual dari Docs API belum dikonfirmasi. Sesuai persetujuan Owner 1 A, HTTPS di `docs.google.com` dan subdomainnya kini diizinkan bersama domain yang sudah ada. URL dengan port eksplisit atau kredensial ditolak dan pengalihan tetap ditolak. Pesan penolakan atau kegagalan unduh memuat judul dokumen dan hostname saja dari URL gambar.

Sinkron menyimpan kategori dalam satu batch setelah isi lengkap. Bila gambar satu dokumen gagal, kategori itu dilaporkan gagal dan kategori lain tetap diproses. Pengujian lokal memakai respons tiruan untuk host yang diizinkan, penolakan host lain, dan pesan tanpa URL maupun query.

## Sisa untuk PM

Jalankan CI dan periksa akses Drive serta satu alur tanda tangan karyawan lama bersama P28.

## Regresi CI 48243048627

P15b masih mencari Sinkron sekarang di Dokumen pada ketiga profil browser. Tes kini memeriksa bahwa Manager melihat tombol itu di Sumber dokumen dan bahwa Dokumen tidak punya tombol kedua. Alur HRD melakukan sinkron di Sumber dokumen, lalu membuka Dokumen untuk mengaktifkan dan memeriksa saklar Wajib dibaca serta Ikut onboarding. Alur konfirmasi bacaan, perubahan penting, dan tanda tangan SPK tetap diuji.

Job `check` di jalur `ci2` melaporkan 29 gagal, 10 lulus setelah ulang, 98 dilewati, dan 1.187 lulus langsung. Di luar tiga kegagalan P15b, 26 kegagalan terjadi di CK pada beragam pemeriksaan tampilan dan pemuatan data. Log mencatat tiga worker dan load awal 7,32 pada delapan CPU. Data itu belum membuktikan penyebab kegagalan CK. Perbaikan ini hanya menyentuh tes HRD terkait P29.
