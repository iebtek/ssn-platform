# QA P27 — Audit WebKit 360

Ringkasan, log, dan waktu job dari lima run CI ditabulasi di DEV. Percobaan awal khusus tujuh skenario menghasilkan 16 lulus dan 5 gagal. Jejak membuktikan respons baris sudah datang ketika halaman satuan belum selesai. Tes diselaraskan dengan kesiapan data dan tampilan. Seluruh asersi hasil bisnis tetap diperiksa.

| Pemeriksaan | Bukti |
| --- | --- |
| Audit CI | 26 kejadian WebKit pada 20 skenario. 24 kejadian mulai dari batas asersi 5 detik. Tiga shard hosted lulus tanpa retry. |
| Pembanding kapasitas | Durasi laptop, jumlah worker, dan overlap runner dicatat. Load dan jumlah agent pada saat run historis belum bisa dipastikan. |
| Ulangan WebKit akhir | Tujuh skenario masing-masing lulus 3×, total 21 kelulusan dengan 2 worker dan tanpa retry. Enam skenario lulus 18/18 di putaran kedua. P12h masih gagal sekali sebelum diubah untuk menunggu bilah terpasang, kemudian lulus 3/3 dalam 46,6 detik pada kode akhir. |
| Regresi Chromium HP | `pnpm test:e2e:cepat` untuk enam spec yang berubah lulus 22/22 dalam 1,6 menit, tanpa retry. |
| Cakupan | Perubahan hanya pada spec dan helper tes. Tidak ada perubahan antarmuka atau migrasi. |

Typecheck, lint, tes unit, dan build lokal lulus setelah sinkronisasi main. Sampel load laptop pada putaran kedua berada sekitar 23–34 pada 8 CPU logis. Safari di HP fisik dan hasil CI cabang belum diverifikasi. PM menjalankan CI.
