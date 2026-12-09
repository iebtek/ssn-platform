# DEV P28 — Revisi uji 9 Des

## Alur pengajuan

- Data Karyawan membuka mode **Tolak** dari dialog persetujuan pendaftaran. Alasan penolakan memiliki isian sendiri. Pilihan pengganti hanya mengunci persetujuan. Batal dalam mode Tolak kembali ke pilihan keputusan. Tombol Kirim tolak mengikuti tombol utama dan susunan dua kolom dialog Cetak Penjualan di HP. Server tetap memakai validasi alasan dan penguncian pengajuan yang sudah ada di `hrd_periksa_pengajuan`.
- Pendaftar melihat alasan dan **Kirim ulang**. Tombol membuka ulang form daftar baru. Ringkasan penolakan daftar baru mengambil nama dan jabatan dari pengajuan akun itu. RPC status tidak mengirim isian lengkap. Data diri hanya menampilkan banner perubahan terbaru dalam status Menunggu atau Ditolak. Status Disetujui menghapus banner tanpa menampilkan penolakan yang lebih lama.

## Onboarding

- Persetujuan pendaftar memanggil `hrd.mulai_langkah_karyawan(karyawan, waktu)` untuk tujuh langkah. Tambah manual masih ditunda sesuai keputusan PM 1 A. Saat jalur itu dibuat, pemanggilan inisialisasi yang sama memasang onboarding. Jalur impor tetap terpisah.
- `public.hrd_mulai_pembaruan_lama()` hanya untuk Owner dan HRD, menghasilkan jumlah karyawan yang baru diberi tugas. Fungsi mengisi langkah 2–4 untuk karyawan aktif tanpa langkah, aman dijalankan ulang. Migrasi tidak memanggil fungsi ini. PM menjalankannya saat rilis HRD.
- `hrd_onboarding_saya` menyertakan nama kategori dan bacaan berikutnya yang belum dikonfirmasi. Beranda menampilkan kelompok karyawan dan kelompok informasi HRD untuk pendaftar baru, serta tiga tugas untuk pembaruan lama. Kartu hilang setelah tugas milik karyawan tuntas. Daftar dan detail HRD menghitung progres sesuai jumlah langkah sebenarnya.

Versi migrasi P28 adalah `20261209003000_hrd_pembaruan_onboarding.sql`, sesudah nomor P29 dan terpisah dari BUG-12. Isi SQL tetap sama. Fungsi kategori dan bacaan memakai skema P24 yang sudah ada di dasar cabang. Fungsi akses dan onboarding memakai migrasi HRD yang juga sudah ada di dasar cabang.

## Acuan CK

- Daftar langkah mengambil pola `ProgresNota` di Faktur Pembelian serta pola status selesai pada detail Onboarding. Owner menyetujui langkah selalu terbuka di Beranda (2 B). Pengecualian dicatat di hub.
- Broadcast, Laporan Pembayaran, dan Data Karyawan memakai `AksiBaris` serta `ikonAksi`, sama seperti aksi baris di daftar PO. Header **Aksi** tetap terlihat sesuai tabel CK (3 A). Pada Laporan Pembayaran, kolom Aksi tetap ikut gulir dengan data seperti kolom Bukti sebelumnya.
- Kembali dari Panduan dan Pengumuman memakai `KembaliInduk` seperti daftar Supplier. Form Broadcast juga memakai pola itu. Tujuan tautan bisa diisi lewat prop `href`; pemakai CK lama tetap memakai tujuan masing-masing.
- Tes P15a menunggu respons persetujuan dan daftar baru sebelum mengecek tombol detail. Tes P15a memeriksa sapaan karyawan baru. Tes P15b memakai nama langkah dan tautan SPK terbaru. Cek pengiriman, konfirmasi, tanda tangan, serta penyelesaian onboarding dipertahankan. Dokumen dan Sumber dokumen di luar wilayah P28.

## Diagnosis WebKit

Percobaan awal membekukan kolom Aksi Laporan Pembayaran memakai slot tabel CK. Dalam WebKit 360, klik Filter Metode dimulai di tombol tetapi berakhir di wadah bilah filter setelah gulir otomatis. Dropdown tidak terbuka. Build pembanding memakai kode Laporan Pembayaran sebelum P28 dan lulus. Implementasi akhir mempertahankan alur gulir kolom sebelumnya sambil memakai ikon `AksiBaris`. Skenario filter, pemilihan QRIS, dan buka PDF lulus dua kali di WebKit tanpa perubahan pada tes lama.

## Revisi peninjau kedua

- Saat pembaruan lama tidak memiliki bacaan onboarding untuk suatu langkah, langkah itu dihitung tuntas. Konfirmasi tetap diperlukan jika ada bacaan yang berlaku. Untuk pendaftar baru, bacaan kosong tetap menunggu penyiapan HRD.
- Pembaruan lama dikecualikan dari status Lewat 5 hari. Label itu tetap berlaku bagi pendaftar baru. Ringkasan tidak memperingatkan bacaan kosong yang sudah dihitung tuntas.
- `hrd_onboarding_saya` memberikan `judul_spk` untuk template tunggal yang aktif dan tayang. Judul langkah bacaan, jumlah dokumen, serta tautan bacaan berikutnya mengikuti RPC pada kedua varian.
- Beranda memakai `KartuRingkasHariIni` dengan gradasi bersama dan opsi `selaluTerbuka`. Banner perubahan Menunggu memakai `PesanInduk` dengan gaya peringatan dan ikon jam, seukuran banner Ditolak.

## Tindak lanjut CI 48252234068

Tiga tes memakai kontrol sebelum P28. Tes akses kini memilih ikon berdasarkan aksi dan akun, tes foto bukti memilih tombol dengan nomor pembayaran, dan tes Team Outlet memilih tautan SPK di kartu progres serta memeriksa tujuannya. Pemeriksaan pencabutan sesi, gambar bukti, dan hak akses Finance tetap dijalankan.

## Tindak lanjut CI 48261553795

Run lanjutan tidak mencatat kegagalan dari tiga tes P28 yang sudah diperbaiki. Tujuh kegagalan yang dilaporkan semuanya pada WebKit 360. Dua percobaan gagal menampilkan isi detail Faktur Wallet, aksi detail PO/Faktur, status pembayaran Faktur beda satuan, dan bilah hapus draf Faktur. Kasus panel Nota dan form Bahan Baku gagal menampilkan isian pada satu percobaan. Kasus izin harga Inventory terputus dengan galat debugger browser menjelang batas global.

Log mencatat 1.107 lulus, 7 gagal, 3 lulus pada retry, serta 116 belum berjalan saat batas global 45 menit tercapai. Runner memakai dua worker dan mencatat load 19,44 pada 8 CPU saat mulai. Angka itu menunjukkan tekanan pada runner saat mulai, sementara penyebab setiap kegagalan UI masih perlu dibuktikan. Ketujuh skenario lulus di WebKit 360 lokal dengan satu worker pada database jalur 1. Perubahan putaran ini hanya mencatat bukti diagnosis karena belum ada perubahan kode yang terbukti perlu.
