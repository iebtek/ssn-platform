# DEV P91 — Alur 4

Cabang **codex/p91**. Dasar terakhir yang diambil dari origin/main **b6da5ad9**. P88 dan P89 belum tergabung di dasar tersebut.

| Butir | Commit implementasi | Isi |
|---|---|---|
| 1 | aec2d00e | Owner bisa memilih outlet, melapor kerusakan, mencatat Checkpoint, mengunggah foto privat, dan menangani pengambilan. Riwayat memakai akun Owner sebenarnya. |
| 2 | 69ce1233 | Catat dan Pantau, batas per outlet, GPS otomatis, popup alasan, jadwal berikutnya, antrean lama dan catat di luar jadwal. |
| 3 | 996e0b73 | Jadwal Reguler/Khusus, pasangan outlet dan jam tiba, pindah urutan, validasi baris, dan validasi RPC. |
| 4 | 70708742 | Jadwal di PO, tanpa tugas untuk Draf, satu tugas saat Final, Void membatalkan tugas, Faktur membaca informasi PO, tugas Faktur lama tetap bisa diselesaikan. Catat dan riwayat berpindah ke Checkpoint Logistik. |
| 5 | 5a3badbb | Rincian Maintenance dan Tugas dengan informasi di kiri, tindakan atau hasil di kanan, riwayat di bawah, dan foto kecil yang dapat diperbesar. |
| 6 | a8a0b815 | Komponen status bersama, verifikasi satu laporan per aksi di layar dan server. |
| 7 | f7eab9e5 | Tanggal saja untuk SLA baru, hingga akhir hari WIB. Riwayat dan periode Final lama tidak ditulis ulang. |
| 8 | f41c2817 | Pemilih jam bersama di semua isian jam yang aktif. |
| 9 | 75720cb1 | Ikon Kelola kategori dan hilangkan pemisah vertikal tabel umum. Kelompok Inventori Stok tetap bergaris. |

Pengujian browser tambahan ada di f8b2d198. Penyesuaian skenario Maintenance P90 ada di 91f2cb26. P91 memakai migrasi 20261221009100–09107.

## Pola yang dipakai

- Atur rute mengambil pola daftar dan dialog dari layar Atur rute yang ada, dengan TabelCK seperti Supplier. PilihJam memakai komponen Popover, Button, dan Input bersama. Panduan diperbarui di design hub.
- Checkpoint memakai Tabs garis bawah dari Atur rute, kartu dan tabel ringkasan bersama seperti Maintenance, serta pola dialog alasan lokasi yang sudah dipakai untuk memeriksa bukti. Daftar Ambil barang tetap memakai TabelCK. Daftar Reguler memakai ruang kolom tujuan yang tersedia agar pasangan outlet dan jam muat di laptop, dengan teks lengkap tetap bisa dibuka di HP.
- Detail Maintenance mengikuti tata letak dua kolom Data Karyawan dan menggunakan BilahAksi yang sudah ada. Kelola kategori mengikuti tombol Pengaturan jadwal.
- Panel rencana PO memakai Switch, pemilih tanggal, dan pilihan tujuan dari panel pengambilan yang lama. Tugas ditulis dari RPC simpan PO dalam transaksi yang sama. Batas unik pada PO membuat tugas tidak ganda. Simpan Faktur tetap memakai transaksi Faktur yang sebelumnya.
- Aturan tanggal dan pengambilan memakai waktu Asia/Jakarta. Lama 72 jam, koreksi, dan rujukan tugas Faktur lama tetap tersedia. GPS saat pengambilan hanya direkam. GPS gagal meminta alasan dan tampil dengan tanda Perlu dicek, sesuai arahan PM. Foto wajib untuk Sudah diambil.

## Penghapusan Berangkat

Keputusan Owner 1 C diterapkan dalam commit tersendiri 9c46d676 lewat migrasi 20261221009107. Checkpoint mencatat Tiba saja. Atur rute memakai jam tiba setiap outlet. Laporan, filter, dan ringkasan hanya menampilkan Tiba. Laporan CheckPoint belum punya fitur ekspor.

Jam Berangkat pada jadwal yang masih tersimpan dan baris Checkpoint lama dipertahankan di database. Antrean Berangkat yang dibuat sebelum migrasi masih bisa dikirim dalam batas 72 jam dan masuk pemeriksaan sesuai aturan offline. Kiriman Berangkat baru ditolak server. Jam tiba tetap melekat pada outlet, termasuk saat urutan kunjungan berbeda.

Bobot KPI 15 menunggu modul KPI. Kode SN-Sistem dan perhitungan KPI tidak diubah.

## Sisa untuk PM

Ambil lagi origin/main setelah P88 dan P89 tergabung, selesaikan bila ada konflik pada komponen bersama dan jalankan ulang QA. Perangkat fisik dan login Google sungguhan belum diuji.
