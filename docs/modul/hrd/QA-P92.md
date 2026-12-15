# QA P92 · Baca Periode gaji

## Pembanding JSON

Fungsi `p48_hari` dan `p54_masukan` diambil dari `e6853424`. Keduanya dijalankan melalui `hrd_p54_sumber` pada fixture, transaksi, dan zona waktu UTC yang sama. Hasil JSON lengkap main dan P92 sama, termasuk `sumber`, `tanda`, `snapshot`, dan overlay slip, TF 1 beku, serta transfer. Kedua keluaran menghasilkan hash `c5ac52753870c11f8ac12384a56ac75d`. Acuan `234f388d32e6c86d650f26808bb5a1a2` tidak terulang, bahkan dengan fungsi main. Penyebab asal literal itu belum terbukti. Hash `dd52f039a5d3032dd987bbeeb2fd149a` berasal dari objek internal `p54_masukan`.

Tes 6 membandingkan JSON lengkap secara langsung. Tes memuat definisi main dari `p92_sumber_main.inc` dalam savepoint, kemudian me-rollback savepoint sebelum membaca P92. Pemisah keluaran pembanding hanya menerima baris JSON sehingga header TAP tidak masuk parser.

Pada pengujian baseline, pencacah menemukan tiga evaluasi sebab per pemeriksaan hari dan dua panggilan sumber per Baca dengan revisi slip. Tes mengharapkan satu panggilan sumber saat snapshot konsisten serta nol saat membaca arsip. Perubahan snapshot atau waktu efektif penolakan memicu validasi ulang.

## Cara uji Owner setelah digabung

Buka Periode gaji, pilih bulan terbuka lalu bulan tertutup, dan cocokkan angka dengan acuan sebelumnya. Cukup lakukan pembacaan.

## Benchmark 60 Crew

Masing-masing versi memakai 60 Crew dengan 3.720 kejadian selama 31 hari di 6 Outlet, dua pemanasan dan tujuh sampel HTTP per kondisi. Database lokal juga menyimpan fixture sintetis lama yang tidak memiliki kejadian pada bulan ukur ini. Fixture dan layanan lokal yang sama dipakai pada kedua versi. Varian slip memuat satu slip resmi, TF 1 beku dan TF 2 terbayar. Pengukuran memakai jalur Edge layar Periode gaji dengan pemeriksaan revisi dan batas SQL 8 detik.

| Kondisi | Main median / maks. | P92 median / maks. | HTTP berhasil main / P92 |
| --- | ---: | ---: | ---: |
| Terbuka, tanpa slip | 3.465,5 / 3.865,2 ms | 2.139,6 / 2.246,7 ms | 7/7 · 7/7 |
| Terbuka, dengan slip | 7.847,7 / 8.569,1 ms | 2.527,8 / 3.095,8 ms | 7/7 · 7/7 |
| Tertutup, tanpa slip | 702,1 / 830,3 ms | 301,5 / 324,1 ms | 7/7 · 7/7 |
| Tertutup, dengan slip | 705,0 / 802,4 ms | 361,8 / 406,2 ms | 7/7 · 7/7 |

Keempat sidik JSON SQL cocok. Keempat sidik respons HTTP terakhir juga cocok setelah mengecualikan waktu terbit. Tanda sumber ikut dibandingkan. Satu pemanasan P92 dengan slip memerlukan 5.166,5 ms dan memicu satu validasi ulang sumber. Tes transaksi membuktikan satu panggilan saat snapshot sama. Jumlah panggilan global dapat bergeser ke kondisi berikutnya karena keterlambatan publikasi statistik PostgreSQL. [CSV 72 permintaan](qa-screenshot/p92/p92-baca-60-crew.csv).

## Regresi dan batas verifikasi

- pgTAP terkait gaji lulus 254 pemeriksaan di enam berkas, termasuk 18 pemeriksaan P92. Cakupannya meliputi hak panggil fungsi, tanda usang, revisi slip, baca arsip, dan jumlah panggilan sumber. Dua skenario konkurensi P54 juga lulus.
- Tiga tes handler Edge dan sembilan tes Playwright Chromium 360 lulus. Satu tes Playwright memakai Edge dan database lokal. Typecheck, lint, unit, dan build lulus. Lint mencatat tiga peringatan dokumentasi yang sudah ada.
- Suite pgTAP global tidak hijau pada database lokal yang masih berisi fixture percobaan 60 Crew. Tes P15a melihat 13 Outlet, sementara fixture bersih mengharapkan 7. Tes P15f menolak impor karena karyawan sudah ada. Regresi terarah di atas dijalankan setelah nomor urut tarif lokal diselaraskan dengan fixture lama.
- Waktu dan perilaku di Staging, kinerja saat ada penulisan bersamaan, ukuran di atas 120 Crew, dan status CI cabang belum diverifikasi. Pengujian memakai layanan lokal.

## Uji batas 120 Crew

Pada pengukuran awal main, semua tujuh sampel Baca terbuka di kedua varian mencapai batas SQL 8 detik. P92 diuji sekali per kondisi pada putaran terpisah dan keempat respons berhasil. Baca terbuka tanpa slip 6,09 detik. Baca terbuka dengan slip 12,79 detik karena validasi ulang memanggil sumber untuk kedua kalinya. Waktu HTTP mencakup kedua panggilan. Baca tertutup tanpa slip 1,06 detik dan dengan slip 0,63 detik. Hasil ini belum menunjukkan median atau maksimum P92 pada 120 Crew.
