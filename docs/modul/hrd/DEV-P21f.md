# DEV P21f — Revisi uji HRD 2

Lonceng memakai panel dari P21a dan tampil untuk setiap akun aktif pada ketiga ruang kerja. Migrasi baru `20261209001400` memperbarui `hrd_pengumuman` dan izin baca lampiran. Akun terhubung tetap mendapat pesan sesuai penerima. Akun aktif tanpa tautan karyawan mendapat terbitan dalam mode baca-saja. Batas wajib baca tetap tampil sebagai informasi di daftar dan detail, tanpa hitungan, penanda belum dibaca, atau tindakan konfirmasi. Akun yang masih punya tautan tetapi kehilangan hak Team Outlet tidak otomatis mendapat akses ke semua terbitan.

Pagination memakai jumlah baris setelah filter, termasuk bila ukuran yang dipilih lebih besar dari ukuran terkecil. Riwayat mengelompokkan pembukaan data rahasia sebelum membagi halaman, lalu merender lima baris melalui TabelCK dan kontrol Pagination khusus lima. TabelCK hanya meneruskan jumlah baris ke Pagination. Panduan dan Pengumuman memakai tabel bersama dengan pola kartu HP DaftarHRD dari Broadcast. PO dan Faktur mempertahankan tata letak main, termasuk pengurutan melalui judul kolom Nomor, dan meneruskan jumlah baris hasil filter ke Pagination.

Resign, reaktivasi, dan cabut akses memakai status yang diperbarui sebagai umpan balik. Simpan data dan Ganti peran masih memberi pesan tersendiri. Pengumuman menunjukkan hasil konfirmasi di detail sekali. Broadcast tetap memberi pesan “Broadcast terkirim.” karena hasil kirim tidak punya banner sendiri. Jumlah penerima pengingat tetap dilaporkan. Peringatan Wallet terputus menggabungkan informasi sambungan, jumlah antrean, dan tautan Owner di satu kartu.

Sesuai keputusan PM, Pembayaran Supplier mempertahankan centang per supplier dan kartu HP. Inventori Stok mempertahankan tabel dengan kepala bertingkat dan sakelar subkolom. Keduanya memakai batas pagination bersama. Lingkup P22 seperti kartu ringkasan dan tindakan Onboarding tetap mengikuti P22.

## Revisi tinjauan PM

Pengumuman penerima menampilkan penanda Belum dibaca, batas wajib baca, status konfirmasi, dan aksi Baca dalam kartu HP. Panduan mempertahankan kategori, waktu pembaruan, serta status konfirmasi. Keseragaman daftar, P8e3, dan P8f memasok 26 baris contoh agar pengukuran pagination tetap benar-benar berjalan. Peraga CK memberi contoh daftar dua halaman. SQL juga menguji bahwa sesi lama karyawan yang sudah keluar ditolak saat membaca pengumuman dan lampiran.
