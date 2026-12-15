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
- Suite pgTAP global pada database lokal jalur C#1 yang masih berisi fixture 60 Crew tidak hijau: P15a melihat 13 Outlet, sementara fixture bersih mengharapkan 7. Pemeriksaan ulang pada proyek lokal terpisah yang bersih lulus 3.551 pemeriksaan di 91 berkas, termasuk seluruh tes P15. Database jalur C#1 tidak direset.
- Staging, waktu saat beban bersamaan, dan status CI cabang belum diverifikasi. Kebenaran perilaku saat penulisan bersamaan kini diuji lokal menggunakan layanan sintetis.

## Uji batas 120 Crew

Pada pengukuran awal main, semua tujuh sampel Baca terbuka di kedua varian mencapai batas SQL 8 detik. P92 diuji sekali per kondisi pada putaran terpisah dan keempat respons berhasil. Baca terbuka tanpa slip 6,09 detik. Baca terbuka dengan slip 12,79 detik karena validasi ulang memanggil sumber untuk kedua kalinya. Waktu HTTP mencakup kedua panggilan. Baca tertutup tanpa slip 1,06 detik dan dengan slip 0,63 detik. Hasil ini belum menunjukkan median atau maksimum P92 pada 120 Crew.


## Revisi tinjauan: konkurensi nyata dan pembanding akhir

Tes `tests/p92-periode-gaji.mjs` lulus pada Supabase lokal terisolasi bersih. Tes menggunakan dua koneksi nyata dan konteks validasi langsung dari `hrd_p92_baca`.

- Koneksi penulis membuka transaksi bonus 25.000 dan menahan kunci periode. Revisi P92 mensyaratkan penantian pada `wait_event=advisory` yang pemegangnya koneksi penulis. Setelah penulis commit, revisi mengembalikan null, bonus 25.000 tersimpan, tanda berubah, dan versi serta isi slip lama tetap. Baca baru lalu menerbitkan versi kedua.
- Penutupan periode sintetis melalui `hrd_p54_tutup` dijalankan di koneksi lain saat revisi membaca periode yang sama. Revisi menunggu kunci penutupan lalu mengembalikan null. Snapshot, `tanda_sumber`, dan waktu arsip sama dengan keluaran penutupan; versi dan isi slip tetap. Fixture dan arsip sintetis dibersihkan di blok `finally`.
- Pembanding akhir menjalankan `p92_sumber_main.inc` dan `p92_revisi_main.inc` (definisi main `e6853424`) lalu P92 pada fixture yang sama. Hasil JSON Baca setelah revisi identik untuk seluruh isi slip, TF 1 beku, transfer resmi, sumber, dan tanda. Satu-satunya field yang dikecualikan adalah `overlay.slip.*.terbit_pada`.
- Sensitivitas tes: mutasi sementara melepas kunci periode menghasilkan exit 1 dengan pesan tidak menunggu kunci; mutasi melepas validasi tanda menghasilkan exit 1 karena tanda usang tidak ditolak. Fungsi asli dipulihkan sesudah kedua uji.
- Pemeriksaan regresi: `supabase test db` pada proyek lokal bersih terisolasi lulus 3.551 tes di 91 berkas termasuk P15; `node --test supabase/functions/periode-gaji/handler.test.ts` lulus 3 tes; typecheck, lint (hanya 3 peringatan dokumentasi lama), unit test, dan build lulus.

Yang belum terbukti: hasil CI setelah push, perilaku dan waktu di Staging, serta beban lebih besar dari 120 Crew. Pengukuran waktu tidak diulang karena revisi ini tidak mengubah kode produksi.

## Revisi tinjauan: pengaman dan penutupan aktif

Bukti yang ada menunjukkan putaran review 15 Desember 13.16–13.28 memakai proyek sementara `/tmp/ssn-p92-review.4IjHGF` dengan `project_id` `ssn-ck-jalur-1-p92-review`, yaitu kontainer `supabase_db_ssn-ck-jalur-1-p92-review`. Nama kontainer untuk pengukuran awal 60 Crew tidak tersimpan dalam bukti yang diperiksa.

