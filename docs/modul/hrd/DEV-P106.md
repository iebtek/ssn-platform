# P106 · Freelance Outlet dan Komponen Gaji

## 1. Pendaftaran Freelance

- Halaman Outlet memakai formulir, aksi tabel kosong, dan langkah selfie yang sama untuk Crew dan Owner tertaut. Pesan penolakan mencerminkan syarat akses baru. Acuan layar dari P51 dan alur pintasan dari P104.
- Migrasi `20261221010604_hrd_owner_daftar_freelance.sql` menyalin fungsi daftar P105 dan mengganti pemeriksaan pelaku dengan helper shift P104. Fungsi menyimpan pelaku dan Outlet dari sesi. Pendaftaran mengarahkan pengguna ke langkah masuk. Shift dibuat setelah kiriman absen tersendiri.
- Akses Outlet untuk Crew dan Owner mengikuti Outlet aktif non-HO. Manager dan HRD tetap mengakses Absen pribadi serta Freelance kantor pusat sesuai haknya. Tes P51, P97, dan P105 memeriksa akses, sesi, duplikasi, validasi nama serta pencatatan shift.

## 2. Draf dan alamat Komponen Gaji

- Acuan P101 untuk tab bergaris, isi halaman, tabel, filter, dan bilah bawah. `Tabs` dan `TabelCK` dipakai seperti semula. Panel tersembunyi menyimpan state React dengan `Activity`. Bilah aksi dan dialog hanya dirender pada panel aktif.
- Pemilih Tarif umum dan Per karyawan memakai `sub=umum` dan `sub=karyawan`. Kembali atau Maju menampilkan sub-tab dalam alamat. Navigasi dari Seblak kembali ke sub-tab Tarif terakhir. Alamat lama meneruskan nilai sub-tab yang valid. Alamat kosong atau nilai lain membuka Tarif umum.
- Klik sub-tab memakai konfirmasi yang sudah ada sebelum melepas draf dan mereset filter tab yang ditinggal. Kembali/Maju serta perpindahan tab atas menyimpan draf pada halaman yang sama. Simpan dan Batal mengakhiri draf melalui alur yang sudah ada.
- Pergantian akun atau peran membuat panel baru. Periode data menjadi bagian kunci editor. Kembali ke tab memuat kembali periode dan server tetap menolak periode yang sudah lewat. Penyiapan bulan Seblak berjalan dari tindakan Pengaturan, memilih bulan depan, atau mencoba lagi, sesuai pilihan pengguna.
- Owner dan HRD dapat menyunting tarif. Manager membacanya dan tetap memakai Pengaturan Seblak sesuai P101. Finance memperoleh daftar terkait di Transfer karyawan. Tes mencakup peran, alamat lama, riwayat, satu kiriman simpan, pergantian periode dan sesi.

## Revisi peninjau kedua

- Pengaturan Seblak menyimpan revisi, nominal, kuota, dan pengaturan Outlet saat edit dimulai. Jika penyunting lain sudah menyimpan, editor memberi tahu bahwa pengaturan sudah berubah, mempertahankan isian, dan mengunci Simpan hingga pengguna membatalkan draf. RPC tetap memeriksa revisi awal bila data berubah setelah pembacaan terakhir.
- Tarif umum mempertahankan revisi tarif awal. Per karyawan mempertahankan revisi tiap baris yang diedit. Simpan terkunci jika revisi berubah atau karyawan keluar dari cakupan periode. Batal membuka kembali nilai terbaru dan alur konfirmasi tetap memakai dialog yang ada.
- Pembacaan ulang berjalan di luar panel `Activity` melalui `komponen-gaji/muat-panel.ts`. Data terakhir pada cakupan yang sama menjaga editor saat server gagal sementara. Simpan terkunci selama pembacaan berlangsung atau gagal. Coba lagi memeriksa data tanpa melepas draf. Kotak galat dengan aksi Coba lagi mengikuti pola Verifikasi Pengajuan.
- Penolakan akses melepas editor. Akun, peran, izin ubah, dan periode menentukan kapan editor harus memakai state baru. RPC dan RLS tetap memeriksa hak akses dan revisi di server.

## Revisi lanjutan · buka ulang Pengaturan Seblak

- Tombol Pengaturan selalu membaca ulang bulan yang dipilih, termasuk setelah Batal → Buang pada bulan yang sama. Editor mengunci isian dan Simpan sampai hasil pembacaan terbaru siap.
- Saat pengaturan sudah tersedia, pembukaan itu memakai pembacaan saja. Penyiapan bulan tetap dipakai saat pengaturan belum ada. Draf yang ditolak server tetap bisa dilihat sampai pengguna memilih Buang.
