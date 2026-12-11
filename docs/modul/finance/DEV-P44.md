# DEV P44 · Pemulihan kiriman Wallet

## Pekerjaan lokal

- `20261211000100_fin_wallet_kategori_outlet.sql` menambah ID kategori di Supplier dan pembayaran. Nama lama tetap disimpan untuk riwayat. Nama lama dipetakan hanya ketika tepat satu ID cocok. Pengaturan kategori supplier dan form Supplier membaca sumber kategori yang sama. Akun transfer memakai kunci Outlet 00–05 dan HO.
- Pengaturan Wallet memakai saklar akun supplier, dialog Putuskan, dan tiga tab bergaris bawah. Filter kategori hanya tampil di tab supplier. Simpan tab akun tidak menyentuh sambungan atau saklar supplier.
- `20261211000200_fin_biaya_admin.sql` dan kedua dialog pembayaran menyiapkan biaya admin bulat nonnegatif, bawaan nol. Penyimpanan nominal terpisah dari nilai faktur dan kompensasi.
- Adaptor DELETE memeriksa referensi per ID melalui `GET /v1/api/records/references`, memakai badan `{"ids":[...]}` untuk `DELETE /v1/api/records`, dan hanya menerima hasil sukses yang cocok. ID yang tidak ditemukan memerlukan peninjauan. Tiruan HTTP dipakai untuk tes. [OpenAPI Wallet 2.1.1](https://rest.budgetbakers.com/wallet/openapi/ui)

## Pertanyaan untuk PM

1. Keputusan 93 menyebut **Ganti bukti** juga dapat mengubah biaya admin dan memperbarui Wallet. Enam butir lingkup serta daftar aksi mockup `laporan-menu` dan `komp` tidak menyertakan aksi ini, dan aplikasi sekarang belum punya alurnya. **A (rekomendasi)** ikuti menu mockup untuk P44 dan tangani Ganti bukti dalam brief terpisah. **B** tambahkan aksi Ganti bukti untuk kedua jenis pembayaran dalam P44, termasuk pembaruan catatan admin yang sudah tercatat.

## Pekerjaan berikutnya

Sambungkan antrean transaksi pembayaran dan biaya admin ke ID masing-masing. Pemulihan, pencocokan, pembatalan dan penghapusan perlu mempertahankan riwayat tiap pembayaran, termasuk saat kompensasi yang sama dibayar ulang. Adaptor DELETE belum menerima klaim dari basis data. Laporan dan seluruh uji penerimaan P44 masih dalam pengerjaan.
