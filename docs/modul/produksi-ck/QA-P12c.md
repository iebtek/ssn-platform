# QA P12c · Opname per varian

| Kriteria | Bukti |
| --- | --- |
| Bahan dengan tiga satuan | Bahan awal 63 kg. Isi 2 sak, 10 pack dan 500 g menghasilkan 60,5 kg dan selisih −2,5 kg. Saldo database akhir 60.500 g. |
| Produk dengan lima varian | Belum dikemas dan kelima varian tampil vertikal. Setara 10.200 → 9.780 g. Draf membuka kembali isian kosong, dan Final menyimpan nilai 0 sebagai hitungan. Catatan Botol 300 ml tetap melekat pada barisnya sampai cetak. |
| Detail, cetak, Void | Playwright memeriksa rincian fisik dan teks cetak. pgTAP memeriksa saldo tiap anak dan menolak Void bila menyebabkan stok minus. Regresi alur stok memeriksa selisih yang dicatat sebagai Telat Input. |
| Inventori, Beranda, Stok Terbuang | Inventori menampilkan 9.780 g setara dan baris Belum dikemas tersendiri dengan stok 1.080 g. Detail menampilkan stok fisik 1.080 g. Tes P11f memeriksa Inventori dan Beranda dengan transaksi lokal. Pemilih Stok Terbuang menampilkan Belum dikemas dan varian sebagai pilihan terpisah. |
| Daftar Opname | Dokumen dengan satu bahan dan satu produk tercatat sebagai dua barang, serta tetap dapat dicari lewat nama varian. |
| Hari-H | Runbook impor langkah 5 membedakan penghitungan bahan, Belum dikemas, dan varian. |

- Typecheck, lint, unit, dan build lokal lulus. Seluruh pgTAP lokal lulus setelah reset bersih jalur 3 (26 berkas, 815 pemeriksaan).
- Putaran akhir Playwright lulus 23 pemeriksaan di Chromium 360/1280 dan WebKit 360, dengan satu tes khusus HP dilewati di 1280. Putaran tambahan meluluskan P5 alur stok dan P7f Void di ketiga proyek, serta validasi isian angka Opname di kedua Chromium.
- Bukti tampilan terang dengan data fiktif. Opname [360 px](qa-screenshot/p12c/opname-360.png) dan [1280 px](qa-screenshot/p12c/opname-1280.png). Inventori [360 px](qa-screenshot/p12c/inventori-360.png) dan [1280 px](qa-screenshot/p12c/inventori-1280.png).
- Staging, HP fisik, cetak fisik, dan eksekusi hari-H belum diuji. Kompatibilitas tampilan cetak P12b menyusul penggabungan cabang P12b.
