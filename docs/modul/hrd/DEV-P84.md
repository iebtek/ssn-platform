# DEV P84 · Revisi uji Alur 1

## 1 · Istilah Crew

- Label peran di Data Karyawan, Kelola akses, riwayat, filter, dan menu akun memakai Crew. Nama peran di database tetap `crew`.
- Tarif umum memakai Crew Outlet dan Crew CK untuk judul kolom dan label isian. Tab Per karyawan memakai nama Outlet sebagai lokasi, tanpa kolom kelompok.
- Pesan Absen dan pendaftaran Freelance menyebut Crew karena kedua alur menggunakan peran yang juga mencakup CK.

### Keputusan final Owner dan audit label

Keputusan 13 Des menggantikan penahanan sementara label. Semua kemunculan Team Outlet yang dihasilkan kode aplikasi kini memakai label berikut.

| Berkas | Label akhir | Nilai atau cakupan tersimpan |
|---|---|---|
| `apps/web/app/gaya/workspaces.ts` | `Crew` dan `Beranda Crew` | Slug `outlet` tetap dipakai. Perubahan ini tampil juga di jejak halaman, pemilih ruang kerja, halaman 404, dan ringkasan ruang kerja di Kelola akses. |
| `apps/web/app/head-office/broadcast/page.tsx` | `Semua Crew` di pemilih penerima, tabel, dan filter | Target `semua` tetap dipakai untuk cakupan penerima yang sama. |
| `apps/web/app/_hrd/onboarding-data.ts` | `Crew Outlet` untuk cakupan Dokumen dan Onboarding | Kode `team_outlet` tetap dipakai. Fungsi kelompok karyawan memisahkan CK dan Head Office, jadi cakupan ini khusus Outlet. |
| `apps/web/app/privasi/page.tsx` | `akun Crew` dan `Kembali ke Crew` | Tautan tetap mengarah ke `/outlet/`. |

Audit kode aplikasi tidak menemukan literal lama yang ditampilkan langsung dari data tersimpan. Pemetaan `team_outlet`, peran `crew`, dan sasaran `semua` tetap berlaku. Tidak ada migrasi maupun perubahan data. PRD, brief lama, arsip, dan mockup historis tetap menyimpan istilah asal sebagai catatan. Skrip pratinjau manual sekarang memeriksa judul Masuk untuk pengunjung, sesuai rute publik saat ini.

## 2 · Menu HRD

Cabang Absensi dan Gaji memakai pola buka/tutup grup sidebar yang sudah ada, termasuk laci HP. Sidebar ciut memakai submenu dari DropdownMenu bersama. Breadcrumb mengikuti U15, sehingga Finance diarahkan ke Periode gaji, entri HRD pertamanya. Pemetaan rute dan akses tetap mengikuti daftar untuk masing-masing peran. Finance hanya mendapat Periode gaji di HRD, Manager tetap tanpa Tunjangan/Penyesuaian, dan HRD tetap mendapat Seblak Berkah di grup Finance.

## 3–4 · Header penyesuaian dan Tarif umum

Header penyesuaian menyisakan tenggat TF 2. Tarif umum memakai isian Rupiah yang sama untuk setiap baris. Satuan dan keterangan pindah ke kolom Keterangan, persis seperti M6. Rumus `nominalLemburGaji` tetap menambahkan tarif harian untuk hari lembur yang disetujui dan tarif per jam sesuai jumlah menit lembur CK.

## 5 · Jam kerja

Modal mengikuti kartu informasi M4 dan tetap memakai dialog pengaturan jam yang sudah ada. Tautan Pengaturan gaji memakai konfirmasi Buang perubahan bila isian diedit. Saat simpan, `mode_lembur` diturunkan dari lokasi (00 CK per jam, Outlet per hari) dan `nominal_lembur` mengambil nominal versi pada tanggal tujuan, lalu versi yang sedang diedit, lalu 0 bila tidak ada versi. Ini mempertahankan nominal lama tanpa meminta pengguna mengisinya kembali. Rumus gaji tetap mengambil tarif dari Pengaturan gaji.

## 6 · Pemilih bulan

Omzet Majoo dan Tanggal merah memakai popup M3 bersama, dengan pemicu dan panah seperti pemilih tanggal di daftar CK. Tanggal merah tetap menawarkan 12 bulan sebelum dan sesudah bulan ini. Omzet tetap menawarkan bulan acuan, bulan hasil impor, dan bulan dengan data tersimpan. Periode gaji memakai pemicu Periode lain sesuai mockup v4. Dua pemilih di dalamnya mempertahankan rentang historis yang berbeda.

## 7 · Omzet per Outlet

