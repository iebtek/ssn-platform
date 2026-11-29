# QA P8e2 · Log Produksi

| Butir | Bukti |
| --- | --- |
| HP 360 px | Daftar dan detail tetap selebar layar. Tes menggulir wadah tabel daftar dan Kebutuhan Bahan. [Daftar 360](qa-screenshot/p8e2/log-daftar-360.png) · [1280](qa-screenshot/p8e2/log-daftar-1280.png) |
| Istilah | Berat sebelum dan setelah diproses tampil pada form, detail selesai, dan cetak. Ringkasan packing memakai istilah belum dikemas. [Form 360](qa-screenshot/p8e2/log-masak-360.png) · [1280](qa-screenshot/p8e2/log-masak-1280.png) |
| Terbuang karena gagal QC | Isian berada di bawah tabel. Tes menolak simpan tanpa Catatan QC, mengukur isi per kemasan dan total, lalu membuktikan 50 g yang dibuang mengurangi sisa menjadi 150 g dan menambah waste menjadi 650 g (7,2%). [Isian 360](qa-screenshot/p8e2/log-dibuang-360.png) · [1280](qa-screenshot/p8e2/log-dibuang-1280.png) |
| Jenis produk | Adonan Wonton langsung bisa diselesaikan. Wonton membuka packing Plastik isi 10 pcs. [Sub Produk 360](qa-screenshot/p8e2/log-sub-produk-360.png) · [1280](qa-screenshot/p8e2/log-sub-produk-1280.png) · [Wonton 360](qa-screenshot/p8e2/log-packing-wonton-360.png) · [1280](qa-screenshot/p8e2/log-packing-wonton-1280.png) |
| Cetak | Tes Chromium memeriksa dokumen contoh satu halaman A4 tegak, kop, identitas, empat tabel, nama utuh, dan ketiadaan elemen navigasi atau pemberitahuan. [Dokumen cetak](qa-screenshot/p8e2/log-cetak-a4.png) |

Typecheck, lint, unit test, build, dan empat uji Chromium pada 360 dan 1280 px lulus di jalur 2. Tes mencakup tema terang dan gelap.

Penyatuan pagination ditunda sesuai arahan PM. Printer dan HP fisik, WebKit, Staging, serta CI belum diverifikasi.
