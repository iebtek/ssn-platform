# DEV P59 · Kelola akses

## Implementasi

- Audit di Postgres mencatat undangan baru, perubahan peran atau status, penautan pendaftar, resign, dan aktif kembali. Perubahan gagal dan simpan ulang tanpa perubahan tidak menambah baris. Pemulihan dari cabut lama menyimpan satu peristiwa Aktif kembali.
- Audit menyimpan waktu server, ID dan peran pelaku saat aksi, serta alamat yang sudah disamarkan. Owner membaca semua. HRD hanya membaca akun Crew dan peristiwa yang seluruhnya melibatkan peran Crew. Manager, Finance, Crew, dan pengunjung tanpa akun tidak mendapat riwayat. API tidak mendapat hak menulis ke tabel audit.
- Waktu masuk terakhir berasal dari Supabase Auth, ditampilkan dalam WIB. RPC mengirim ID undangan, ID karyawan terkait bila ada, alamat samar, dan waktu masuk. Tanda — berarti Auth belum punya waktu masuk untuk akun tersebut. Audit perubahan mulai tercatat setelah migrasi dipasang.
- Keputusan PM (1 A) menjalankan keputusan 119 sebagai satu akun, satu peran. Dialog menampilkan semua workspace yang otomatis mengikuti peran itu. Catatan peran ganda di peta M6 sudah usang. Skema undangan, fungsi peran saat ini, dan peta workspace dipertahankan.
- Cabut dan Aktifkan di dialog tersedia untuk undangan pengelola mandiri. Akun yang terkait Karyawan tetap memakai alur Resign dan Aktifkan kembali sesuai P21k. HRD membaca dialog Crew tanpa alat ubah peran. Data Karyawan menambah filter Peran di bilah yang sama dan memakai kolom Terakhir masuk untuk Owner dan HRD.

- [Keputusan Owner 131](referensi-review-m4/keputusan-review-m4.md) menampilkan alamat utuh pada Nama, label ⋯, dan dialog akun pengelola mandiri khusus Owner. RPC daftar dan RLS undangan membatasi alamat akun pengelola ke Owner. Dialog akun karyawan dan alamat yang disimpan di audit tetap tersamar.

## Pola UI

- Data Karyawan memakai TabelCK dan ProductFilter yang sudah ada, dengan tabel bergulir di HP dan kolom Nama serta Aksi tetap terlihat saat digeser. Menu baris akun memakai AksiBaris seperti Purchase Order.
- Dialog memakai pola Ganti peran di Data Karyawan untuk pemilih peran, kategori Dokumen untuk susunan aksi merusak, dan Atur rute untuk DialogHapus. Riwayat memakai TabelCK. Tombol Batal membuka dialog Buang perubahan ketika ada isian yang berubah.
- Tipe P59 dihasilkan dari Supabase lokal setelah sinkron dengan main. Hanya bagian hasil generator untuk tabel dan RPC P59 yang disalin agar pembaruan tipe paket paralel dapat digabung terpisah.
