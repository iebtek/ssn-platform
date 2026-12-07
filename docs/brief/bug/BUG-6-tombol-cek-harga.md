# BUG-6: Tombol Cek harga tidak muncul setelah Final dari PO

> Penghalang, temuan Owner di Staging 7 Des 2026. Modul Finance.

- **Langkah:** buat PO, pilih **Buat Faktur Pembelian** dari daftar PO, isi penerimaan, unggah foto nota, pilih **Simpan Final**, dan tunggu di detail dengan tautan **Kembali ke Purchase Order**.
- **Gejala:** AI selesai dan Faktur perlu diperiksa, tetapi tombol **Cek harga** belum muncul. Dalam reproduksi lokal, detail tetap bertuliskan **Dibaca AI…** saat daftar masih berisi salinan sebelum penyimpanan. Membuka ulang detail Faktur menampilkan status dan tombol yang benar.
- **Perbaikan:** pemeriksaan berkala menyertakan Faktur yang sedang dibuka di detail. Ketika status server menjadi **Perlu cek harga**, status dan tindakan diperbarui tanpa keluar dari detail.
- **Bukti:** `tests/bug-6-cek-harga.spec.ts` menjalankan Edge Function mode contoh dengan alur Owner dan menguji daftar normal, daftar tertinggal, tautan **Cek harga**, serta penyegaran halaman detail.
