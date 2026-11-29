# DEV P9t B — Konfirmasi di daftar dan Faktur Dari PO

Acuan pola daftar adalah `acuan-produksi/page.tsx`, yang membuka dialog dari pilihan baris sambil mempertahankan daftar. PO dan Faktur memakai dialog yang sama seperti detailnya di `purchase-order/isian-pembelian.tsx`. Target konfirmasi dari daftar disimpan terpisah dari dokumen yang dibuka. Hapus dan Void cukup memakai identitas baris. Final membuka dialog langsung dan memuat barang di latar. Konfirmasi aktif setelah barang lolos validasi dan, untuk Faktur, pemeriksaan Telat Input selesai. Hasil simpan memakai jalur lama dan langsung memperbarui daftar. Lihat dan Ubah tetap membuka isi dokumen.

| Menu | Aksi | Sebelum → sesudah | Lokasi |
| --- | --- | --- | --- |
| Purchase Order | Hapus, Void, Simpan Final | Buka detail sebelum konfirmasi → dialog di daftar, baris hilang atau berubah status setelah konfirmasi. | `purchase-order/pembelian.tsx:350,488,543,560` |
| Faktur Pembelian | Hapus, Void, Simpan Final | Buka detail sebelum konfirmasi → dialog di daftar, termasuk cek Telat Input pada Simpan Final. | `purchase-order/pembelian.tsx:350` dan `purchase-order/isian-pembelian.tsx:772,796` |
| Purchase Order | Cetak, Buat Faktur Pembelian | Cetak membuka konfirmasi di daftar dan menyiapkan isi cetak di latar. Buat Faktur Pembelian tetap membuka form Faktur dari PO terpilih. | `purchase-order/pembelian.tsx` dan `purchase-order/isian-pembelian.tsx` |

Kedipan Faktur berasal dari `kerja(..., ulang)` pada pemilihan sumber dan PO. Fungsi tersebut menambahkan `KerangkaMuat` di atas form selama permintaan, sehingga kartu terdorong turun. Pemilihan sumber kini hanya mengganti isian terkait. Setelah form Faktur baru atau draf manual yang akan diubah dibuka, permintaan pilihan PO Menunggu/Diproses dimulai di latar dan disimpan di cache CK yang sudah ada. Halaman daftar tidak meminta pilihan tersebut. Saat pemilihan PO menunggu barang, penanda kecil tampil di kartu Barang Diterima dan barang yang sudah tampil tetap ada hingga respons baru siap.

Skenario Faktur di `tests/p9j-kecepatan.spec.ts:9` mengikuti titik prefetch P9t. Tes memastikan daftar tidak meminta data pilihan PO dan pilihan Dari PO memakai permintaan yang sudah dimulai saat form dibuka.

## Sisa untuk PM

Integrasi tabel data spec Bagian A dan B saat keduanya masuk main.
