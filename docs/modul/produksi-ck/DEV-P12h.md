# DEV P12h — Tombol aksi Central Kitchen

Peta ikon, gaya Void/Hapus dan bilah bawah dua kolom berada di `_bersama/tombol-aksi.tsx`. Tata letak mengambil acuan Detail-HP dan Detail-Laptop Penjualan. Border dan teks Void/Hapus mengambil token dari tombol Void Log lama. Komponen bilah memakai tinggi minimum HP yang sudah dipakai bilah Penjualan dan Pembelian.

| Layar | Perubahan |
| --- | --- |
| Purchase Order dan Faktur Pembelian | Satu bilah detail dengan aksi utama di kanan. Pembelian berbagi komponen daftar dan detail. Pada PO Void, ikon Lihat tetap langsung dan menu terpisah berisi Cetak dan Kirim ke WA bila Cetak tersedia. |
| Penjualan | Cetak dan Kirim ke WA pindah ke bilah bawah. Menu Final di daftar membuka dialog WA setelah rincian Nota selesai dibaca. |
| Stok Opname dan Stok Terbuang | Satu pola bilah termasuk saat mengubah draf. Menu daftar memakai ikon dari peta bersama. Sesuai jawaban PM, Stok Terbuang dan Penjualan Void tidak mendapat Cetak. Void tunggal berada di kiri. |
| Log Produksi dan Rencana Produksi | Tombol sesuai tahap di bilah bawah. Rencana memakai pemicu WhatsApp terpisah di detail dan mempertahankan akses daftar yang sudah ada. |
| Acuan Produksi dan Acuan Packing | Tombol detail dan pratinjau Cetak memakai peta ikon. Cetak Acuan Packing mengikuti bilah bawah saat melihat; tombol Hapus di edit hanya untuk dokumen tersimpan dan peran yang memiliki hak Hapus. |
| Bahan Baku, Supplier, Pembeli dan Harga Produk | Batal dan Simpan memakai pola bersama. Import dan Kolom menggunakan ikon bersama. Nama aksi tambah data induk tetap menyebut objeknya. |

Dialog WhatsApp dan data PDF memakai sumber yang sama dari daftar dan detail. P12f tetap memilih Nota A4 saat dialog Cetak dibuka. Tombol Batal pada mode edit dokumen memakai jalur kembali ke daftar atau memuat ulang detail tersimpan. `_bersama/dokumen.tsx` masih dirujuk oleh Contoh Komponen. Tidak ada perubahan database atau kebijakan akses.

## Tambahan angka bilah

`AngkaBilah` memakai tipografi Total PO/Faktur. Label 14 px di HP dan 16 px mulai breakpoint desktop. Nilai memakai `output`, cetak tebal, digit tabular, dan ukuran 20/24 px. Pemakai mencakup Penjualan, Pembelian, Opname/Terbuang, DuaKolom untuk Log/Rencana dan kedua Acuan, Harga Produk, Bahan Baku, serta Contoh Komponen. Supplier dan Pembeli memakai gaya label yang sama karena tidak memiliki hitungan. Ringkasan DuaKolom tetap berada di kartu samping pada kontainer lebar, dan peraga tetap menyembunyikan harga bila akses ditolak.
