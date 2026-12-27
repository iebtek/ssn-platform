# DEV P176-A · Supplier Outlet

## Menu dan tampilan

- P176-A menambah Outlet → Data Utama → Supplier setelah Bahan Baku. Pilihan outlet di navbar mengikuti pengecualian yang sudah ada.
- Daftar mengikuti **Daftar Outlet** dengan TabelCK, ProductFilter, AksiBaris dan Pagination. Status tetap sebelum Aksi. Pada HP nama dan Aksi tetap terlihat saat tabel digeser.
- Detail mengikuti **Bahan Baku Outlet** dan form mengikuti **Supplier CK** dengan isian umum yang dipakai bersama. Batal memakai dialog Buang perubahan dari **Bahan Baku Outlet**. Bilah aksi, catatan, dan dialog penahan hapus mengikuti **Supplier CK**.
- Central Kitchen bawaan dan Finance mendapat aksi Lihat. Untuk pemasok luar, Purchasing mendapat Lihat dan Ubah. Owner/Manager mendapat tiga aksi melalui menu titik tiga sesuai aturan AksiBaris. Finance tidak memanggil fungsi rincian metode.
- Data daftar Outlet dimuat untuk sesi aktif tanpa simpanan daftar lintas sesi. Pergantian akun melepas detail dan form sebelumnya. Simpan dan hapus memberi tahu pemakai cache CK untuk membaca ulang.

## Database

- Migrasi 20261227040000 menambah empat fungsi Outlet dengan pemeriksaan peran sesi. Daftar membaca kolom umum dari public.ck_supplier. Rincian, simpan dan hapus memakai fungsi CK yang sama dengan layar CK.
- Pemasok luar memakai UUID CK dan sumber supplier_luar. Identitas tetap Central Kitchen memakai sumber dan ID internal CK, tanpa baris tambahan di ck.supplier. Kolom kontak, termin dan metode pada identitas sistem tampil sebagai tanda pisah.
- Termin, kategori yang tersedia, dan metode bayar tetap menjadi data master CK. Kategori yang dipilih dikirim sebagai ID. Aksi berhasil di Outlet mencatat waktu, aksi, UUID pemasok serta identitas dan peran sesi di outlet.riwayat_supplier. Audit tidak memuat isi metode, riwayat metode, atau salinan data pemasok.
- Fungsi hapus CK tetap menentukan penolakan dan rujukan PO/Faktur Draf. Penghapusan lunak mempertahankan referensi dokumen lama. Sambungan pemilih supplier dan penahan Draf Outlet dikerjakan di P176-B/D sesuai brief.

Bukti dan perbedaan desain dicatat di [QA P176-A](QA-P176-A.md).

## Sisa untuk PM

- Tes menu di tests/p137-menu-samping.spec.ts baris 31, 40, 47 dan 51 masih menyimpan susunan Outlet sebelum P176-A. Kasus Owner gagal pada pemeriksaan daftar menu baris 174. Menunggu konfirmasi wilayah untuk menyesuaikan ekspektasi empat peran dengan brief.
