# P2b · Database stok dan pembelian CK

Migrasi 00200–00700 mengikuti keputusan 93, 134 dan 148 sampai commit PM `5c5e5cf`. Data disimpan di skema privat `ck`. Akun aplikasi membaca view di `public`. Fungsi tulis mengambil peran dari undangan aktif P1. Harga pada view dilindungi lagi oleh `boleh_lihat_harga()`.

## Kontrak untuk P3–P5

| Bagian | Tabel |
|---|---|
| Induk | kategori, bahan, bahan_satuan, sku, produk, supplier |
| Dokumen | nomor_dokumen, purchase_order, faktur, stok_opname, stok_terbuang, empat tabel dengan akhiran _baris, riwayat_status |
| Stok | kartu_stok, stok_saldo, riwayat_harga_bahan, peristiwa |

View memiliki nama tabel dengan awalan `ck_`, kecuali tiga tabel internal sku, nomor_dokumen dan peristiwa. Tambahan `ck_daftar_stok` menggabungkan nama, satuan, saldo, Min dan harga modal. `ck_sisa_po` merinci jumlah diterima dan sisa per baris PO. Gunakan `ck_rekap_stok(mulai,akhir)` untuk rekap periode termasuk kedua tanggal. Klien di `packages/db` menyediakan `bacaCK`, `tulisCK` dan `rekapStok`.

- Bahan dan Supplier memakai `ck_simpan_bahan`, `ck_simpan_supplier`, `ck_hapus_bahan`, dan `ck_hapus_supplier`. ID kosong saat buat. Bahan menyertakan larik satuan berurutan dan dapat menyertakan kategori_baru. Nama satuan pertama terkunci saat pertama disimpan.
- Dokumen menggunakan `ck_simpan_` dan `ck_void_` dengan akhiran po, faktur, opname atau terbuang. Argumen data berisi tanggal, baris, id bila menyunting draf, dan draf untuk menyimpan sementara. Void menerima id dan alasan_void. Hasil memuat id, nomor, status dan peringatan.
- PO dan Faktur memakai supplier_id, bahan_id dan harga_satuan. Faktur juga menerima nominal. Untuk penerimaan PO isi po_id dan po_baris_id. Opname menerima rincian_satuan berupa objek nama satuan ke jumlah. Terbuang menerima qty, satuan dan alasan. Nilai fisik nol sah. Baris dengan seluruh isian kosong dilewati saat membuat pergerakan.
- Setiap transaksi mengunci saldo menurut jenis dan ID barang. Nomor bisnis memakai penghitung harian terkunci. Tanggal efektif dapat berbeda dengan urutan simpan. Tabel tambahan peristiwa menyimpan masukan asli dan konversi saat transaksi. Fungsi buku memutar ulang per barang untuk membentuk baris baru, memeriksa kekurangan dan memperbarui harga. Urutan simpan menjadi kunci kartu stok. Trigger menolak perubahan, penghapusan dan pengosongan tabel itu.
- Jumlah dasar memakai domain numeric dengan cek tiga desimal agar pecahan berlebih ditolak. Harga modal awal disimpan di bahan untuk putar ulang setelah Void. Impor awal, aktivasi produk, dan alur produksi mengikuti brief tahap berikutnya.

## Galat

| Kelompok | Kode |
|---|---|
| Akses dan referensi | AKSES_DITOLAK, TIDAK_DITEMUKAN, BARANG_TIDAK_AKTIF, SUPPLIER_TIDAK_AKTIF, PO_TIDAK_AKTIF |
| Data induk | SKU_KEMBAR (detail pemilik), SUPPLIER_KEMBAR, KATEGORI_TIDAK_VALID, SATUAN_TIDAK_VALID, SATUAN_DASAR_TERKUNCI, MASIH_DIPAKAI |
| Dokumen | DOKUMEN_TERKUNCI, DOKUMEN_TIDAK_AKTIF, BARIS_WAJIB, BARANG_KEMBAR, BARIS_PO_TIDAK_VALID, MELEBIHI_SISA, ALASAN_VOID_WAJIB, ALASAN_WAJIB, HARGA_WAJIB, JUMLAH_WAJIB, JUMLAH_TIDAK_VALID |
| Stok | STOK_MINUS (dokumen, barang, tersedia, diminta dan padanan satuan), KARTU_HANYA_TAMBAH, PERIODE_TERBALIK |

Pada Void Opname, P2a dan SQL menolak pembatalan yang menyebabkan saldo negatif pada tanggal opname atau pergerakan berikutnya. Contoh baru memeriksa saldo sesudah penolakan. Semua contoh lama dipertahankan.
