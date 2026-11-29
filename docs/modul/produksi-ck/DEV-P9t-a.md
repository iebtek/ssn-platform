# DEV P9t A · Konfirmasi dari daftar CK

Aksi baris mengikuti pola Acuan Produksi. Tombol menyimpan sasaran dialog tanpa mengganti layar. Konfirmasi Penjualan memakai markup yang sama di daftar dan detail. Cetak dari daftar menyiapkan nota yang dipilih untuk dialog cetak browser. Opname dan Terbuang memakai ulang `KonfirmasiStok` yang dipindah dari detail. Kedua daftar mempertahankan tabel saat menyegarkan hasil. Final membaca data draf di latar, menahan tombol konfirmasi selama membaca dan menampilkan galat dengan Coba lagi bila pembacaan gagal. Terbuang masih memeriksa Telat Input serta foto wajib.

| Menu | Aksi yang diaudit | Sebelum → sesudah | Berkas |
| --- | --- | --- | --- |
| Penjualan | Hapus, Simpan Final, Void, Cetak, Lihat, Ubah | Empat konfirmasi membuka detail → dialog di daftar. Lihat/Ubah tetap membuka dokumen. | [page.tsx](../../../apps/web/app/central-kitchen/penjualan-ke-outlet/page.tsx#L265) |
| Stok Opname | Hapus, Simpan Final, Void, Lihat, Ubah | Konfirmasi membuka detail → dialog di daftar. Lihat/Ubah tetap membuka dokumen. | [layar.tsx](../../../apps/web/app/central-kitchen/stok-opname/layar.tsx#L157) |
| Stok Terbuang | Hapus, Simpan Final, Void, Lihat, Ubah | Konfirmasi membuka detail → dialog di daftar. Lihat/Ubah tetap membuka dokumen. | [layar.tsx](../../../apps/web/app/central-kitchen/stok-opname/layar.tsx#L157) |
| Acuan Produksi | Hapus produk tanpa versi, Lihat, Ubah | Dialog Hapus di daftar → tetap. | [page.tsx](../../../apps/web/app/central-kitchen/acuan-produksi/page.tsx#L149) |
| Acuan Packing | Lihat, Ubah | Hapus dan Cetak tersedia setelah membuka dokumen → tetap. | [page.tsx](../../../apps/web/app/central-kitchen/acuan-packing/page.tsx#L151) |
| Log Produksi | Catat hasil masak, Lihat | Aksi daftar membuka alur pencatatan atau detail → tetap. | [page.tsx](../../../apps/web/app/central-kitchen/log-produksi/page.tsx#L69) |
| Rencana Produksi | Lihat | Aksi daftar membuka detail → tetap. | [page.tsx](../../../apps/web/app/central-kitchen/rencana-produksi/page.tsx#L86) |
| Bahan Baku | Hapus, Ubah | Hapus sudah membuka dialog di daftar → tetap. | [page.tsx](../../../apps/web/app/central-kitchen/bahan-baku/page.tsx#L63), [induk.tsx](../../../apps/web/app/central-kitchen/_bersama/induk.tsx#L323) |
| Supplier | Hapus, Ubah | Hapus sudah membuka dialog di daftar → tetap. | [page.tsx](../../../apps/web/app/central-kitchen/supplier/page.tsx#L97), [induk.tsx](../../../apps/web/app/central-kitchen/_bersama/induk.tsx#L323) |
| Pembeli | Hapus, Ubah | Hapus sudah membuka dialog di daftar → tetap. | [page.tsx](../../../apps/web/app/central-kitchen/data-pembeli/page.tsx#L103), [induk.tsx](../../../apps/web/app/central-kitchen/_bersama/induk.tsx#L323) |
| Harga Produk | Isian harga dan Simpan dari bilah bawah | Tidak ada konfirmasi dari aksi baris → tetap. | [page.tsx](../../../apps/web/app/central-kitchen/harga-produk/page.tsx#L33) |
| Inventori Stok | Buka Detail Stok dan tautan dokumen | Daftar dan detail bersifat baca saja → tetap. | [page.tsx](../../../apps/web/app/central-kitchen/inventori-stok/page.tsx) |
| Beranda CK | Tautan menu dan tugas | Tidak ada konfirmasi dari aksi baris → tetap. | [page.tsx](../../../apps/web/app/central-kitchen/page.tsx) |
| Contoh Komponen CK | Buka contoh faktur | Simpan dan Void berada di form contoh → tetap. | [page.tsx](../../../apps/web/app/central-kitchen/contoh-komponen/page.tsx#L85) |

## Sisa untuk PM

- Bagian B menangani Purchase Order, Faktur Pembelian, dan kedipan Dari PO. Bagian A tidak membutuhkan perubahan komponen bersama di `_bersama/`.
- Kasus bagian A berada di `tests/p9t-konfirmasi-di-daftar-a.spec.ts` selama bagian B mengerjakan `tests/p9t-konfirmasi-di-daftar.spec.ts`. Satukan kasus ke spec bagian B saat integrasi setelah berkas itu ada di `main`.
