# QA P8b · Revisi P8r

## Yang perlu Owner nilai

| Layar mockup | Tangkapan terang | Yang perlu dinilai |
| --- | --- | --- |
| 05 · Daftar Rencana Produksi | [360](qa-screenshot/p8b/rencana-daftar-360.png) · [1280](qa-screenshot/p8b/rencana-daftar-1280.png) | Buat Rencana, pencarian, filter tanggal dan status, serta kemajuan tiap tanggal. |
| 4 · Rencana Produksi | [360](qa-screenshot/p8b/rencana-360.png) · [1280](qa-screenshot/p8b/rencana-1280.png) | Ringkasan, peringatan bahan kurang, PIC bebas, dan baris terkunci. |
| 5 · Log Produksi | [360](qa-screenshot/p8b/log-daftar-360.png) · [1280](qa-screenshot/p8b/log-daftar-1280.png) | Filter tanggal/status, baris belum dicatat, dan aksi di tabel gabungan. |
| 6 · Catat hasil masak | [360](qa-screenshot/p8b/log-masak-360.png) · [1280](qa-screenshot/p8b/log-masak-1280.png) | Bahan menyusut, stok minus, dan modal aktual di ringkasan. |
| 7 · Packing ke-1 | [360](qa-screenshot/p8b/log-packing-1-360.png) · [1280](qa-screenshot/p8b/log-packing-1-1280.png) | Isian per kemasan, jumlah gagal QC, dan sisa 1.200 g. |
| 11 · Sub Produk | [360](qa-screenshot/p8b/log-sub-produk-360.png) · [1280](qa-screenshot/p8b/log-sub-produk-1280.png) | Ubah hasil masak dan Selesaikan Log. |
| 11 · Sub Produk selesai | [360](qa-screenshot/p8b/log-sub-produk-selesai-360.png) · [1280](qa-screenshot/p8b/log-sub-produk-selesai-1280.png) | Hasil yang dikoreksi tampil sebagai stok Sub Produk. |
| 12–13 · Log di luar rencana | [360](qa-screenshot/p8b/log-luar-rencana-360.png) · [1280](qa-screenshot/p8b/log-luar-rencana-1280.png) | Pemilih produk di Kebutuhan Bahan, timbang Kencur, dan judul tabel dua baris. |
| 8 · Dipacking | [360](qa-screenshot/p8b/log-dipacking-360.png) · [1280](qa-screenshot/p8b/log-dipacking-1280.png) | Packing tersimpan, aksi Ubah, dan pilihan Tambah Packing atau Selesaikan Log. |
| 9 · Packing ke-2 | [360](qa-screenshot/p8b/log-packing-2-360.png) · [1280](qa-screenshot/p8b/log-packing-2-1280.png) | Penolakan 1.250 g ketika curah tersedia 1.200 g. |
| 10 · Konfirmasi | [360](qa-screenshot/p8b/log-konfirmasi-360.png) · [1280](qa-screenshot/p8b/log-konfirmasi-1280.png) | Penjelasan 200 g tetap tercatat sebagai stok curah. |
| 11 · Selesai | [360](qa-screenshot/p8b/log-selesai-360.png) · [1280](qa-screenshot/p8b/log-selesai-1280.png) | Ringkasan tahap, susut bahan, modal aktual, dan waste 600 g atau 6,7%. |

Tangkapan tambahan HP menampilkan [peringatan packing kedua](qa-screenshot/p8b/log-packing-2-rincian-360.png), dan [rincian Log selesai](qa-screenshot/p8b/log-selesai-rincian-360.png).

Tinjauan Owner putaran A mencakup tampilan popup Atur Produk ([360](qa-screenshot/p8b/rencana-atur-produk-360.png) · [1280](qa-screenshot/p8b/rencana-atur-produk-1280.png)) dan Atur Kemasan ([360](qa-screenshot/p8b/log-atur-kemasan-360.png) · [1280](qa-screenshot/p8b/log-atur-kemasan-1280.png)).

## Kriteria dan bukti

- Putaran C: tes memeriksa penggantian resep, produk dari Rencana baca saja, susut Kencur 10% dari 8.000 g menjadi 7.200 g, dan lebar tabel Kebutuhan Bahan pada 360/1280 px. Koreksi hasil Sub Produk tersimpan sebelum Log diselesaikan dan tidak tersedia lagi setelah final.
- U33: empat ringkasan memakai kartu abu dan kotak angka berlatar kartu, dengan lebar 300 px pada 1280 px. Tes mengukur garis tepi kotak, tinggi satu baris label, padding dan jarak kolom, serta semua potongan teks angka, termasuk nilai panjang yang harus turun baris.
- Putaran B butir 08: tes mengukur penanda tahap di kanan dan sejajar dengan batas bawah identitas pada 1280 px, serta di bawah identitas pada 360 dan 820 px. Teks lencana 14 px dan ikon 16 px.
- Putaran B: tes mencakup satu Rencana per tanggal, Batal tanpa menyimpan, keempat status, tanggal ganda ditolak, serta pencarian dan filter tanggal/status. Log Dimasak dengan kemasan yang dibuka dari daftar langsung masuk ke Packing ke-1. Tes juga memeriksa posisi bilah relatif ke area gulir, dan kesamaan warna sel normal serta sel beku saat disorot.
- Tinjauan Owner: tes memeriksa jarak isi dan garis tepi kartu, posisi pesan di antara kepala dokumen dan kartu, serta pencarian, pilihan massal, baris terkunci, dan tombol Terapkan pada pemilih.
- Tinjauan PM: kedua tombol Atur memakai ikon Plus. Lencana tahap aktif dan tahap lewat memakai warna penuh, sementara latar dan ikon tahap berikutnya dibuat pudar dengan kontras teks tetap terbaca. Bilah bawah menampilkan label di kiri dan angka tebal 20 px di kanan. Tes memeriksa ikon, tahap aktif, dan posisi serta ukuran angka.

- `pnpm typecheck`, `pnpm lint`, `pnpm test`, build statis jalur 2, dan tiga tes fungsi murni P8b lulus.
- Empat alur Playwright P8b mencakup 360 dan 1280 dalam tema terang dan gelap. Tes memeriksa axe, tidak ada luapan halaman, serta U30 pada 820 dan 1280 untuk Rencana dan Log.
- Inventory melihat modal Rp4.552 per 100 g sebelum dikemas. Tes memeriksa simpan walau stok minus, kewajiban catatan QC, batas curah sebelum packing kedua, sisa curah 200 g, waste 600 g atau 6,7%, dan kunci baris Rencana setelah tahapan Log. [Tes browser](../../../tests/p8b-produksi.spec.ts) · [Tes fungsi murni](../../../tests/p8b-aturan.test.mjs)
- Prototipe belum diuji di HP fisik, WebKit, Staging, atau CI. Pemotongan buku stok dan transaksi otomatis tetap berupa pratinjau. Menu gabungan dan identitas U29 sudah tersedia dari perubahan C#3 di main.
