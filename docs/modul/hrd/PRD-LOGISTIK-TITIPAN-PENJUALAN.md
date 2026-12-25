# PRD tambahan Logistik: Titipan dan Penjualan ke Outlet

> Status: **ACC PRD oleh Owner 25 Des 2026 (240 A)**. Mockup di-ACC 25 Des (245 A); Lock ditahan, sekalian dengan semua modul mockup terbaru (usulan kode P149). Menambah `PRD-LOGISTIK-PENGANTARAN.md` (P139); mengganti Non-Goal "pengiriman penjualan CK ke outlet yang tidak berasal dari PO Supplier atau Mutasi". Keputusan Owner: 231 A, 232 B, 233 A, 234 A, 235 A, 236 A, 237 A, 238 A, 239 A.

## 1. Tujuan

Semua barang yang dibawa Logistik tercatat di satu tempat, termasuk yang bukan PO Supplier atau Mutasi.

Ukuran berhasil: setiap titipan dan setiap Nota Penjualan yang diantar Logistik punya bukti ambil dan bukti serah.

## 2. Titipan

- Dibuat dari **Head Office → Logistik → Pengantaran barang**, tombol **Tambah titipan**.
- Pembuat: Owner, Manager, Purchasing.
- Isian: satu atau beberapa baris barang (nama dan jumlah, ketik bebas), satu foto opsional, **Ambil di**, **Antar ke**, **Ambil kapan**, catatan opsional.
- Ambil di dan Antar ke: outlet, Central Kitchen, Head Office, atau alamat lain.
- Ambil kapan: otomatis mengikuti rute terdekat ke tujuan, bisa diganti. Tujuan bukan outlet: otomatis hari ini (244 A).
- Tanpa persetujuan: langsung masuk daftar Logistik. Pembuat bisa membatalkan selama belum diambil.
- Tidak mencatat pembelian atau pembayaran.

## 3. Penjualan ke Outlet (Central Kitchen)

- Di isian Nota ada sakelar **Diantar Logistik**, bawaan menyala.
- Saat Nota disimpan **Final** dengan sakelar menyala, tugas dibuat otomatis: ambil di Central Kitchen, antar ke outlet pembeli, barang mengikuti Nota.
- Outlet yang mengambil sendiri: sakelar dimatikan, tidak ada tugas.
- Ambil kapan mengikuti aturan yang sama dengan titipan.
- Nota di-Void sebelum barang diambil: tugas batal. Sesudah diambil: tugas ditandai Perlu dicek (243 A).

## 4. Yang mengikuti Pengantaran barang

Jenis menjadi: Supplier, Mutasi, **Titipan**, **CK** (tugas dari Penjualan ke Outlet; Owner 25 Des 2026: cukup disingkat CK). Status, dua bukti (diambil dan diserahkan), Tidak bisa diambil beserta konfirmasinya, popup Catat tiba, dan foto mengikuti aturan P139. Stok dan uang tidak berubah oleh tugas Logistik.

Filter daftar: Periode (tab Pantau), Jenis, Ambil di, Tujuan, Status.

Di daftar, Sudah diambil, Tidak bisa diambil, dan Sudah diserahkan tidak ada di menu baris; dicatat dari popup rincian (Owner 25 Des 2026).

## 5. Tidak termasuk

Pembelian atau pembayaran oleh Logistik, persetujuan titipan, pelacakan kendaraan, penjualan ke pembeli selain outlet, Production.

## 6. Cara uji

1. Buat titipan dua baris barang, ambil dan serahkan dari akun Logistik.
2. Simpan Nota Penjualan Final dengan sakelar menyala, pastikan tugasnya muncul. Ulangi dengan sakelar mati, pastikan tidak muncul.
3. Saring daftar menurut Jenis dan Ambil di, di laptop dan HP.
