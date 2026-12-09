# DEV P29 · Dokumen HRD dan salinan SPK

Owner 9 Des (kebutuhan uji butir 8 dan mockup 6–7) menetapkan dokumen baru langsung tersedia mengikuti kategori. PM mengonfirmasi pengecualian untuk menyelaraskan PRD HRD §5.2. Publikasi awal memakai sasaran, Wajib dibaca, dan langkah onboarding kategori. Migrasi juga menyelesaikan antrean pengaturan dokumen lama. Panduan tetap memeriksa sasaran, kategori aktif, dan keberadaan dokumen di Drive. Revisi atas dokumen wajib yang sudah tampil tetap memakai keputusan Perubahan kecil/penting.

- Sumber dokumen dan Atur dokumen memakai pilihan tunggal dari Supplier CK, pola sakelar Induk CK dan dialog salinan SPK untuk garis serta tata letak kepala, area isi gulir, dan kaki. `Switch` menjadi komponen UI bersama dan tercatat di hub. `AksiBaris` memakai ikon Pencil, Ban, dan Eye dari CK. Aksi nonaktif bisa dimatikan per tombol. Daftar tetap memakai DaftarHRD dan TabelCK.
- Uji link menampilkan hasil tepat di bawah tombol. Konfirmasi Nonaktifkan memakai hitungan dokumen dari database. Sumber Template SPK aktif dilindungi di layar, Edge Function, dan SQL. Setelah kategori pengganti dipilih, sumber sebelumnya melepas link dan dapat dinonaktifkan. Isi lama tetap tersimpan dan tersembunyi dari Panduan. Sinkron manual dan dialog hasil ada di Sumber dokumen.
- Kop cetak SPK memakai varian Seblak Ngambek pada komponen cetak CK dan token merah tema. Pemakai CK memakai varian bawaan Snara Food.
- SPK pertama memakai nomor versi 1, termasuk ketika langkah SPK karyawan lama sudah disiapkan oleh P28. Tabel menyimpan riwayat per nomor versi dan RPC salinan menampilkan versi tertinggi. RPC tanda tangan onboarding tetap menolak pengiriman ulang. Alur menerbitkan SPK lanjutan tidak termasuk brief P29.
- Urutan penerapan untuk PM setelah penggabungan adalah migrasi, Edge Function `dokumen-sinkron`, lalu verifikasi bersama P28. Pengujian browser memakai respons Google Drive tiruan.

## Sisa untuk PM

Jalankan CI dan periksa akses Drive serta satu alur tanda tangan karyawan lama bersama P28.
