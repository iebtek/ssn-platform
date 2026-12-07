# DEV P21f — Revisi uji HRD 2

Lonceng memakai panel dari P21a dan tampil untuk setiap akun aktif pada ketiga ruang kerja. Migrasi baru `20261209001400` memperbarui `hrd_pengumuman` dan izin baca lampiran. Akun terhubung tetap mendapat pesan sesuai penerima. Akun aktif tanpa tautan karyawan mendapat terbitan dalam mode baca-saja tanpa tanda belum dibaca atau tindakan konfirmasi. Akun yang masih punya tautan tetapi kehilangan hak Team Outlet tidak otomatis mendapat akses ke semua terbitan.

Pagination memakai jumlah baris setelah filter, termasuk bila ukuran yang dipilih lebih besar dari ukuran terkecil. Riwayat mengelompokkan pembukaan data rahasia sebelum membagi halaman, lalu merender lima baris melalui TabelCK dan kontrol Pagination khusus lima. TabelCK hanya meneruskan jumlah baris ke Pagination. Panduan, Pengumuman, PO, dan Faktur memakai filter, tabel, dan ikon aksi yang sama dengan Supplier. Pengurutan PO dan Faktur tetap tersedia lewat tombol Urut nomor di kepala daftar.

Resign, reaktivasi, dan cabut akses memakai status yang diperbarui sebagai umpan balik. Simpan data dan Ganti peran masih memberi pesan tersendiri. Pengumuman menunjukkan hasil konfirmasi di detail sekali. Broadcast mengandalkan status baris setelah pengiriman dan tetap melaporkan jumlah pengingat. Peringatan Wallet terputus menggabungkan informasi sambungan, jumlah antrean, dan tautan Owner di satu kartu.

Sesuai keputusan PM, Pembayaran Supplier mempertahankan centang per supplier dan kartu HP. Inventori Stok mempertahankan tabel dengan kepala bertingkat dan sakelar subkolom. Keduanya memakai batas pagination bersama. Lingkup P22 seperti kartu ringkasan dan tindakan Onboarding tetap mengikuti P22.
