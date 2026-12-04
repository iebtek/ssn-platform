# DEV P14u — Maskot dan Management

Maskot 192×192 di `apps/web/public/brand/maskot.png` disalin dari gambar bersih acuan PM. Favicon dan sidebar laptop yang diciutkan memakai berkas tersebut. Masuk dan sidebar terbuka memakai logo lengkap 920×470 dengan ukuran tampilan asal.

Label `Management` berasal dari `labelPeran.owner`. Pemakainya mencakup menu akun, undangan, daftar Pengguna, dan nama peran pada cetakan PO, Faktur Pembelian, Penjualan, serta Acuan Produksi. Teks Masuk, Kebijakan Privasi, akses Pengguna, dan pesan harga Penjualan juga diperbarui. Peran internal `owner`, kode galat `OWNER_TERAKHIR`, dan izin tiap peran tetap berlaku. Penjualan menerjemahkan pesan server lama yang dikenal selama migrasi belum diterapkan.

Migrasi `20261204000200_ck_label_management.sql` mendefinisikan ulang `ck.periksa_purchasing`, `ck.simpan_bahan`, dan `ck.tulis_penjualan`. Definisi baru dibandingkan dengan `20261203000900_akses_peran_purchasing.sql`. Hasil perbandingan menunjukkan empat penggantian label pada pesan dan penggunaan `CREATE OR REPLACE` untuk fungsi yang sudah ada. Nomor `00200` menghindari bentrok dengan migrasi Faktur Nota P14b.

## Sisa untuk PM

Brief menyebut maskot pada panel merah Masuk. Cabang ini memakai logo lengkap pada Masuk (`apps/web/app/masuk/page.tsx:47`) dan sidebar terbuka (`apps/web/app/gaya/navigation.tsx:97`). Titik terang juga terlihat pada logo lengkap saat gambar diperbesar. Acuan bersih yang tersedia adalah maskot 192×192. Perubahan logo lengkap membutuhkan konfirmasi terpisah.
