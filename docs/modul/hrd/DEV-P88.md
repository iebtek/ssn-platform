# DEV-P88 · Revisi uji Alur 3

## Batas kerja

Keputusan Owner 14 Desember untuk BUG-39 adalah 1 A dan 2 A. Periode terbuka menghitung tanpa atribut, termasuk TF 2 terbuka. TF 1 resmi tetap dari nilai beku. Selisih lama hanya melalui Penyesuaian resmi bila diperlukan. Staging, Prod, dan workflow data contoh berada di luar pelaksanaan.

## Butir dan commit

- BUG-38 · bb9c0d29 menambahkan Owner ke jalur putusan foto yang sama dengan HRD. Server tetap memeriksa data basi, data terkunci, alasan penolakan, batas batch, pengiriman ganda, dan akun pelaku.
- BUG-40 · 3499acb3 menyatukan label dan warna status foto pada baris serta filter. Menunggu HRD kuning, Selesai · OK hijau, Ditolak merah. Perlu dicek tetap ungu. Hub diperbarui.
- BUG-42 · ba346eab mengganti tujuh kartu rincian Rekap absen dengan satu kartu bersama. Hadir mencakup Telat, tepat waktu dihitung sebagai Hadir dikurangi Telat, dan Libur tetap berada di tabel harian. Hub diperbarui.
- BUG-43 · d99b762f memakai satu PilihBulan pada Rekap absen. Rentang dimulai Januari 2024 sampai bulan berjalan WIB, format URL lama YYYY-MM-01 tetap diterima, dan navigasi kembali memakai riwayat URL.
- BUG-41 · df3b4d76 memberi Owner hak Konfirmasi alpa dan Batalkan alpa di Seblak Berkah. Alasan wajib, periode aktif, status kejadian, batas pembayaran, dan jejak akun tetap diperiksa server. Manager dan Finance tetap ditolak untuk koreksi alpa. Audit statis Maintenance, CheckPoint, Ambil barang, dan batas kepemilikan Crew tidak diubah.
- BUG-44 · ad134ed9 membenahi ruang pagination bersama. TabelCK, daftar Purchase Order, Inventori Stok, detail tabel, dan Pembayaran Supplier memakai ruang tabel yang dapat menyusut. Kontrol halaman dan pemilih ukuran tetap utuh. Bukti menyentuh 25, 26, 117 baris, rincian bulan penuh, tab, Finance, HP, laptop, dan WebKit.

Migrasi 20261221008800–20261221008802 berada setelah 20261221008601. Sinkronisasi memakai origin/main yang sudah memuat P86.

## Pola UI yang ditiru

- Ringkasan BUG-42 mengikuti KartuRingkasHariIni dan acuan P88 yang disetujui.
- Pagination BUG-44 mengikuti TabelCK, DaftarInduk, dan Pagination bersama. Daftar Finance dipindahkan ke TabelCK agar sama dengan daftar Supplier.
- Tabel rinci memakai usePagingDetail yang sekarang memakai Pagination bersama.

## BUG-39 · Atribut ditunda

- Periksa foto, Tarif umum, jejak di rincian Rekap absen, dan Riwayat absen Crew hanya menampilkan fitur yang aktif. Nilai historis yang tersimpan pada format gaji dan slip resmi tetap dapat dibaca.
- RPC putusan foto mengabaikan atribut dari payload dan membawa nilai lama. RPC tarif mengabaikan nominal atribut yang dikirim serta membawa nilai terakhir. Penyimpanan tarif lain berjalan seperti biasa.
- Sumber hitung server, rekap, rincian dan CSV periode terbuka memakai nilai nol untuk dampak atribut. Arsip memakai snapshot. Koreksi Banding TF 2 tetap memakai selisih dua hitungan tanpa atribut dan ditambahkan satu kali. Tidak ada transaksi kompensasi otomatis.
- Jalur baca, penjadwal, dan tutup P58 memakai pembanding hasil rumus lama hanya bagi slip yang mencatat kejadian atribut. Jika komponen, nominal resmi, koreksi, dan tanggal cocok dengan slip lama, versi lama dipertahankan. Perubahan sah tetap mengikuti P58. Pembanding tidak disimpan dalam slip.
- Kebijakan atribut berikutnya masuk backlog PM.
