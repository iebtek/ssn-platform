# P4 · Pembelian Central Kitchen

Purchase Order dan Faktur Pembelian memakai pintu peran CK yang sudah ada. Buka daftar, pilih **Buat Dokumen**, lalu pilih supplier dan barang. Di Faktur, pilih nomor PO pada **Sumber** untuk menerima sebagian atau seluruh sisa pesanan. Draf dapat dilanjutkan melalui **Detail → Ubah Draf**.

Kedua rute memakai komponen pembelian lokal di folder `purchase-order/`. Daftar mempertahankan filter dan halaman selama detail dibuka. Komponen memakai token tema, komponen UI bersama, pemilih supplier P3a dan aturan penerimaan PO dari `@ssn/domain`. Tanggal awal dokumen mengikuti Asia/Jakarta.

Data berasal dari view P2b lewat `@ssn/db`. Daftar dan rincian dibaca per 500 baris dengan urutan tetap. Sisa berasal dari `ck_sisa_po` dalam satuan PO. Untuk Faktur, jumlah yang diterima dan satuan dikirim bersama harga satuan atau nominal baris. Fungsi database menetapkan nomor, memvalidasi sisa, membukukan stok dan menghitung harga modal dalam transaksi. Setelah simpan atau Void, layar membaca ulang dokumen. Rincian galat stok dan peringatan tanggal mundur berasal dari transaksi tersebut.

Cetak memilih lembar A4 tegak dengan logo Seblak Ngambek dari bahan desain proyek. Ringkasan di layar dan kepala tabel di kertas memakai susunan tersendiri. Hak harga diperiksa lewat `bolehLihatHarga` dan berlaku juga pada cetak. Database menerapkan pembatasan yang sama untuk permintaan langsung.

Untuk menjalankan tes P4 pada jalur C#2 dengan Supabase lokal aktif, jalankan `SSN_JALUR=2 pnpm jalur build`, lalu `SSN_JALUR=2 P4_SCREENSHOTS=1 pnpm jalur test tests/p4-pembelian.spec.ts`. Tes membuat supplier dan bahan fiktif tersendiri untuk tiap percobaan. Atur direktori browser sesuai instalasi lokal bila perlu.
