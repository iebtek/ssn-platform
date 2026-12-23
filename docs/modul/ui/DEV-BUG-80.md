# DEV-BUG-80

## Hasil

- DialogHapus memakai wadahKeputusan, kepalaKeputusan, isiKeputusan, dan kakiKeputusan.
- Keadaan bisa dihapus menampilkan judul jenis, dl identitas, akibat, Batal, dan aksi merah.
- Keadaan ditolak menampilkan judul penolakan, dl identitas, kotak Masih dipakai, tautan pemakaian, dan Tutup.
- Popup induk memulihkan fokus ke pemicu langsung atau tombol Lainnya. Hook memakai pengunci sinkron agar konfirmasi berulang hanya mengirim satu permintaan.
- Bahan Baku dan Supplier mendapat Hapus pada BilahAksi detail untuk Owner dan Manager. RPC memakai ck_hapus_bahan dan ck_hapus_supplier yang sama dengan daftar.
- Design Hub memuat bagian Popup Hapus dan tautan mockup BUG-80.

## Pola yang ditiru

- Struktur popup mengikuti bagian dialog-keputusan dan tutup-popup di Design Hub.
- Bilah detail mengikuti pola BilahAksi pada Acuan Packing. Hapus ditempatkan sebelum Batal dan Simpan.
- Sebelum koreksi, daftar dan detail menggandakan alur hapus dan markup alasan. Sekarang useHapusInduk di _bersama/induk.tsx melayani ketiganya, dari identitas hingga RPC, IsiPemakaian, PesanInduk, dan pesan sukses. Untuk Data Pembeli, identitasnya Nama dan Kota.
- Akses akun memakai nama yang tersedia dari baris karyawan terkait. Jika nama kosong, popup hanya menampilkan Akun yang disamarkan.

## Pemeriksaan

- Bukti tes dan perbandingan mockup tercatat di [QA-BUG-80](QA-BUG-80.md).
