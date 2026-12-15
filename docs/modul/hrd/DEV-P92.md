# DEV P92 · Baca Periode gaji

Owner memberi LOCK P92 pada 14 Desember 2026. PM mengonfirmasi status Draf di brief tertinggal. Profil dimulai dari `e6853424` di jalur lokal C#1.

## 1 · Profil sebelum perubahan

Fixture sintetis memuat 60 Crew, 6 Outlet, 31 hari, dan 3.720 kejadian dalam satu bulan. Edge lokal memakai jalur layar Periode gaji dengan `cekRevisi: true`. PostgreSQL mencatat jumlah panggilan dan waktu fungsi pada pengukuran terpisah. Profil ini memakai tiga permintaan HTTP per kondisi untuk menemukan bagian terlama. Benchmark pembanding memakai dua pemanasan dan tujuh sampel.

| Kondisi | SQL total | Fungsi terlama | Edge HTTP | Panggilan sumber per Baca |
| --- | ---: | --- | ---: | ---: |
| Terbuka, tanpa slip | 4.432,7 ms | `p54_masukan` 4.410,2 ms | 4.217–4.796 ms | 1 |
| Terbuka, dengan slip | 4.486,0 ms | `p54_masukan` 4.463,7 ms per panggilan | 8.413–8.597 ms | 2 |
| Tertutup, tanpa slip | 860,6 ms | `p89_temuan_rekap` 855,9 ms | 820–832 ms | 0 |
| Tertutup, dengan slip | 861,9 ms | `p89_temuan_rekap` 855,8 ms | 825–842 ms | 0 |

Pada Baca terbuka tanpa slip, `p48_hari` tercatat 5.580 panggilan selama 2.884 ms. Di dalamnya, `p48_sebab` dievaluasi 16.740 kali selama 2.234 ms. Angka fungsi bertingkat sudah termasuk waktu fungsi yang dipanggilnya. Pemeriksaan tanda sendiri sekitar 5,5 ms dan overlay 0,8 ms. Pada Baca dengan slip, tiga permintaan memanggil `p54_masukan` enam kali. Panggilan kedua muncul saat database memvalidasi revisi slip. Waktu SQL di tabel itu mengukur RPC baca pertama, sedangkan HTTP mencakup keduanya.

## 2 · Implementasi dan diagnosis pembanding

Sebab absensi dievaluasi sekali dalam pemeriksaan hari. P54 memakai pemeriksaan yang sama untuk rincian dan jumlah temuan. Edge membawa konteks pembacaan ke revisi slip. Database memegang kunci periode dan memakai ulang hasil hanya bila snapshot transaksi, tanggal WIB, dan waktu efektif penolakan masih cocok. Jika kondisi berubah, validasi tanda menghitung sumber ulang seperti sebelumnya. Pemasangan mengikuti urutan migrasi lalu Edge.

Pada fixture tes 6, JSON lengkap `hrd_p54_sumber` dari main dan P92 dibandingkan dalam satu transaksi. Keduanya identik dan menghasilkan `c5ac52753870c11f8ac12384a56ac75d`. Acuan literal `234f388d32e6c86d650f26808bb5a1a2` tidak terulang pada fixture itu. Nilai `dd52f039a5d3032dd987bbeeb2fd149a` berasal dari objek sumber internal tanpa tanda dan overlay. Tes memakai perbandingan JSON penuh dengan definisi main yang dikunci ke commit acuan.

## 3 · Pengujian lokal

Berkas pembanding memuat definisi main hanya di dalam savepoint tes. Ekstensi `.inc` mencegah pgTAP menjalankannya sebagai suite tersendiri. Saat berkas masih berekstensi `.sql`, pemindaian suite sempat memasang fungsi lama di basis data lokal. Hasil ukur yang memakai definisi campuran dikeluarkan dari pembanding akhir.

Benchmark ulang memakai definisi database dan Edge yang cocok untuk kedua versi. Pada 60 Crew, median tanpa slip turun dari 3,47 ke 2,14 detik, median dengan slip dari 7,85 ke 2,53 detik. Semua sampel tercatat berhasil. Rincian dan CSV ada di QA-P92.

Tes terarah P92 dan regresi periode gaji lulus. Uji batas 120 Crew masih menunjukkan biaya validasi ulang ketika snapshot berubah. Pemasangan tetap dijadwalkan sesudah P91. Status CI dan tinjauan ulang atas bukti akhir diteruskan ke PM.

## 4 · Revisi tinjauan 15 Desember 2026

Menambah `tests/p92-periode-gaji.mjs`, fixture baseline `supabase/tests/fixtures/p92_revisi_main.inc`, dan menjalankan tes itu di CI setelah tes kunci P54. Tes pgTAP lama dipertahankan.