- **Pengaman sebelum tulis.** Tes menolak jalur 1–6 dan `ci`/`ci2` tanpa penanda GitHub Actions yang sah sebelum memanggil Docker. Hanya proyek lokal khusus `ssn-p92-test` atau kontainer CI sementara yang lolos, dengan soket Docker lokal dan label proyek yang cocok. Database harus sama dengan jumlah baris bawaan migrasi di seluruh tabel aplikasi. Tes negatif jalur berjalan tanpa Docker; Crew sintetis di transaksi rollback dan Crew sintetis di proyek khusus ditolak sebelum fixture ditulis. Baris sintetis dihapus hanya berdasarkan ID sendiri.
- **Batas penutupan.** `snapshotTutup.tidakTampil` dan `revisiSlip` ditolak bila memuat ID di luar fixture, sebelum koneksi penutup dipanggil. Pembersihan fixture mencakup audit undangan milik sendiri dan diakhiri pemeriksaan ulang bahwa database kembali ke baris bawaan migrasi.
- **Tutup aktif.** Dua koneksi nyata menjalankan `hrd_p54_tutup` dengan payload Edge berisi snapshot beku dan `revisiSlip`. Koneksi penutup mencatat versi 1–2, isi slip berbonus 12.000, dan arsip sebelum commit. Revisi usang menunggu kunci periode dan ditolak sesudah commit; seluruh versi, isi slip, dan arsip tetap identik. Jalur lama tanpa `revisiSlip` tetap lulus.
- **Pembanding independen.** Jalur main dan P92 pada fixture identik masing-masing menghitung sumber, tanda, dan calon slip sendiri. Semua hasil dibandingkan penuh, hanya `overlay.slip.*.terbit_pada` yang dikecualikan. Asersi lama dipertahankan.
- **Sensitivitas.** Mutasi yang mengabaikan `revisiSlip` pada penutupan membuat tes gagal pada versi aktif. Mutasi yang mengubah hanya Baca awal P92 membuat pembanding independen gagal walaupun asersi akhir lama lolos. Mutasi guard jalur membuat tes negatif gagal sebelum Docker. Semua mutasi dipulihkan.
- **Regresi.** `node tests/p92-periode-gaji.mjs supabase_db_ssn-p92-test` lulus. pgTAP pada proyek lokal terisolasi bersih lulus **3.551 tes di 91 berkas, termasuk P15**; tiga tes handler Edge lulus. Supabase lokal khusus sudah dihentikan.

Belum terbukti: CI GitHub setelah push, perilaku kontainer runner Linux, beban lebih dari 120 Crew, dan Staging. Tidak ada perubahan kode produksi; benchmark 60 Crew tidak diulang. Database uji harus dimulai bersih; bila cron sempat menambah baris sebelum pengaman berjalan, pengaman menolak dan proyek khusus perlu dibuat ulang.

## Revisi tinjauan kedua: penulisan di transaksi yang sama (temuan 1)

- **Tes konteks nyata (`supabase/tests/p92_baca_periode_gaji.test.sql`, 19 tes).** Baca dipanggil lewat `hrd_p92_baca`, lalu `hrd.p54_penyesuaian` ditulis di transaksi REPEATABLE READ yang sama, lalu `hrd_p92_revisi` dengan validasi asli dari Baca (bukan jsonb yang diedit tangan). Tes juga membuktikan prasyaratnya: snapshot tidak berubah oleh penulisan sendiri.
- **Gagal sebelum perbaikan.** Pada migrasi HEAD `ecf1cff0` di database lokal khusus `ssn-p92-test`: 3 dari 19 tes gagal. Revisi mengembalikan slip versi 3 (seharusnya null), tidak ada pemeriksaan ulang (0 panggilan, seharusnya 1), dan `max(versi)` menjadi 3 (seharusnya 2).
- **Lulus sesudah perbaikan.** 19 dari 19 tes lulus. Tes 11 membuktikan jalur cepat tetap dipakai (1 panggilan sumber) bila tidak ada penulisan di antara Baca dan revisi.
- **Regresi.** `node tests/p92-periode-gaji.mjs supabase_db_ssn-p92-test` lulus (dua koneksi nyata, tutup, tutup aktif, pembanding main). Kesembilan job cron lokal aktif kembali sesudahnya.

