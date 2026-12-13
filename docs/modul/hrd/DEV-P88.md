# DEV-P88 · Revisi uji Alur 3

## Batas kerja

BUG-39 yang berdampak pada slip terbit dan TF 1 beku ditunda sampai keputusan Owner. Tidak ada perubahan rumus gaji, denda atribut, penerbitan slip, transfer, Staging, Prod, atau workflow data contoh.

## Butir dan commit

- BUG-38 · bb9c0d29 menambahkan Owner ke jalur putusan foto yang sama dengan HRD. Server tetap memeriksa data basi, data terkunci, alasan penolakan, batas batch, pengiriman ganda, dan akun pelaku.
- BUG-40 · 3499acb3 menyatukan label dan warna status foto pada baris serta filter. Menunggu HRD kuning, Selesai · OK hijau, Ditolak merah. Perlu dicek tetap ungu. Hub diperbarui.
- BUG-42 · ba346eab mengganti tujuh kartu rincian Rekap absen dengan satu kartu bersama. Hadir mencakup Telat, tepat waktu dihitung sebagai Hadir dikurangi Telat, dan Libur tetap berada di tabel harian. Hub diperbarui.
- BUG-43 · d99b762f memakai satu PilihBulan pada Rekap absen. Rentang dimulai Januari 2024 sampai bulan berjalan WIB, format URL lama YYYY-MM-01 tetap diterima, dan navigasi kembali memakai riwayat URL.
- BUG-41 · df3b4d76 memberi Owner hak Konfirmasi alpa dan Batalkan alpa di Seblak Berkah. Alasan wajib, periode aktif, status kejadian, batas pembayaran, dan jejak akun tetap diperiksa server. Manager dan Finance tetap ditolak untuk koreksi alpa. Audit statis Maintenance, CheckPoint, Ambil barang, dan batas kepemilikan Crew tidak diubah.
- BUG-44 · a006bf50 membenahi ruang pagination bersama. TabelCK, daftar Purchase Order, Inventori Stok, detail tabel, dan Pembayaran Supplier memakai ruang tabel yang dapat menyusut. Kontrol halaman dan pemilih ukuran tetap utuh. Bukti menyentuh 25, 26, 117 baris, rincian bulan penuh, tab, Finance, HP, laptop, dan WebKit.

Migrasi baru 20261221008800 dan 20261221008801 berada setelah 20261221008601. P86 tidak diambil atau digabung.

## Pola UI yang ditiru

- Ringkasan BUG-42 mengikuti KartuRingkasHariIni dan acuan P88 yang disetujui.
- Pagination BUG-44 mengikuti TabelCK, DaftarInduk, dan Pagination bersama. Daftar Finance dipindahkan ke TabelCK agar sama dengan daftar Supplier.
- Tabel rinci memakai usePagingDetail yang sekarang memakai Pagination bersama.
