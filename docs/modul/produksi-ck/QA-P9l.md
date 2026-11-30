# QA P9l · Database Rencana dan Log Produksi

| Kriteria | Bukti |
| --- | --- |
| Rencana dan peran | Tes SQL memakai sesi Owner dan Inventory, serta membuktikan penolakan HRD. Kepala Rencana menampung dua produk. Tanggal lampau, batch nol, dan tanggal ganda ditolak. |
| Hubungan Rencana dan Log | Baris dengan Log terkunci. Log kedua ditolak. Void sebagian hanya menyentuh baris yang belum dimasak. Rencana menjadi Selesai saat semua baris tersisa selesai. |
| Masak dan packing | SQL memeriksa modal aktual, hasil sampingan bermodal nol, peringatan bahan minus, batas sisa, dan pemakaian snapshot saat koreksi. |
| Gagal QC | Foto wajib dan harus merujuk objek. Bucket privat. Gagal QC membuat dokumen otomatis berisi curah dan varian. Void langsung ditolak. |
| Buku stok dan Void | Koreksi menghasilkan kartu sebesar selisih. Void memulihkan saldo bahan, curah, varian, dan hasil sampingan serta membalik dokumen QC. Saldo sama dengan jumlah kartu. Tes juga menguji rata-rata tertimbang produk. |
| Telat Input dan cut-off | Tanggal yang sama dengan opname final menghasilkan mutasi Telat Input. Void memakai tanggal asli dan menyeimbangkan mutasi tersebut. Simpan dan Void Log sebelum tanggal mulai tidak membuat kartu stok. |
| Fixture bersama | 12 kasus dari fixture P9a Rencana dan Log memeriksa batas isi, sisa, waste, dan modal aktual, termasuk pembagi nol. |
| Reset dan regresi | Reset dari nol di Supabase jalur 1 lulus. Seluruh 609 tes SQL dari 17 berkas lulus, termasuk regresi fase 1 dan P9f. |
| Cek kode | Typecheck, lint, unit, dan build lulus. |

Tampilan prototipe, unggah JPEG lewat aplikasi, CI, dan data Staging belum diuji. Foto QC diuji lewat objek Storage fiktif pada transaksi lokal.
