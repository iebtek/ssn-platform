# DEV P12d — Import Excel dan peran pembuat

- Bahan Baku dan Acuan Produksi memakai istilah **Import**. Tombol unduh mengikuti tombol outline **Pilih berkas** di masing-masing dialog. Pustaka Excel yang sama dimuat saat unduh atau periksa berkas.
- Template data awal memuat Stock Master-CK, HPP Database, Supplier, dan Petunjuk. Template resep memuat HPP Database dan Petunjuk. Setiap tab data punya satu contoh fiktif. Jika CSV dipilih, daftar supplier dari CSV yang dipakai.
- Migrasi `20261202000900` mencatat peran pembuat PO dan Faktur pada insert dari RPC simpan. Peran yang tercatat tetap saat dokumen atau undangan pembuat diubah. Dokumen lama memakai “—”. Tampilan cetak PO mengambil `dok.pencatat`. Data Faktur memakai pemetaan yang sama. Sesudah penyimpanan pertama, layar membaca peran yang baru tersimpan agar cetak langsung dari detail memakai nilai database.
- Saat P12d bercabang dari main, cetak Faktur baru tersedia di P12b. Saat penggabungan, pakai `["Dibuat oleh", dok.pencatat ?? "—"]` di `InfoCetak` bersama P12b agar PO dan Faktur memakai sumber yang sama.
