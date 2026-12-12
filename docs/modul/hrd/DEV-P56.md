# DEV P56 · Seblak Berkah

## Alur

- Buka Head Office › Finance › Seblak Berkah. Bulan berjalan tampil saat dibuka. Daftar bisa disaring menurut nama, Outlet, kelayakan, dan voucher. HRD, Owner, Manager, dan Finance bisa membuka Pengaturan dan mencatat review. Aksi koreksi alpa khusus HRD.
- Pengelola bisa memilih bulan berikutnya untuk membuat salinan sekali. Nominal, jumlah voucher, aplikasi, dan saklar Outlet bisa disunting. Pilihan aplikasi menentukan e-wallet. Bonus checkpoint membutuhkan Dapat Seblak Berkah.
- Pemilih bulan lalu membuka tab Penerima dan Status outlet. Penerima memuat hasil per voucher, status pembayaran, dan catatan tindakan HRD. Status outlet menampilkan pengaturan terakhir untuk bulan tersebut.

## Aturan dan data

- `packages/domain/src/hrd/seblak-berkah.ts` memuat rumus tanggal, jendela, masa kerja, review, dan kelayakan. Migrasi `20261215005600` menerapkan aturan pada server. Keduanya mempunyai tes.
- Alpa memakai jadwal terbit P49 sesuai Outlet dan tanggal, kejadian P46, serta pengecualian izin M2 dan banding efektif P47. Keluar dinilai pada tanggal voucher. Kejadian di tanggal keluar masih termasuk saat membaca jadwal. CK memakai jadwal terbit. Pengganti Outlet menghitung karyawan yang hadir di luar jadwal dan shift freelance P51 yang sudah disetujui.
- Migrasi `20261215005603` memastikan server mengunci nominal, tanggal, dan hasil voucher yang jatuh tempo setelah pengaturan Outlet tersedia. Jadwal basis data berjalan setiap jam untuk menyiapkan bulan berjalan dari bulan sebelumnya yang sudah diatur, lalu mengunci voucher yang jatuh tempo. Bulan pertama menunggu penyimpanan Outlet. Pengelola bisa menyimpan semua saklar mati sebagai pilihan yang sah. Simpan pertama pada bulan berjalan juga memproses voucher yang tanggalnya sudah lewat. Hasil yang sudah terkunci tetap tersimpan. Perubahan pengaturan menggunakan nomor revisi untuk mencegah tab lain menimpa edit. Koreksi HRD membukukan alasan, tanggal, pelaku dan waktu. Hasil belum dibayar dihitung dari kejadian tersimpan dan syarat kelayakan yang sudah dinilai. Riwayat dan absen sumber hanya baca melalui Seblak Berkah.
- P55 membaca `hrd.berkah_bonus_checkpoint(outlet, bulan)`. P57 membaca `hrd.berkah_siap_bayar` di server. ID hasil tetap sama untuk voucher tersebut. P57 perlu mengunci baris `hrd.berkah_hasil`, memeriksa ulang syarat bayar, lalu mencatat `dibayar_pada` dalam transaksi pembayaran. Tujuan dipilih dari kolom e-wallet terkait di data privat. Layar hanya menerima nama e-wallet dan kelengkapan tujuan. Pelaksanaan transfer dan Wallet ada di P57.

## Keputusan Owner 12 Des

2. HRD, Owner, Manager, dan Finance dapat mencatat review Sudah atau Belum pada voucher bulan berjalan yang sudah dibayar. Catatan server menyimpan perubahan, waktu, dan akun pencatat. Review Belum memblokir voucher berikutnya.
3. Kandidat dengan alpa berstatus Perlu dicek ditahan sampai HRD mengonfirmasi atau membatalkan kejadian dengan alasan. Hanya shift freelance yang sudah disetujui dihitung sebagai pengganti.
4. Keempat peran dapat menyiapkan salinan dan mengubah pengaturan. Migrasi `20261215005601` membuka akses lewat fungsi server. Tabel pengaturan dan audit memakai RLS privat. Keputusan nomor 70 tetap berlaku untuk pembatalan alpa oleh HRD.

## Jadwal voucher · Keputusan Owner 12 Des