Belum terbukti: suite pgTAP penuh dan CI GitHub sesudah putaran ini, Staging, serta TRUNCATE di antara Baca dan revisi (tidak dihitung penghitung ini; tidak ada jalur aplikasi yang melakukannya).

## Revisi tinjauan kedua: penjadwal Berkah (temuan 2)

Seluruh uji di database lokal khusus `ssn-p92-test`. Job Berkah tidak terpasang di kontainer ini, jadi efeknya dibuat dengan `select hrd.berkah_jalankan_bulanan()` (perintah yang sama dengan jadwal cron) dan job uji `p92-uji-balapan` (jadwal 1 detik, tidur 6 detik lalu menulis); job uji dilepas sesudahnya.

- **Gagal sebelum perbaikan.** Dengan satu baris `hrd.berkah_bulan` hasil penjadwal, tes HEAD berhenti: `Database uji P92 berisi data selain bawaan migrasi` (`[ 'hrd.berkah_bulan', 1 ]`).
- **Lulus sesudah perbaikan, skenario 1.** Baris kosong penjadwal sudah ada saat tes mulai: seluruh tes lulus.
- **Lulus sesudah perbaikan, skenario 2.** Job cron sedang berjalan (status `running`, prosesnya hidup) saat tes mulai: skrip mencetak `menunggu job pg_cron yang sudah berjalan selesai (1000 ms)` lalu seluruh tes lulus. Sesudahnya 9 dari 9 job cron aktif kembali.
- **Tes pengaman baru.** Baris bulan kosong diterima; baris bulan dengan `revisi=1` ditolak.
- Baris `hrd.berkah_bulan` sisa uji dihapus; database kembali ke 0 baris seperti awal.

Belum terbukti: perilaku di runner CI GitHub dengan job Berkah asli yang terpasang (nama job, jam :00 nyata), karena kontainer lokal ini tidak memasang job itu.

## Revisi tinjauan kedua: penolakan tak tertangani saat gagal dini (temuan 3)

Database lokal khusus `ssn-p92-test`.

- **Gagal sebelum perbaikan.** Titik gagal dan skrip meta sudah ada, `.catch` belum. Proses Node mati dengan `Error: FATAL: terminating connection due to administrator command` sebagai penolakan tak tertangani, `finally` tidak berjalan, 0 dari 9 job pg_cron tertinggal nonaktif, dan fixture Crew/Outlet/akun uji/undangan/audit tertinggal. Skrip meta gagal pada asersi galat awal. Database lokal saya pulihkan dengan penghapusan per ID fixture dan mengaktifkan lagi job nomor 1 sampai 9, lalu tes utama dijalankan ulang dari keadaan bersih dan lulus.
- **Lulus sesudah perbaikan.** Skrip meta lulus: kode keluar bukan 0, galat awal yang tampil, tanpa penolakan tak tertangani, pg_cron 9 dari 9 aktif, tanpa sisa fixture, tanpa koneksi sisa.
- **Regresi.** pgTAP P92 19 dari 19 lulus; `tests/p92-periode-gaji.mjs` lulus dua kali berturut-turut dari keadaan bersih; ESLint bersih untuk ketiga berkas uji.

Belum terbukti: CI GitHub dengan langkah baru (belum ada nomor CI), serta suite pgTAP penuh (3.551 tes) pada putaran ini karena perubahan hanya di skrip uji dan satu fungsi baru; perlu CI untuk memastikan.

## Revisi tinjauan ketiga: Baca sebagai service_role (blocker)

Database lokal khusus `ssn-p92-test`.