- Dua koneksi sungguhan memakai konteks asli dari `hrd_p92_baca`, tanpa mengganti snapshot. Koneksi penulis menyimpan bonus melalui transaksi `hrd_p55_simpan` dan memegang kunci periode. Revisi menunggu kunci yang dibuktikan lewat `pg_stat_activity` dan `pg_blocking_pids`. Sesudah penulis commit, tanda usang ditolak; versi dan isi slip tetap; Baca baru kemudian menerbitkan revisi yang sah.
- Penutupan periode sintetis lewat `hrd_p54_tutup` diuji di antara Baca dan revisi. Revisi menunggu penutupan lalu ditolak; arsip (snapshot, tanda, waktu), versi, dan isi slip tetap.
- Pembanding akhir menjalankan definisi main `e6853424` untuk `p48_hari`, `p54_masukan`, dan `hrd_p58_revisi` dalam transaksi yang di-rollback, lalu P92 pada fixture identik. Hasil akhir Baca sama untuk seluruh slip, TF, transfer, sumber, dan tanda; hanya `overlay.slip.*.terbit_pada` yang dikecualikan.
- Mutasi sementara pada database lokal terisolasi membuktikan tes sensitif: melepas kunci periode membuat tes gagal pada penantian kunci, dan melepas validasi tanda membuat tes gagal karena revisi usang tidak ditolak. Fungsi dipulihkan sesudah kedua mutasi.

Tidak ada perubahan kode produksi pada revisi ini karena perilaku P92 lulus tes dua koneksi nyata dan pembanding main.

## 5 · Revisi tinjauan: pengaman, tutup aktif, dan pembanding independen

Bukti putaran tinjauan sebelumnya tersimpan di `/tmp/ssn-p92-review-path` yang menunjuk `/tmp/ssn-p92-review.4IjHGF`. Konfigurasi proyek itu memakai `project_id` `ssn-ck-jalur-1-p92-review` dengan port 61101, dan log start serta pgTAP bertanggal 15 Desember 13.16–13.28. Review sebelumnya memakai kontainer `supabase_db_ssn-ck-jalur-1-p92-review`, varian jalur 1. Untuk pengukuran awal 60 Crew, bukti yang diperiksa hanya menyebut jalur C#1 dan tidak menyimpan nama kontainer yang cukup untuk dikutip ulang.

- `tests/p92-periode-gaji.mjs` hanya menerima `supabase_db_ssn-p92-test` atau kontainer CI sementara `supabase_db_ssn-ck-jalur-ci`/`ci2` saat penanda GitHub Actions lengkap. Jalur umum 1–6 ditolak sebelum Docker dipanggil. Soket Docker harus lokal dan label proyek kontainer harus cocok.
- Sebelum menulis fixture, pengaman memeriksa jumlah baris seluruh tabel aplikasi (`hrd`, `public`, `ck`, `fin`) ditambah tabel autentikasi dan objek penyimpanan yang relevan. Database harus sama dengan baris bawaan migrasi. Jadwal pg_cron dijeda sesudah pemeriksaan awal dan status aktif aslinya dipulihkan di `finally`, sehingga baris otomatis `hrd.berkah_bulan` tidak mengubah pemeriksaan bersih.
- Penutupan dijaga sebelum dikirim: `snapshotTutup.tidakTampil` dan kunci atau nilai `id` di `revisiSlip` wajib kosong atau hanya ID fixture P92. Tes negatif memakai koneksi palsu yang gagal bila query sempat dikirim. Pembersihan hanya menghapus ID Crew, Outlet, aktor, undangan, dan audit undangan milik fixture; pemeriksaan kebersihan diulang sesudah pembersihan.
- Dua koneksi nyata kini menguji penutupan aktif seperti payload Edge (`hrd_p54_tutup` dengan snapshot beku dan `revisiSlip`). Koneksi penutup menyimpan versi 1–2, isi slip terbaru, dan arsip aktual sebelum commit. Revisi usang menunggu kunci periode; sesudah penutup commit, revisi ditolak dan seluruh versi, isi slip, serta arsip identik dengan catatan sebelum commit. Jalur penutupan lama tanpa `revisiSlip` tetap diuji.
- Pembanding akhir tidak memakai `tanda` atau calon slip dari jalur P92 untuk baseline. Dalam transaksi rollback, jalur main membaca sumber dan tanda sendiri lalu menghitung calon slip; jalur P92 membaca dan menghitung sendiri. Sumber, tanda, calon, dan hasil akhir penuh dibandingkan, dengan pengecualian hanya `overlay.slip.*.terbit_pada`. Asersi lama dipertahankan.
- Uji regresi sengaja: data sintetis di transaksi rollback dan uji ujung-ke-ujung dengan satu Crew sintetis di database khusus ditolak sebelum fixture ditulis; baris sintetis dihapus tepat berdasarkan ID. Mutasi sementara yang melewatkan `revisiSlip` membuat tes tutup aktif gagal; mutasi yang menambah field hanya pada Baca awal P92 membuat pembanding independen gagal walaupun asersi akhir lama lolos. Mutasi guard jalur membuat tes negatifnya gagal sebelum Docker. Semua fungsi dan berkas dipulihkan.
- Tes P92 lulus. Suite pgTAP pada proyek `ssn-p92-test` yang baru dan terisolasi lulus 3.551 tes di 91 berkas, termasuk seluruh P15; tiga tes handler Edge lulus. Langkah P92 di CI dipindah ke tepat setelah Supabase CI dibuat, sebelum pgTAP.