Tab bergaris meniru pilihan Outlet di Jadwal. Tabel bersama mengatur kolom dan pagination, dengan halaman kembali ke awal saat bulan atau Outlet berubah. Tanggal Abaikan tetap dipakai bersama semua Outlet. Riwayat Outlet yang sudah nonaktif tetap bisa dibaca lewat kode Outlet bila tersedia pada bulan tersebut. Setelah impor, bulan dan Outlet berasal dari baris harian terbaru yang sama. Jika beberapa berkas menyertakan tanggal terbaru yang sama, Outlet dari berkas pertama di antara berkas tersebut dipilih. Pesan sukses memakai jumlah baris harian yang dikembalikan RPC, termasuk baris lama yang identik.

## 8 · Konfirmasi impor

Dialog mengikuti M1 dan memakai pola kepala, isi gulir, dan kaki dialog yang sudah dipakai Ubah jam kerja. Hitung ulang dari pembacaan bulan yang sudah diizinkan, satu permintaan per bulan yang muncul dalam berkas dalam kelompok maksimal delapan permintaan. Bandingkan transaksi dan omzet dari kunci tanggal + Outlet. Hitungan mengikuti setiap berkas yang dibaca, termasuk dua rincian terpisah untuk Outlet yang sama. Duplikat memblokir Simpan. Hasil membandingkan data saat dialog disiapkan. Jika pembacaan gagal, Simpan nonaktif. Penyimpanan memakai RPC lama, sehingga Abaikan dan tanggal di luar berkas tetap. Data hanya dikirim sebagai impor bila Simpan ditekan di dialog.

## 9 · Periode gaji

- Header, pemicu Periode lain, stepper, empat angka, kartu langkah aktif, dan tabel Temuan mengikuti layar Periode gaji v4. Tahap dan izin aksi tetap fungsi yang sama. Saat tahap TF aktif, Transfer karyawan menjadi tombol utama bagi peran dengan izin baca Transfer. HRD mendapat aksi utama Rekap gaji dan melihat status Pembayaran menunggu tanpa tautan Transfer. Tombol tahap dan tautan pada Temuan sama-sama memakai hasil peranTransfer(peran).baca. Tutup periode tetap tersedia sesuai izin yang sudah berlaku, termasuk bila periode masih pada tahap TF.
- Periode lain membuka pemilih Bulan dan Tahun yang sudah dipakai layar ini. Contoh v4 hanya menggambar pemicunya. Empat kartu angka memakai komponen ringkasan yang sudah ada, dengan ikon, nilai, dan keterangan dari data nyata.
- Total TF 1 dan statistik transfer tetap menampilkan tanda pisah ketika data yang mendasarinya belum tersedia. Temuan Banding dan Izin tetap dihitung terpisah. Pembayaran menunggu mencakup semua sebab yang dilaporkan, bukan hanya rekening kosong. Angka contoh v4 tidak dijadikan data aplikasi.
- Tabel Temuan tampil langsung. Tautan ke sumber mengikuti izin lama. Judul aksi mengikuti komponen tabel ringkasan, dengan tujuan tautan pada laptop dan ikon pada HP. Stepper tetap memakai komponen bersama yang juga dipakai Absenkan teman.

- Mockup v4 baris 1324 memakai tanggal contoh 2 Des pukul 23.59. Temuan Absen kosong dan stepper memakai tanggal dan jam WIB dari periode terpilih. Tenggat reguler tampil sebagai tanggal 2 bulan berikutnya pukul 23.59. Server menutup jalur reguler mulai tanggal 3 pukul 00.00 WIB dan masih mengizinkan banding khusus TF 2 bila penolakan terjadi sesudah tenggat sebelum periode ditutup. Hitungan Absen kosong tetap mengecualikan banding dengan status selain Ditolak.
- Mockup menyebut HRD dapat menampilkan kembali karyawan yang disembunyikan saat penutupan. Penutupan aktual menerapkan Tidak tampil untuk karyawan dalam cakupan wajib absen di luar HO sesuai data periode dan mengecualikan calon yang sudah punya kejadian absen bulan berikutnya. Form dan RPC Ubah data karyawan belum menerima perubahan Tampil di Web. Aksi Aktifkan kembali memerlukan resign. Temuan mempertahankan tautan ke Data Karyawan sesuai izin dan menjelaskan bahwa pemulihan HRD belum tersedia di layar itu. Perubahan alur pemulihan memerlukan tindak lanjut tersendiri.

## 10 · Kartu ringkasan

