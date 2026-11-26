# P2a · Aturan stok dan harga Fase 1

C#1 mengerjakan paket `@ssn/domain` untuk perhitungan per barang dan per PO. Koreksi brief PM `d7743ae` mengikuti keputusan Owner 89. Saldo di bawah Min berstatus **Di bawah Min**. Saldo sama dengan atau lebih dari Min berstatus **Normal**.

## Fungsi yang bisa dipakai

| Fungsi | Masukan dan hasil |
|---|---|
| `toBase` | Jumlah, satuan, dan isi per satuan menghasilkan jumlah dasar. Setiap konversi langsung merujuk ke satuan dasar. |
| `countUnits` | Mengurutkan rincian dari terbesar dan menjumlahkannya. Total `null` berarti belum dihitung. Angka 0 berarti sudah dihitung dan fisiknya kosong. |
| `formatUnitCosts` | Menampilkan harga per satuan dari yang terkecil sampai terbesar dalam satu baris. |
| `invoiceBasePrice`, `weightedCost` | Menghitung harga faktur dari nominal atau harga per satuan pilihan, lalu harga modal rata-rata tertimbang. Harga satuan langsung juga bisa dikonversi tanpa jumlah. Faktur final tetap memerlukan jumlah masuk. |
| `replayStock` | Menerima satu barang, harga modal awal opsional, dan dokumen dalam urutan simpan. Menghasilkan saldo, baris pergerakan, harga modal, riwayat harga per Faktur, peringatan dan galat per baris barang. |
| `stockPeriod`, `stockStatus` | Merekap pergerakan untuk tanggal awal sampai akhir (keduanya termasuk) dan membandingkan saldo dengan Min. |
| `purchaseOrder` | Menerima pesanan per baris, urutan simpan Faktur, serta jumlah yang sedang diisi. Menghasilkan jumlah sudah diterima, sisa, galat, status PO, dan kondisi tombol Simpan. |
| `formatNumber`, `formatRupiah`, `parseNonNegativeNumber`, `invoiceSubtotal`, `stockBalance` | Lima fungsi lama tetap diekspor melalui nama paket yang sama. Subtotal rupiah dibulatkan setelah perkalian desimal. |

## Urutan simpan dan tanggal efektif

- `events` menjadi urutan simpan per barang. Nomor dokumen unik dan tanggal bisnis berbentuk YYYY-MM-DD. Draf boleh disusul final bernomor sama. Void punya nomor sendiri, merujuk dokumen final aktif dan membalik stok pada tanggal dokumen asal.
- Opname pertama menjadi Awal bila belum ada pergerakan saat disimpan. Opname biasa menyimpan selisih fisik terhadap saldo sistem saat hitung. Jika ada dokumen telat, penyesuaiannya ditempatkan pada patokan aktif terdekat yang mencakup tanggal dokumen. Saat Void patokan, buku stok mencatat pembalik dan mempertahankan rujukan dokumen saat penyesuaian dipindah.
- Setiap baris buku stok memuat `document` (dokumen pemicu), `position` (nomor dokumen asal atau opname yang menampung penyesuaian), `date`, `column`, dan `change` bertanda terhadap saldo. Keluar ditampilkan positif dalam rekap. Mutasi Fase 2 kelak bisa menambah pemetaan kolom dan arah perubahan melalui model ini.
- Simpan Terbuang dan Void Faktur disimulasikan sebelum diterima. Saldo diperiksa mulai posisi dokumen sampai pergerakan terakhir, termasuk sebelum penyesuaian pada hari yang sama. Jumlah tersedia pada galat adalah batas yang masih bisa dipakai tanpa membuat tanggal terkait minus. Dokumen yang ditolak tidak ikut ke buku stok maupun riwayat harga.
- Harga dihitung menurut tanggal, lalu Awal, lalu nomor dokumen. Untuk harga setelah Void Faktur, putar ulang mengecualikan Faktur dan Void pasangannya. Buku stok tetap memuat keduanya untuk pelacakan. Faktur mundur sebelum Faktur aktif lain memunculkan satu peringatan bagi Faktur tersebut (PRD skenario 66).
- Selisih harga adalah modal sesudah dikurangi modal sebelum. Selisih dan persen berbentuk `null` bila belum ada pembanding. Bila harga sebelumnya nol, selisih tetap dihitung dan persen bernilai `null` karena pembaginya nol.
- Pada PO, jumlah per baris memakai satuan pesanan. Status memakai keadaan terakhir setiap Faktur. Isian saat ini langsung memengaruhi sisa dan tombol Simpan, sedangkan status PO berubah sesudah Faktur disimpan final.

## Ketelitian untuk P2b

Jumlah dasar disimpan sebagai kelipatan 0,001. Konversi yang menghasilkan pecahan lebih kecil ditolak agar kuantitas tidak berubah diam-diam. Penjumlahan stok memakai bilangan bulat. Perhitungan harga memakai pecahan dengan pembilang dan penyebut bulat sehingga rata-rata yang berulang seperti 1/3 tetap tepat sampai penghitungan selesai.

Untuk pertukaran dengan P2b, harga, selisih harga dan persen disajikan sebagai teks desimal sampai **12 angka pecahan**, dengan nol akhir dibuang. Nilai setengah dibulatkan menjauhi nol. Usulan penyimpanan Postgres adalah `numeric` dengan 3 angka pecahan untuk jumlah dan sedikitnya 12 untuk hasil harga. Putar ulang dihitung dari nominal, konversi, kuantitas dan harga awal asli. Pembulatan hasil pertukaran dilakukan setelah hitungan selesai. Tampilan memakai format Indonesia sampai 3 desimal.

## Menjalankan contoh yang sama di P2b

Berkas JSON memuat nilai harapan yang ditulis terpisah dari kode perhitungan. Nilai kuantitas memakai satuan dasar kecuali ada kolom satuan pilihan. Angka masukan bisa berupa angka JSON atau teks desimal bertitik.

- [stock.json](../../../packages/domain/fixtures/stock.json) memuat definisi barang, urutan simpan, periode, saldo, rincian opname, galat, dan riwayat harga. Kasus tertentu menyertakan harga awal. Entri dengan `skip` menyebut alasan.
- [purchase.json](../../../packages/domain/fixtures/purchase.json) memuat jumlah dipesan, urutan simpan Faktur, isian penerimaan saat ini, serta hasil per baris dan per PO.
- [rules.json](../../../packages/domain/fixtures/rules.json) memuat contoh mandiri untuk konversi, harga, presisi, format dan status. Setiap kasus memiliki rujukan aturan.
- `pnpm --filter @ssn/domain test` menjalankan Vitest dan mengukur cakupan dengan Node bawaan. Paket ini memakai dependensi yang sudah ada.

## Pertanyaan untuk tahap berikutnya

1. Untuk P2b, bagaimana PM ingin menegakkan urutan simpan final jika dua dokumen untuk barang yang sama disimpan bersamaan? P2a menerima urutan simpan eksplisit. Penguncian dan transaksi lintas barang berada di P2b.
