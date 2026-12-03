# DEV P14a — Peran Purchasing

- Migrasi `20261203000800` menambah nilai enum. Migrasi `20261203000900` memakai nilai tersebut setelah transaksi pertama selesai. Profil, undangan, dan dokumen lama tidak diisi ulang.
- Purchasing mewarisi akses Inventory ke Central Kitchen, baca harga, dan alur CK. Pemeriksaan hapus data induk dan ubah harga jual tetap mengikuti batas Inventory. Halaman Acuan Packing juga mengenali Purchasing untuk simpan dan ubah.
- RPC PO memeriksa peran sebelum membaca argumen. Simpan, hapus Draf, Void, dan izin membuka dialog Kirim ke WA memerlukan Owner, Manager, atau Purchasing. Daftar dan detail PO tetap dapat dibaca, dicetak, dan dijadikan Faktur oleh Inventory. Untuk Faktur, pembatasan baru hanya pada Void.
- Harga beli satuan yang tidak disertakan dalam kiriman Inventory dipertahankan dari database di dalam transaksi yang sama. Perubahan nilai, pengosongan eksplisit, dan penghapusan atau penggantian nama satuan berharga ditolak. Harga masih dibaca di tabel dan seluruh isian harga Faktur tetap dapat diedit.
- Teks peran berasal dari peta label bersama yang dipakai formulir Undang dan kolom Dibuat oleh. Tombol mengikuti daftar aksi per dokumen yang juga dipakai layar detail.
- Pemeriksaan WhatsApp berlaku saat aplikasi menyiapkan dialog kirim. Aplikasi tetap memberikan data PO yang memang boleh dibaca dan dicetak.

## Penyesuaian tes regresi

| Tes | Alasan |
|---|---|
| SQL `undangan` | Memasukkan Purchasing dalam matriks undangan dan akses. Fixture PO/harga dan Void memakai Purchasing. Penerimaan Faktur serta cek akses Inventory tetap memakai Inventory. |
| SQL `p4_pembelian` dan `p12d_peran_pembuat_pembelian` | Purchasing menjalankan aksi PO dan pemeriksaan Void. Inventory tetap menghapus Draf Faktur. Nota lama masih diuji dan pembuat PO baru sekarang tercatat sebagai Purchasing. |
| `akses.spec` dan `akses-peran-ck.spec` | Mencakup opsi undangan, rute CK, serta akses Purchasing. Cek Inventory kini membuktikan tombol terlarang tersembunyi dan RPC menolak aksi tersebut. |
| `p4-pembelian`, `alur-pembelian`, `p8g3-kelompok-wa`, dan `p9t-konfirmasi-di-daftar` | Fixture dan sesi yang membuat PO, mengubah harga beli, menyelesaikan PO, Void, atau kirim ke WA memakai peran yang berhak. Skenario “Faktur · Dari PO” di P9t tetap Inventory. |
| `p6k-cache`, `p9j-kecepatan`, `p8e3-isian-beranda`, dan `isian-angka-semua-menu` | Kunjungan yang membutuhkan form PO atau isian Harga beli Bahan Baku memakai Purchasing. Skenario penerimaan Faktur tetap Inventory. |
| `p7t-telat-input` dan `p11l-alur-satu-hari` beserta fixture P11l | Purchasing melakukan Void Faktur P7t dan menyiapkan PO untuk skenario Inventory P11l. Inventory tetap membuka PO, mencetak, dan menerima Faktur pada skenarionya. |

Helper sesi lokal menerima `purchasing`. Entri enum dan RPC Kirim ke WA di tipe database dicocokkan dengan keluaran Supabase lokal.

## Sisa untuk PM

- Uji peran di Staging, termasuk login Google asli dan pembukaan WhatsApp pada perangkat tim.
