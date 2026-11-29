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

Atas izin PM, asersi cetak kartu resep di P8a diselaraskan dengan PRD 195–196. Uji Inventory sempat menemukan modal packing muncul dua kali setelah penambahan tombol Cetak. Tombol dipindah ke kepala detail untuk Inventory, dan asersi akses serta modal yang sudah ada dipertahankan.

Uji gabungan P8a dan P8h1 di jalur 1 mencakup 27 skenario. Chromium 360 lulus 9/9, WebKit 360 lulus 9/9, dan Chromium 1280 lulus 8/9 pada percobaan gabungan. Satu skenario Chromium 1280 kehabisan waktu di pemeriksaan tema setelah bagian cetak, lalu lulus saat dijalankan sendiri dengan batas waktu yang sama.

## Revisi 2

- Bilah lulus cek urutan Hapus, Batal, Simpan dan Hapus, Cetak, Ubah. Uji 1280 px mengukur jarak antartombol dan memastikan kelompok menempel di kanan. Tangkapan mode [Ubah](qa-screenshot/p8h1/acuan-packing-ubah-1280.png) dan [Lihat](qa-screenshot/p8h1/acuan-packing-lihat-1280.png) juga tersedia pada 360 px.
- Inventory bisa membuka pratinjau Cetak dari baris yang sama dengan tautan Kembali. Nominal modal tampil sekali. Tangkapan tersedia pada [360 px](qa-screenshot/p8h1/acuan-packing-inventory-360.png) dan [1280 px](qa-screenshot/p8h1/acuan-packing-inventory-1280.png).
- Typecheck, lint, unit, dan build lulus. Playwright P8h1 lulus 18/18 di Chromium 360, Chromium 1280, dan WebKit 360 pada jalur 1.

## Revisi 3

Pengukuran awal di WebKit 360 dengan `--repeat-each 10 --workers 3` menghasilkan 4/10 lulus. Empat tes yang selesai memerlukan 38,05–83,31 detik. Enam percobaan lainnya mencapai batas 120 detik pada audit aktivasi (2×), riwayat (1×), atau kategori dipakai (3×). Audit yang sudah berjalan menghabiskan 79,6–87,4 detik pada enam percobaan tersebut. Median audit terlama ada di Catatan (5,92 detik), Draf (5,49 detik), dan Daftar (5,31 detik). Pesan browser tertutup muncul ketika Playwright menutup konteks setelah batas waktu tercapai.

Enam tes hasil pemecahan diuji dua putaran dengan beban yang sama. Masing-masing lulus 10/10 pada kedua putaran, total 120/120. Batas waktu tetap 120 detik. Angka di tabel adalah durasi terlama per tes.

| Skenario | Putaran 1 | Putaran 2 |
| --- | ---: | ---: |
| Simpan Packing dan pilih kemasan | 11,07 dtk | 31,45 dtk |
| Daftar, detail, dan tata letak draf | 8,01 dtk | 26,12 dtk |
| Simpan draf, aktivasi revisi, dan versi lama | 11,31 dtk | 31,31 dtk |
| Cetak kartu resep aktif | 2,83 dtk | 8,57 dtk |
| Kategori, Sub Produk, dan hapus draf | 12,86 dtk | 38,30 dtk |
| Aktivasi versi pertama dan hapus produk | 3,24 dtk | 9,33 dtk |

Typecheck, lint, unit, dan build lulus. Chromium 360 lulus 15/15 untuk P8a dan P8h1. Alur Stok dari P8h3 lulus di Chromium 360 dan WebKit 360 setelah Storage lokal jalur 1 dinyalakan untuk unggah foto. Percobaan awal Alur Stok mendapat 503 karena perintah start standar jalur 1 mengecualikan Storage. Tampilan aplikasi tidak berubah. CI belum diuji.