- Kuota maksimal dua voucher per bulan dengan jadwal tetap Jumat ke-2 dan Jumat ke-4. Isian pengaturan hanya memilih jumlah voucher.
- Jika jumlahnya satu, voucher jatuh pada Jumat ke-2 sesuai anggapan PM.
- Migrasi `20261215005602` membawa jumlah voucher dari konfigurasi sebelumnya. Tanggal yang sudah dikunci tetap tersimpan. Server menolak kuota selain satu atau dua serta permintaan dari versi lama yang memilih Jumat lain.

## Ukur beban hitung

Snapshot Master HR lokal berisi 132 catatan berkode, 33 karyawan aktif, dan 27 di antaranya wajib absen. Aktif dihitung dari status Tampil dan tanggal keluar efektif per 13 Desember. Pengukuran Supabase jalur 3 memakai data fiktif dengan jumlah yang sama, tujuh Outlet, dan 2.604 kejadian masuk/pulang. Skenarionya mencakup dua voucher mendatang, voucher kedua dengan jendela 27 hari sejak voucher bulan sebelumnya, dan penguncian dua voucher. Setiap skenario baca diulang lima kali. Angka di bawah mengukur waktu database dan pembentukan respons JSON.

| Skenario | Sebelum | Sesudah |
|---|---:|---:|
| Baca dua voucher mendatang | 624–677 ms | 689–808 ms |
| Baca voucher kedua, jendela 27 hari | 672–700 ms | 696–1.127 ms |
| Kunci dua voucher, satu kali | 1.227 ms | 988 ms |

Semua pengukuran lokal di bawah ambang 2 detik. Perhitungan kejadian tetap per voucher.

## Keputusan Owner · review dan kehadiran

1. Review voucher tetap bisa dicatat hanya untuk voucher yang sudah dibayar di bulan berjalan. Akses dan fungsi `hrd_berkah_catat_review` mengikuti aturan sebelumnya.
2. Karyawan terjadwal dengan absen masuk dan pulang lengkap tetap hadir untuk voucher saat pemeriksaan belum selesai. Tanda Perlu dicek karena GPS gagal, masuk setelah pukul 20.00, atau rentang kerja lebih dari 12 jam tetap terlihat di riwayat absen. Tanda itu sendiri tidak membuat alpa atau menahan voucher. Migrasi `20261215005604` mempertahankan perlakuan penolakan, absen tidak lengkap, dan hitungan pengganti. Hasil voucher yang sudah terkunci tetap menjadi riwayat.

## Acuan layar

- Daftar meniru Freelance untuk tabel bersama, status, filter, dan ikon aksi.
- Pengaturan meniru wadah formulir Pengaturan gaji agar bilah menempel di dasar kartu, beserta bilah Simpan dan konfirmasi Buang perubahan, serta pola saklar Pengaturan jadwal dan pilihan bersegmen dari dialog pola Jadwal.
- Riwayat memakai tab garis bawah dan filter di atas tab seperti Pengaturan gaji. Dialog koreksi mengikuti dialog keputusan Freelance.
- Bukti 360 px dan 1280 px ada di `qa-screenshot/p56/`.

## Uji Owner di HP

1. Masuk sebagai HRD, buka Finance › Seblak Berkah, lalu pilih Pengaturan. Pada Outlet fiktif, matikan Dapat Seblak Berkah. Cek Bonus checkpoint ikut mati dan terkunci. Geser tabel untuk melihat Aplikasi dan E-wallet.
2. Pilih bulan depan. Cek asal salinan, pilih satu voucher, dan cek keterangan Jumat ke-2. Tekan Simpan lalu buka kembali bulan itu untuk memastikan jumlahnya tersimpan.
3. Pilih bulan lalu. Periksa tab Penerima serta Status outlet. Saklar dan riwayat hanya bisa dibaca.
4. Kembali ke bulan berjalan. Pada alpa fiktif, buka aksi baris, cek tanggal dan voucher terdampak, isi alasan, lalu batalkan. Cek kelayakan dari hasil terbaru.

## Sisa untuk PM

- Uji perangkat Owner, data historis, jadwal pemeriksaan P48 setelah digabung, dan integrasi pembayaran P57 mengikuti kesiapan paket masing-masing.