Tidak ada perubahan kode produksi. Pengukuran waktu 60 Crew tidak diulang karena tidak ada perubahan fungsi produksi. CI remote, runner Linux, Staging, dan Production belum diverifikasi.

## 6 · Revisi tinjauan kedua: penulisan di transaksi yang sama (temuan 1)

**Masalah.** Jalur cepat `hrd.p92_revisi` memakai ulang hasil Baca bila `pg_current_snapshot()` sama. Pada REPEATABLE READ snapshot tetap sama walau transaksi itu sendiri menulis di antara Baca dan revisi, sehingga tanda usang lolos dan slip basi terbit.

**Perbaikan.** Fungsi baru `hrd.p92_penulisan_sendiri()` menjumlah insert, update, dan delete milik transaksi berjalan (`pg_stat_get_xact_tuples_*`) pada tabel skema `hrd` dan `public`. Angkanya masuk konteks Baca sebagai `penulisan` dan dibandingkan lagi di revisi; beda berarti validasi jatuh ke pemeriksaan penuh seperti sebelumnya. Dipilih daripada sidik per tabel karena penulisan ke tabel mana pun yang memengaruhi tanda ikut tertangkap. Bila `track_counts` mati, hasilnya null dan validasi selalu jatuh ke pemeriksaan penuh (aman, hanya lebih lambat).

**Jalur normal tidak berubah.** Tiap RPC dari Edge berjalan di transaksi sendiri, jadi hitungan di Baca dan di revisi sama-sama 0 dan jalur cepat tetap dipakai selama snapshot sama. Tes 11 pgTAP (satu panggilan sumber per Baca plus revisi) tetap lulus.

Tidak ada migrasi yang sudah di `main` diubah; perubahan hanya di `20261221009200`. Hak fungsi baru dicabut dari semua peran.

## 7 · Revisi tinjauan kedua: penjadwal Berkah vs cek database bersih (temuan 2)

**Masalah.** Cron `hrd-kunci-voucher-berkah` berjalan tiap jam dan `hrd.berkah_siapkan` menambah baris `hrd.berkah_bulan`. Di `tests/p92-periode-gaji.mjs` cek "database bersih" pertama berjalan sebelum cron dijeda, dan job yang sudah terlanjur berjalan tidak ditunggu. Di CI database baru, baris itu bisa muncul antara migrasi dan tes, sehingga tes gagal dengan "berisi data selain bawaan".

**Perbaikan (hanya di skrip uji; migrasi Berkah di `main` tidak diubah).**
- Cek bersih sebelum isolasi dihapus. `matikanCron()` kini: catat job aktif, jeda semuanya, tunggu job `cron.job_run_details` berstatus `starting` atau `running` yang prosesnya masih hidup (maksimal 30 detik, lalu tes berhenti), baru cek bersih.
- Baris `hrd.berkah_bulan` yang kosong (`salin_dari is null` dan `revisi=0`, hasil penjadwal tanpa pengaturan pengguna) tidak dihitung sebagai data asing. Baris yang punya pengaturan, atau yang menyalin bulan lain, tetap dihitung; baris `berkah_outlet`, `berkah_voucher`, dan `berkah_hasil` tetap dilarang apa pun isinya.
- Dua tes pengaman baru di transaksi rollback: baris bulan kosong diterima, baris bulan `revisi=1` ditolak.
- Pemulihan cron tetap di `finally`, jadi job aktif dipulihkan juga bila cek gagal.

Pilihan lain (`PGOPTIONS` di CI plus syarat baru di migrasi 005600 dan 005603) dibuang karena mengubah migrasi yang sudah ada di `main` dan hanya menutup CI, bukan database uji lokal.

