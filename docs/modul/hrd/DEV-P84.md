# DEV P84 · Revisi uji Alur 1

## 1 · Istilah Crew

- Label peran di Data Karyawan, Kelola akses, riwayat, filter, dan menu akun memakai Crew. Nama peran di database tetap `crew`.
- Tarif umum memakai Crew Outlet dan Crew CK untuk judul kolom dan label isian. Tab Per karyawan memakai nama Outlet sebagai lokasi, tanpa kolom kelompok.
- Pesan Absen dan pendaftaran Freelance menyebut Crew karena kedua alur menggunakan peran yang juga mencakup CK.

### Audit Team Outlet

| Berkas | Teks yang menunggu keputusan Owner |
|---|---|
| `apps/web/app/gaya/workspaces.ts` | `Team Outlet` (nama ruang kerja), `Beranda Team Outlet` |
| `apps/web/app/head-office/broadcast/page.tsx` | `Semua Team Outlet` (sasaran pengumuman) |
| `apps/web/app/_hrd/onboarding-data.ts` | `Team Outlet` (cakupan dokumen/onboarding, juga ditampilkan melalui `_hrd/pengaturan-dokumen.tsx`) |
| `apps/web/app/privasi/page.tsx` | `memproses permintaan akun Team Outlet`, `Kembali ke Team Outlet` (ruang kerja) |

Pemakaian nama ruang kerja juga diperiksa di tes gaya, privasi, menu, dan Jadwal, serta skrip `tests/pratinjau-area.mjs`. Pemakaian cakupan dokumen tetap diuji di `tests/p24-sumber-dokumen.spec.ts`, dan daftar ruang kerja di `tests/p59-kelola-akses.spec.ts`. Acuan historis di brief, PRD, arsip, mockup, serta deskripsi tes SQL dan komentar migrasi tetap mengikuti konteks dokumennya.

## 2 · Menu HRD

Cabang Absensi dan Gaji memakai pola buka/tutup grup sidebar yang sudah ada, termasuk laci HP. Sidebar ciut memakai submenu dari DropdownMenu bersama. Breadcrumb mengikuti U15, sehingga Finance diarahkan ke Periode gaji, entri HRD pertamanya. Pemetaan rute dan akses tetap mengikuti daftar untuk masing-masing peran. Finance hanya mendapat Periode gaji di HRD, Manager tetap tanpa Tunjangan/Penyesuaian, dan HRD tetap mendapat Seblak Berkah di grup Finance.

## 3–4 · Header penyesuaian dan Tarif umum

Header penyesuaian menyisakan tenggat TF 2. Tarif umum memakai isian Rupiah yang sama untuk setiap baris. Satuan dan keterangan pindah ke kolom Keterangan, persis seperti M6. Rumus `nominalLemburGaji` tetap menambahkan tarif harian untuk hari lembur yang disetujui dan tarif per jam sesuai jumlah menit lembur CK.

## 5 · Jam kerja

Modal mengikuti kartu informasi M4 dan tetap memakai dialog pengaturan jam yang sudah ada. Tautan Pengaturan gaji memakai konfirmasi Buang perubahan bila isian diedit. Saat simpan, `mode_lembur` diturunkan dari lokasi (00 CK per jam, Outlet per hari) dan `nominal_lembur` mengambil nominal versi pada tanggal tujuan, lalu versi yang sedang diedit, lalu 0 bila tidak ada versi. Ini mempertahankan nominal lama tanpa meminta pengguna mengisinya kembali. Rumus gaji tetap mengambil tarif dari Pengaturan gaji.

## 6 · Pemilih bulan

Omzet Majoo dan Tanggal merah memakai popup M3 bersama, dengan pemicu dan panah seperti pemilih tanggal di daftar CK. Tanggal merah tetap menawarkan 12 bulan sebelum dan sesudah bulan ini. Omzet tetap menawarkan bulan acuan, bulan hasil impor, dan bulan dengan data tersimpan. Periode gaji memakai pemicu Periode lain sesuai mockup v4. Dua pemilih di dalamnya mempertahankan rentang historis yang berbeda.

## 7 · Omzet per Outlet