Buka/tutup rincian hanya berlaku selama kartu ada di layar. Kartu mengabaikan pilihan lama yang tersimpan dan tetap memberi ruang untuk panah selama memuat. Pemilihan tab terakhir tetap mengikuti aturan tab pada panduan. Pemakai komponen bersama yang tercakup: Faktur Pembelian (PO belum difakturkan dan Perlu cek harga), Log Produksi, Stok Opname, Data Karyawan, laporan CheckPoint, Maintenance, Tugas maintenance, dan Analisa kebutuhan tim di Jadwal. Kartu angka tanpa rincian tidak punya tombol lipat. Sesuai keputusan final Owner 13 Des, daftar langkah onboarding karyawan baru di Beranda Crew selalu terbuka. Panel Temuan Periode gaji tetap tampil langsung sesuai butir 9.

## 11 · Audit jarak bawah

Acuan Inventori Stok memakai bantalan dasar 16 px dari wadah aplikasi. Tabel dan pagination bersama tetap memakai bantalan yang sama. `formHalaman` dan `DuaKolom` kini hanya mengompensasi bantalan ketika bilah aksi lengket benar-benar ada. Jarak isi TabelJadwal diseragamkan ke 16 px. Tab Outlet pada Omzet mengisi tinggi area tabel agar pagination berada di dasar. Pemeriksaan sumber mencakup daftar, kartu ringkasan dan catatan terkait berikut.

| Area | Menu yang diaudit dan hasil di kode |
|---|---|
| CK · Data Utama dan Penjualan | Bahan Baku, Supplier, Pembeli, Harga Produk, Penjualan. Daftar memakai bantalan wadah; formulir yang memakai `formHalaman` kini mempertahankannya saat tanpa bilah. |
| CK · Stok dan Pembelian | Inventori Stok (acuan), Stok Opname, Stok Terbuang, Purchase Order, Faktur Pembelian termasuk Perlu cek harga. Daftar dan kartu ringkasan punya bantalan. Perapian `formHalaman` juga mencakup cek harga dan formulir pembelian. |
| CK · Produksi | Beranda, Acuan Produksi, Acuan Packing, Rencana Produksi, Log Produksi. Daftar memakai bantalan wadah. Detail Rencana dan Log melalui `DuaKolom` kehilangan bantalan ketika tidak ada bilah, kini memakai bantalan wadah. |
| Head Office · HRD, Absensi, Gaji | Data Karyawan, Onboarding, Freelance, Verifikasi pengajuan, Jadwal, Pengaturan jadwal (Jam kerja, Denda telat, Kebutuhan orang, Omzet Majoo, Butuh per hari, Tanggal merah), Dashboard HRD, Rekap absen/rincian, Periksa foto, Periode gaji/Rekap/Rincian, Tunjangan/Penyesuaian, Pengaturan gaji. Temuan utama di Pengaturan jadwal dan halaman tanpa bilah yang memakai `formHalaman`. |
| Head Office · Komunikasi dan akun | Broadcast, Dokumen, Kelola akses. Tabel memakai bantalan halaman atau dialog, atau kartu ringkasan dengan bantalan sendiri. |
| Head Office · Finance | Pembayaran Supplier, Laporan Pembayaran, Transfer karyawan (termasuk Kompensasi), Pengaturan Wallet, Seblak Berkah. Di halaman dengan bilah aktif, isi terpisah dengan jarak komponen; Pengaturan Wallet memakai kartu. |
| Head Office · Logistik dan Maintenance | CheckPoint, Ambil barang, Laporan CheckPoint, Atur rute, Maintenance, Tugas maintenance. Daftar utama memakai bantalan wadah; detail yang memakai `formHalaman` hanya menutup jarak untuk bilah aksi. |
| Crew | Beranda dan onboarding, Absen dan Freelance, Riwayat absen, Jadwal, Panduan, Pengajuan saya dan detail Perizinan/Banding/Kompensasi, Lapor kerusakan, Pengumuman, Data diri, Payslip saya. Bantalan wadah/kartu tetap berlaku. Form tanpa bilah mempertahankan ruang bawah melalui `formHalaman`. |

Halaman cetak, tampilan penuh untuk papan produksi, kamera, dan layar acuan gaya memiliki wadah khusus. Audit ini mengecek jalur komponen di sumber; hasil pengukuran per layar tercatat di QA.

### Sisa untuk PM

- PRD M0/M1 baris 14 masih memuat istilah historis. Keputusan final dan label aktif tercatat di brief P84 dan butir 1 di atas.
- Pengecualian progres onboarding selalu terlihat dicatat di butir 10. Semua pemakai yang memiliki rincian lipat sudah tercakup melalui komponen bersama.
- Audit browser dan uji manual tambahan tercatat di QA. CI cabang serta uji Owner di Staging dan di HP fisik menyusul.
