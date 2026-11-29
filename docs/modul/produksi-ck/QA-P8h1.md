# QA P8h1 · Filter Status dan kop kartu resep

| Kriteria | Bukti |
| --- | --- |
| Penjualan | Hitungan Draf dan Final mengikuti pencarian. Pilihan Final menyaring tabel dan Hapus filter mengosongkan pilihan. |
| Pembeli | Dengan dua pembeli contoh, lencana tabel berikon dan hitungan Aktif dan Nonaktif masing-masing satu. Pilihan Nonaktif menyisakan pembeli yang sesuai. |
| Acuan Packing | Pencarian Botol menghasilkan dua Aktif dan nol Nonaktif. Memilih Nonaktif mengosongkan hasil. Hapus filter memulihkan kedua baris. |
| Acuan Produksi | Daftar memiliki kolom Versi aktif dan Draf. Kartu resep menampilkan logo Snara Food di layar dan media cetak. |
| Takaran kartu resep (PRD 195) | Kolom media cetak berisi No, Bahan, Takaran (1 batch), dan Catatan. Kulit Ayam tampil 3.000 g dengan catatan penyusutan. |
| Kemasan jual (PRD 196) | Cetakan Minyak Bawang menampilkan tiga varian, masing-masing satu baris berisi nama dan isi. |
| Hapus Acuan Packing (PRD 197) | Hapus tersedia saat detail dibuka lewat ikon Ubah. Botol yang masih dipakai membuka dialog penolakan, dan Kembali menutup dialog dengan mode Ubah tetap terbuka. |
| Cetak Acuan Packing (PRD 197) | Cetak tersedia di mode Lihat. Media cetak menampilkan kop, judul, kode, satuan, status, tiga baris komposisi, dan kaki cetakan. Harga dan Kirim ke WA tidak muncul. Tautan Kembali memulihkan detail. |
| Lebar layar | Playwright memeriksa lebar halaman. Tangkapan terang 360 dan 1280 px tersedia di [folder P8h1](qa-screenshot/p8h1/). |

Pembeli diuji memakai respons data contoh. Ukuran A4 mengikuti CSS cetak. Printer dan HP fisik belum diuji.

Revisi Owner lulus typecheck, lint, unit, dan build. Playwright P8h1 lulus 15/15 di Chromium 360, Chromium 1280, dan WebKit 360 pada Supabase jalur 1.

Uji regresi tambahan di Chromium 360 menemukan satu kegagalan di `tests/p8a-acuan.spec.ts:288`. Tes lama masih menunggu takaran 3 batch (`9.000 g`) dan punya asersi sub-baris bahan packing. Asersi itu perlu diselaraskan dengan PRD 195–196. Wilayah tes revisi ini adalah `tests/p8h1-*`.