## 8 · Revisi tinjauan kedua: penolakan tak tertangani saat gagal dini (temuan 3)

**Masalah.** Di `tests/p92-periode-gaji.mjs`, promise `menungguBonus` (revisi yang menunggu kunci) dibuat lalu skrip menunggu `tungguKunci`. Bila koneksi revisi putus selagi `tungguKunci` masih berjalan, promise itu ditolak tanpa penanganan. Node mematikan proses seketika, sehingga blok `finally` (hapus fixture, pulihkan pg_cron, cek bersih) tidak berjalan.

**Perbaikan.**
- `menungguBonus.catch(() => {})` dipasang tepat setelah promise dibuat. Galat aslinya tetap muncul ketika promise itu di-`await` pada alur normal.
- Titik gagal terkendali `P92_UJI_GAGAL=revisi-putus` (hanya dibaca skrip uji): memutus backend `p92-revisi` yang sedang menunggu lalu membiarkan `tungguKunci` gagal dini.
- Skrip baru `tests/p92-pengaman-gagal-dini.mjs` menjalankan tes utama dengan titik gagal itu, lalu memastikan: kode keluar bukan 0, galat yang tampil adalah galat awal (`tidak menunggu kunci periode`), tidak ada kata unhandled, job pg_cron aktif sama dengan sebelumnya, tanpa sisa fixture (Crew, Outlet, akun uji, undangan, audit akses, tarif), dan tanpa koneksi `p92-%` tersisa.
- Penjaga proyek uji (`proyekUji`, `koneksiDockerLokal`) dipindah ke `tests/p92-docker-lokal.mjs` agar kedua skrip memakai penjaga yang sama; isinya tidak berubah.
- CI menjalankan skrip baru sesudah tes P92 utama.

## 9 · Revisi tinjauan ketiga: Baca harus bisa dipanggil sebagai service_role (blocker)

**Masalah (kesalahan saya pada bagian 6).** `public.hrd_p92_baca` berjalan sebagai pemanggil, padahal bagian 6 membuatnya memanggil `hrd.p92_penulisan_sendiri()` yang hak eksekusinya dicabut dari `service_role`, dan `service_role` tidak punya `usage` pada skema `hrd`. Edge memanggil Baca sebagai `service_role`, jadi halaman Periode gaji akan gagal `permission denied for schema hrd` setiap kali bulan terbuka punya slip. Tes lolos karena dijalankan sebagai pemilik (psql admin dan pgTAP).

**Perbaikan.** `public.hrd_p92_baca` menjadi `security definer` dengan `search_path=''`, sama seperti `hrd_p54_sumber` dan `hrd_p92_revisi`. Dipilih karena paling sempit: `service_role` tidak diberi akses skema `hrd` atau hak pada fungsi `hrd.*`. Pemeriksaan aktor tetap lewat `hrd_p54_sumber`. Hak publik tidak berubah: hanya `service_role` yang boleh mengeksekusi, `anon`, `authenticated`, dan `public` tidak. Perubahan hanya di migrasi 20261221009200.

**Tes.** pgTAP memanggil Baca di bawah `set local role service_role` dan skrip `tests/p92-periode-gaji.mjs` memanggil Baca di sesi psql baru dengan `set local role service_role`, seperti Edge. Catatan penting: pada pgTAP panggilan `service_role` harus dilakukan sebelum panggilan pemilik mana pun dalam transaksi yang sama. Ekspresi plpgsql yang sudah dibangun oleh pemilik dipakai ulang tanpa pemeriksaan hak lagi, sehingga tes yang urutannya terbalik lolos padahal salah (saya sempat mengalaminya).

## 10 · Revisi tinjauan ketiga: klausa waktu efektif penolakan kembali teruji

Tes "Penolakan yang mulai berlaku" menyisipkan `hrd.p48_putusan` di transaksi yang sama dengan revisi. Sejak bagian 6, penyisipan itu menaikkan penghitung penulisan, sehingga revisi ditolak oleh cek penulisan sebelum klausa `d.dibuat>dibaca` di `hrd.p92_revisi` dievaluasi. Klausa waktu tidak lagi teruji. Tidak ada perubahan kode produksi; hanya tes.

Tes kini menyamakan penghitung penulisan dan snapshot secara sengaja dan menurunkan `waktu` baca dari waktu putusan itu sendiri (satu detik lebih awal), sehingga satu-satunya alasan menolak adalah klausa waktu. Satu tes tambahan memastikan prasyarat itu (snapshot dan penghitung sama, waktu putusan lebih baru dari waktu baca).
