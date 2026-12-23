# DEV-BUG-80

## Hasil

- DialogHapus memakai wadahKeputusan, kepalaKeputusan, isiKeputusan, dan kakiKeputusan.
- Keadaan bisa dihapus menampilkan judul jenis, dl identitas, akibat, Batal, dan aksi merah.
- Keadaan ditolak menampilkan judul penolakan, dl identitas, kotak Masih dipakai, tautan pemakaian, dan Tutup.
- DialogHapus menangkap pemicu sebelum menu ditutup dan memulihkan fokus ke tombol langsung atau tombol menu Aksi/Lainnya. Dialog menautkan deskripsi ke alasan penolakan dan jalan keluar, dengan pengumuman sopan untuk pembaca layar. Pengunci sinkron mencegah konfirmasi ganda.
- Bahan Baku dan Supplier mendapat Hapus pada BilahAksi detail untuk Owner dan Manager. RPC memakai ck_hapus_bahan dan ck_hapus_supplier yang sama dengan daftar.
- Design Hub memuat bagian Popup Hapus dan tautan mockup BUG-80.

## Pola yang ditiru

- Struktur popup mengikuti bagian dialog-keputusan dan tutup-popup di Design Hub.
- Bilah detail mengikuti pola BilahAksi pada Acuan Packing. Hapus ditempatkan sebelum Batal dan Simpan.
- Sebelum koreksi, daftar dan detail menggandakan alur hapus dan markup alasan. Sekarang useHapusInduk di _bersama/induk.tsx melayani ketiganya, dari identitas hingga RPC, IsiPemakaian, PesanInduk, dan pesan sukses. Untuk Data Pembeli, identitasnya Nama dan Kota.
- Cabut akses memakai nama yang tersedia dari baris karyawan terkait. Baris tambahan **Akun** menampilkan alamat tersamar. Jika nama kosong, hanya baris Akun yang tampil.
- useHapusInduk mengenali penolakan Pembeli dari pesan server yang sudah ada. Acuan Packing dan Atur Kategori tetap membuka popup ketika permintaan gagal dan mengosongkan pesan saat dicoba lagi atau dibuka ulang. Identitas Acuan Packing memakai nama tersimpan. Acuan Produksi mengosongkan pesan galat saat konfirmasi dimulai.
- Sesuai keputusan Orchestrator, draf PO, Faktur, Opname, Terbuang, dan Nota Penjualan tetap menutup popup sebelum permintaan dikirim dan menampilkan galat di halaman. Alur lama ini menyatu dengan Void/Final yang berada di luar lingkup BUG-80.

## Pemeriksaan

- Bukti tes dan perbandingan mockup tercatat di [QA-BUG-80](QA-BUG-80.md).

## Koreksi 3 (tampilan)

- Pembungkus deskripsi DialogHapus memakai space-y-3 (bukan contents). Kotak penyebab diberi text-foreground, jalan keluar tetap muted, jarak ke kotak 12 px. aria-live dan deskripsi tidak berubah.
- Jarak 12 px kalimat akibat ke kotak galat datang dari space-y-3 pada isiKeputusan, berlaku untuk semua pemakai DialogHapus.
- Acuan Packing memakai label bawaan "Ya, hapus". Label lain (Hapus produk, Hapus draf, Cabut akses, Hapus) diperiksa pada 360 px dan tidak mepet.
- Tes yang mencari tombol "Hapus Acuan Packing" disesuaikan (bug-80, p8a, p8h1, p9k, p11c). Tes bug-80 yang lambat dipecah per menu dan peran agar berjalan paralel.
