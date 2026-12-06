# QA P17 — C#2, jalur 2

| Kriteria brief | Hasil | Bukti |
|---|---|---|
| 1. Batas waktu | Lulus cek workflow | `actionlint` lulus untuk CI dan Migrasi Staging. Batas `check` 35 menit, `pilih-runner` 3 menit, tiga job Staging 2/7/4 menit. Job bukti cadangan mewarisi batas 35 menit dari workflow yang dipanggil. |
| 2. Langkah 0 | Lulus di GitHub | [Run 47675517901](https://github.com/iebtek/ssn-platform/actions/runs/47675517901). Satu job Ubuntu lulus dalam 6 detik. |
| 3. Sakelar kosong | Lulus di laptop | Saat kedua variabel kosong, pemilih dilewati dan label `check` tetap `self-hosted, macOS, ARM64, ssn`. `ci`/`ci2` tetap ikut jalur runner. Bukti [47676625911](https://github.com/iebtek/ssn-platform/actions/runs/47676625911) pada `9235397`. |
| 4. Pemilih dan dua run | Unit dan laptop lulus. Ubuntu perlu diuji ulang. | `python3 -m unittest discover -s scripts/ci` lulus 12/12 termasuk 9 skenario pemilih. Semua laptop sibuk, laptop kosong, runner offline, antrean nyata, pemakaian 1.500 atau lebih, respons rusak, kegagalan API, dan prioritas override tercakup. `node --test scripts/ci/playwright-ci.test.mjs` 7/7. Eksekusi skrip tanpa secret menulis `runner=laptop`, sedangkan override menulis `runner=github`. |
| 5. Laporan dan panduan | Selesai | [DEV-P17.md](DEV-P17.md) memuat log tiap percobaan, izin minimum beserta referensi, langkah Owner, perkiraan menit Ubuntu, dan batas bukti. |
| 6. Pemeriksaan lokal dan push | Lulus lokal | `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build` lulus. `git diff --check` bersih. Cek diulang tanpa cache. Build Turbopack sempat macet dalam sandbox, lalu lulus dalam 8,45 detik saat diulang dengan izin lokal. Supabase jalur 2 dihentikan dengan penyimpanan data. |

## Verifikasi PM di GitHub

Jalankan kedua perintah bergantian setelah run pertama selesai. CI membatalkan run yang lebih lama jika keduanya berjalan bersamaan di cabang yang sama.

1. `gh workflow run ci.yml --ref codex/p17`. Pastikan `pilih-runner` dilewati, `check` berjalan di runner laptop, dan bukti cadangan hijau.
2. `gh workflow run ci.yml --ref codex/p17 -f uji_ubuntu_p17=true`. Pastikan `pilih-runner` mencatat **Runner: github** dan `check` berjalan di Ubuntu. Pastikan langkah **Pastikan WebKit bisa membuka halaman** hijau di job `browser-webkit` sebelum Supabase job itu dimulai. Cek start Supabase/Docker jalur `ci`, tes database, Playwright Chromium 360/1280 dan WebKit 360, serta bukti cadangan.

Run manual Ubuntu menguji jalur eksekusi penuh dengan override. Pembacaan API billing dan runner dengan token asli belum diuji. Setelah Owner memasang secret dan menjalankan limpahan, cek ringkasan `pilih-runner` untuk memastikan kedua API memberi data. CI penuh pada revisi WebKit menunggu PM sesudah push. Tes layar cepat dan tangkapan 360/1280 tidak dijalankan karena tidak ada perubahan layar atau spec.

## Putaran perbaikan WebKit Ubuntu

| Pemeriksaan | Hasil |
|---|---|
| Diagnosis run [47678693774](https://github.com/iebtek/ssn-platform/actions/runs/47678693774) | 347/347 kegagalan WebKit 360 memuat galat ICU 78. Chromium tidak memiliki kegagalan yang tercatat. Suite utama mencatat 725 lulus dan 18 dilewati. Tes SQL dan bukti cadangan lulus. Tes alamat kosong dilewati karena suite utama merah. |
| Pilihan arsip | Playwright 1.65.1 memilih arsip Noble pada Ubuntu 24.04. Biner resmi x64 Noble meminta ICU 74. Biner resmi Ubuntu 26.04 meminta ICU 78. Keduanya memakai revisi WebKit 2388. |
| Workflow dan pemeriksaan lokal | `actionlint`, tes Python 12/12, tes Node untuk pengaturan Playwright 7/7, serta `pnpm typecheck`, `pnpm lint`, `pnpm test`, dan `pnpm build` lulus. Pemeriksaan Turborepo dijalankan tanpa cache. Supabase jalur 2 dihentikan. |
| Peluncuran WebKit | Lulus di kontainer Ubuntu 24.04.4 x64 dengan Node 26.13.1 dan instalasi baru `playwright install --with-deps webkit`. Log mencatat ICU 74, unduhan arsip Noble, dan pesan **WebKit 27.2 berhasil membuka halaman uji**. Cek yang sama juga lulus di macOS di luar sandbox setelah proses browser dihentikan pada percobaan di sandbox. |

Jalankan ulang Ubuntu dari commit perbaikan dan lihat pesan **WebKit 27.2 berhasil membuka halaman uji** sebelum mulai suite. Periksa juga tiga proyek penuh, tes alamat kosong, dan bukti cadangan. CI GitHub setelah revisi belum dijalankan pada sesi ini.

## Revisi 7 Desember — Runner GitHub paralel

- `playwright test --list` menunjukkan 371 kasus Chromium 360 dan 361 Chromium 1280 di job utama, serta 358 WebKit di job kedua. Gabungan cocok persis dengan 1.090 kasus suite lama dan tidak ada kasus yang muncul di kedua job. Pemanggilan lewat skrip dengan `PW_CI_PART` kosong memakai argumen laptop lama.
- Dua laporan blob dari tes contoh lokal berhasil digabung menjadi HTML dan ringkasan, mencakup ketiga profil. Uji alamat kosong tetap dijalankan oleh `check` dengan ketiga profil.
- `actionlint`, 14 tes Python, 7 tes Node, `pnpm typecheck`, `pnpm lint`, `pnpm test`, dan `pnpm build` lulus. Tes Python juga memeriksa cadangan menit untuk laporan, bukti hosted, dan penghitung run aktif.
- PM perlu mengukur durasi `check`, `browser-webkit`, dan `laporan-browser` pada run Ubuntu berikutnya serta memastikan ketiga profil lulus, laporan HTML terbit, dan uji alamat kosong serta bukti cadangan selesai. Run Linux penuh dan waktu di bawah batas 35 menit belum terbukti pada revisi ini.

## Lanjutan 7 Desember — WebKit tiga shard

- Daftar Playwright lokal membuktikan shard 1/3, 2/3, dan 3/3 meliputi 120, 119, dan 119 kasus tanpa duplikat. Gabungannya identik dengan 358 kasus WebKit penuh.
- Simulasi ada tes gagal dan suite kehabisan waktu menghasilkan arsip WebKit parsial serta status gagal. Skrip gabung membuat HTML dari arsip Chromium dan arsip parsial, menuliskan dua bagian yang hilang, dan menandai laporan tidak lengkap. Uji tanpa arsip memberi status tidak lengkap tanpa mengaku menerbitkan HTML.
- `actionlint`, pemeriksaan Bash, 14 tes Python, 7 tes Node, `pnpm typecheck`, `pnpm lint`, `pnpm test`, dan `pnpm build` lulus. Supabase jalur 2 dihentikan. Tidak ada perubahan spek tes atau halaman aplikasi.
- PM menjalankan workflow hosted. Catat durasi tiga job WebKit (target <25 menit per job), laporan gabungan, dan hasil untuk kegagalan WebKit yang terlihat sebelum timeout run lama. Run PM juga membuktikan jumlah tagihan per job dan perubahan durasi Chromium. Semua ini belum terbukti dari QA lokal.

## Lanjutan 7 Desember — Run 47696823466

- Artefak lama memuat 8 snapshot penolakan nota dan 6 snapshot penolakan QC dari WebKit 1/3, serta 16 snapshot penolakan nota dari WebKit 2/3. Setiap penolakan terjadi sebelum respons Storage atau pratinjau. Perbandingan biner PNG membuktikan hanya CRC chunk `IDAT` yang berubah. Isi piksel, jenis gambar, dan ukuran tetap sama.
- Laporan HTML berhasil dibuat ulang dari tiga arsip WebKit asli run tersebut. Kedua arsip Chromium yang tidak tersedia tercatat pada ringkasan. Pemeriksaan workflow memastikan langkah kelengkapan hanya wajib saat semua job sumber sukses. Pemanggilan laptop tetap menjalankan tiga proyek. Hosted membagi Chromium 360/1280 tanpa mengubah filter.
- Pemeriksaan workflow, 14 tes Python, 7 tes Node, `pnpm typecheck`, `pnpm lint`, `pnpm test`, dan build jalur 2 lulus.
- Regresi WebKit macOS jalur 2 untuk sembilan spec memberi 24 lulus dan satu skenario khusus mode tanpa kunci dilewati sesuai konfigurasi. Satu kasus P14z3 gagal setelah unggah dengan pesan satuan tidak valid. Supabase lokal ternyata dipulihkan dari cadangan dengan migrasi terakhir `20261206000300`. Setelah menerapkan migrasi yang sudah ada `20261206000400` di jalur 2, kedua kasus P14z3 lulus saat diulang. Seluruh 15 kasus yang merah di GitHub lulus lokal setidaknya sekali. Log kedua shard GitHub menunjukkan migrasi tersebut sudah terpasang sebelum suite dimulai.
- Kontrol WebKit macOS 27.2 membaca kedua versi fixture. Artinya fixture lama bisa lolos di laptop meski checksum PNG salah. CI GitHub penuh pada revisi ini masih menunggu PM.
- Reproduksi Ubuntu 24.04.4 x64 dengan WebKit 27.2 memasukkan kedua PNG memakai input berkas sungguhan. PNG lama menghasilkan `EncodingError` saat `Image.decode()`. PNG baru berhasil didekode dan dikonversi menjadi JPEG lewat kanvas. Supabase jalur 2 dihentikan dan hasil Playwright sementara dibersihkan.