- **Gagal sebelum perbaikan (Baca sebagai pemanggil).** pgTAP: 3 dari 23 tes gagal (`permission denied for schema hrd`, data kosong, penghitung tidak ada). Skrip `tests/p92-periode-gaji.mjs` berhenti dengan galat yang sama pada Baca pertama, lalu pembersihan `finally` tetap memulihkan cron (9 dari 9) dan menghapus fixture.
- **Lulus sesudah perbaikan.** pgTAP 23 dari 23; `tests/p92-periode-gaji.mjs` lulus; `tests/p92-pengaman-gagal-dini.mjs` lulus. Data Baca sebagai `service_role` identik dengan data Baca sebagai pemilik, dan penghitung penulisan terbawa.
- **Hak akses diperiksa ulang.** `service_role` boleh mengeksekusi `hrd_p92_baca`; `anon`, `authenticated`, dan `public` tidak. `service_role` tetap tanpa eksekusi `hrd.p92_penulisan_sendiri()` dan tanpa `usage` skema `hrd`.
- **Jebakan tes yang ditemukan.** Versi pertama tes ini lolos padahal salah karena panggilan pemilik mendahuluinya dalam transaksi yang sama (ekspresi yang sudah dibangun tidak memeriksa hak lagi). Urutannya kini diperbaiki dan dijelaskan di komentar tes.

Belum terbukti: pemanggilan lewat PostgREST/Edge nyata (Edge Function lokal tidak dijalankan pada putaran ini); yang teruji adalah peran `service_role` di sesi psql baru, yaitu pemeriksaan hak yang sama di database.

## Revisi tinjauan ketiga: klausa waktu efektif penolakan

- **Mutasi.** Pada database lokal khusus, klausa `not exists (select from hrd.p48_putusan d ... d.dibuat>dibaca ...)` dihapus dari `hrd.p92_revisi`. Hasil: tes 21 ("Penolakan yang mulai berlaku menolak tanda lama walau snapshot sama") dan tes 22 ("Perubahan waktu efektif memicu pemeriksaan ulang") gagal; 2 dari 24 tes gagal. Isi fungsi diperiksa sebelum tes untuk memastikan mutasi benar-benar terpasang (percobaan pertama saya tidak terpasang karena fungsi bantu belum dijatuhkan, sehingga hasilnya tidak dipakai).
- **Lulus dengan klausa utuh.** 24 dari 24 tes lulus setelah migrasi final dipulihkan.

Belum terbukti: kasus penolakan dari transaksi lain dengan penghitung sungguhan (skrip dua koneksi tidak mencakup penolakan putusan). Klausa tanggal WIB tidak diuji terpisah; tes ini sengaja memakai waktu yang tidak melewati batas hari WIB.

## Catatan CI: langkah uji gagal dini

- **Waktu CI bertambah.** Langkah `Uji pembersihan dan pemulihan cron P92 saat gagal dini` menjalankan `tests/p92-periode-gaji.mjs` sekali lagi sampai titik gagal buatan, termasuk penyiapan fixture, lalu menunggu `tungguKunci` sampai habis (sekitar 5 detik) sebelum pembersihan. Diukur di laptop uji (database lokal): sekitar 22 sampai 26 detik, dibanding sekitar 9 detik untuk tes utama. Waktu di runner GitHub belum diukur.
- **Prasyarat.** Skrip meminta minimal satu job pg_cron aktif sebelum mulai, karena yang dibuktikan adalah pemulihan job. Pada database tanpa job cron aktif (mis. proyek lokal yang dimulai tanpa pg_cron) langkah ini gagal dengan pesan prasyarat, bukan lolos diam-diam. Di CI database baru, job bawaan migrasi aktif.
- **Bila terlalu mahal.** Pilihan lain yang belum diambil: mempersingkat penantian `tungguKunci` pada mode gagal dini, atau memindahkan langkah ke pekerjaan CI yang hanya berjalan saat berkas `tests/p92-*` atau migrasi P92 berubah.