Tab bergaris meniru pilihan Outlet di Jadwal. Tabel bersama mengatur kolom dan pagination, dengan halaman kembali ke awal saat bulan atau Outlet berubah. Tanggal Abaikan tetap dipakai bersama semua Outlet. Riwayat Outlet yang sudah nonaktif tetap bisa dibaca lewat kode Outlet bila tersedia pada bulan tersebut.

## 8 · Konfirmasi impor

Dialog mengikuti M1 dan memakai pola kepala, isi gulir, dan kaki dialog yang sudah dipakai Ubah jam kerja. Hitung ulang dari pembacaan bulan yang sudah diizinkan, satu permintaan per bulan yang muncul dalam berkas dalam kelompok maksimal delapan permintaan. Bandingkan transaksi dan omzet dari kunci tanggal + Outlet. Hasil membandingkan data saat dialog disiapkan. Jika pembacaan gagal, Simpan nonaktif. Penyimpanan memakai RPC lama, sehingga Abaikan dan tanggal di luar berkas tetap. Data hanya dikirim sebagai impor bila Simpan ditekan di dialog.

## 9 · Periode gaji

- Header, pemicu Periode lain, stepper, empat angka, kartu langkah aktif, dan tabel Temuan mengikuti layar Periode gaji v4. Tahap dan izin aksi tetap fungsi yang sama. Saat tahap TF aktif, Transfer karyawan menjadi tombol utama. Tutup periode tetap tersedia sesuai izin yang sudah berlaku, termasuk bila periode masih pada tahap TF.
- Periode lain membuka pemilih Bulan dan Tahun yang sudah dipakai layar ini. Contoh v4 hanya menggambar pemicunya. Empat kartu angka memakai komponen ringkasan yang sudah ada, dengan ikon, nilai, dan keterangan dari data nyata.
- Total TF 1 dan statistik transfer tetap menampilkan tanda pisah ketika data yang mendasarinya belum tersedia. Temuan Banding dan Izin tetap dihitung terpisah. Pembayaran menunggu mencakup semua sebab yang dilaporkan, bukan hanya rekening kosong. Angka contoh v4 tidak dijadikan data aplikasi.
- Tabel Temuan tampil langsung. Tautan ke sumber mengikuti izin lama. Judul aksi mengikuti komponen tabel ringkasan, dengan tujuan tautan pada laptop dan ikon pada HP. Stepper tetap memakai komponen bersama yang juga dipakai Absenkan teman.

## 10 · Kartu ringkasan

Buka/tutup rincian hanya berlaku selama kartu ada di layar. Kartu mengabaikan pilihan lama yang tersimpan dan tetap memberi ruang untuk panah selama memuat. Pemilihan tab terakhir tetap mengikuti aturan tab pada panduan. Pemakai komponen bersama yang tercakup: Faktur Pembelian (PO belum difakturkan dan Perlu cek harga), Log Produksi, Stok Opname, Data Karyawan, laporan CheckPoint, Maintenance, Tugas maintenance, dan Analisa kebutuhan tim di Jadwal. Kartu angka tanpa rincian tidak punya tombol lipat. Sesuai keputusan PM, daftar langkah Progres onboarding tetap terbuka sampai Owner memutuskan lain, dan panel Temuan Periode gaji selalu terlihat.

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
| Team Outlet | Beranda dan onboarding, Absen dan Freelance, Riwayat absen, Jadwal, Panduan, Pengajuan saya dan detail Perizinan/Banding/Kompensasi, Lapor kerusakan, Pengumuman, Data diri, Payslip saya. Bantalan wadah/kartu tetap berlaku. Form tanpa bilah mempertahankan ruang bawah melalui `formHalaman`. |

Halaman cetak, tampilan penuh untuk papan produksi, kamera, dan layar acuan gaya memiliki wadah khusus. Audit ini mengecek jalur komponen di sumber; hasil pengukuran per layar tercatat di QA.

### Sisa untuk PM

- Keputusan Owner tentang nama ruang kerja dan Beranda, sasaran Broadcast, serta cakupan Dokumen/Onboarding menunggu daftar pada butir 1. PRD M0/M1 baris 14 masih menyebut nama peran lama; perubahan PRD milik PM.
- Pengecualian progres onboarding selalu terlihat dicatat di butir 10. Semua pemakai yang memiliki rincian lipat sudah tercakup melalui komponen bersama.
- Audit browser dan uji manual tambahan tercatat di QA. CI cabang serta uji Owner di Staging dan di HP fisik menyusul.
