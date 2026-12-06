# DEV P17 — Batas waktu dan runner cadangan CI

## Langkah 0

Job kecil `ubuntu-24.04` **diterima**. Run [47675517901](https://github.com/iebtek/ssn-platform/actions/runs/47675517901) dari commit `4dd7081` menjalankan satu job dalam 6 detik. Langkah `echo` berhasil dengan pesan `Runner Ubuntu P17 tersedia`. Job `check` dan `uji-cadangan` dilewati pada uji ini.

## Temuan antrean 6 Desember

Jam pada tabel memakai UTC supaya cocok dengan log GitHub.

| Run | Bukti dari waktu job |
|---|---|
| [47617166107 P0g](https://github.com/iebtek/ssn-platform/actions/runs/47617166107) | Pemicu 06.17.24. `check` baru mulai 06.50.45 di `laptop-owner-2` (33 m 21 d). `laptop-owner` menjalankan [47619620649 P14z2](https://github.com/iebtek/ssn-platform/actions/runs/47619620649) pada 06.47.00–06.55.23. Riwayat repo yang diperiksa tidak menunjukkan kedua runner sedang mengerjakan job sepanjang antrean P0g. Bukti cadangan P0g menunggu 15 m 12 d (07.36.10–07.51.22), sampai CI main putaran 1 selesai di runner pertama. |
| [47620859311 main, putaran 1](https://github.com/iebtek/ssn-platform/actions/runs/47620859311/attempts/1) | Pemicu 07.02.29. Job mulai 07.02.34 di `laptop-owner` (5 d). Putaran 2 diminta 07.58.16 dan mulai 07.58.58, sesudah [Migrasi Staging 47620859332](https://github.com/iebtek/ssn-platform/actions/runs/47620859332) selesai memakai runner tersebut pada 07.58.54. Putaran 3 diminta 08.49.09 dan mulai 08.49.24 di `laptop-owner-2` (15 d). Angka 107 menit memakai waktu pemicu putaran 1 dan waktu job putaran 3. |
| [47623583746 P14z3, putaran 1](https://github.com/iebtek/ssn-platform/actions/runs/47623583746/attempts/1) | Pemicu 07.35.05. Job mulai 07.36.52 di `laptop-owner-2` (1 m 47 d), sesudah P0g dan job `periksa` Staging (07.36.14–07.36.48). Putaran 2 diminta 08.49.14 dan mulai 08.49.37 di `laptop-owner` (23 d). Angka 74 menit memakai waktu pemicu putaran 1 dan waktu job putaran 2. |

Kedua runner mengerjakan job beririsan pada 07.02–07.36, 07.36–07.51, dan 07.59–08.26. Sekitar 08.26, GitHub memberi anotasi **“The self-hosted runner lost communication with the server.”** pada [P14z3 putaran 1](https://github.com/iebtek/ssn-platform/actions/runs/47623583746/job/145999907523) dan [main putaran 2](https://github.com/iebtek/ssn-platform/actions/runs/47620859311/job/146005773700). Putaran berikutnya diminta sekitar 23 menit kemudian. Job historis membuktikan waktu pakai dan putus koneksi tersebut. Tidak ada riwayat status online/idle atau telemetri mesin yang menjelaskan 33 menit antre P0g, tindakan restart, atau pemicu putus koneksi. Catatan restart layanan di STATUS berasal dari 29 November.

## Temuan uji browser

Nomor baris berikut dihitung dari keluaran `gh run view ID --attempt N --log`.

| Run | Durasi tes tiga proyek | Hasil |
|---|---|---|
| [47617166107 P0g](https://github.com/iebtek/ssn-platform/actions/runs/47617166107/job/145988475714) | 38 m 56 d | Baris 1226 mencatat 1.081 kasus dengan 2 worker. Baris 1533–1538 mencatat 994 lulus langsung, 3 lulus setelah diulang, 84 dilewati. |
| [47623583746 P14z3, putaran 1](https://github.com/iebtek/ssn-platform/actions/runs/47623583746/job/145999907523) | 35 m 13 d | Baris 1231 dan 1454 mencatat 1.090 kasus, 2 worker, 1.006 lulus. Job kemudian merah akibat putus koneksi. |
| [47623583746 P14z3, putaran 2](https://github.com/iebtek/ssn-platform/actions/runs/47623583746/job/146019615015) | 51 m 43 d | Baris 1293 dan 1714–1723 mencatat 1.090 kasus, 2 worker, 1.000 lulus langsung, 4 lulus setelah diulang, 2 gagal. Keduanya di WebKit 360. `p11l-alur-satu-hari.spec.ts:18` gagal menunggu Cetak pada alur Inventory, lalu retry menyentuh batas 120 detik (1516–1546). `p3-data-induk.spec.ts:50` gagal menunggu isian SKU pada dua percobaan (1564–1596). |
| [47620859311 main, putaran 1](https://github.com/iebtek/ssn-platform/actions/runs/47620859311/job/145991385831) | 41 m 53 d | Baris 1252 dan 1482–1556 mencatat 1.084 kasus dengan 2 worker. Alur Manager di `p11l-alur-satu-hari.spec.ts:18` menyentuh batas 120 detik dua kali. Skenario Lihat Faktur P14z2 lulus pada retry. |
| [47620859311 main, putaran 2](https://github.com/iebtek/ssn-platform/actions/runs/47620859311/job/146005773700) | Terputus sebelum selesai | Baris 1226 mencatat tes mulai dengan 2 worker. Baris 1320 mencatat langkah dibatalkan. Anotasi job mencatat putus koneksi. |
| [47620859311 main, putaran 3](https://github.com/iebtek/ssn-platform/actions/runs/47620859311/job/146019594965) | 52 m 03 d | Baris 1283 dan 1621–1628 mencatat 1.084 kasus, 2 worker, 996 lulus langsung, 3 lulus setelah diulang, 1 gagal. WebKit 360 `p14z2-cek-harga.spec.ts:233` menunggu panel Konfirmasi barang tambahan selama 5 detik pada dua percobaan (1512–1557). Bukti cadangan lulus. |

Dua suite 51–52 menit hampir seluruhnya beririsan di satu laptop (08.55–09.46), masing-masing memakai 2 worker. Pembanding dengan jumlah kasus serupa selesai dalam 13 m 41 d pada [revisi P14z3 47636088892](https://github.com/iebtek/ssn-platform/actions/runs/47636088892), 13 m 22 d pada [integrasi 47638415686](https://github.com/iebtek/ssn-platform/actions/runs/47638415686), dan 16 m 11 d pada [main 47640117730](https://github.com/iebtek/ssn-platform/actions/runs/47640117730). Main terakhir mulai bersamaan dengan migrasi Staging, yang selesai jauh sebelum browser. Ini menguatkan dugaan berebut sumber daya saat dua suite penuh jalan. Log tidak mengukur CPU, memori, aktivitas lokal agent, atau jaringan saat kejadian, sehingga kontribusi masing-masing belum terbukti.

PM berhasil mereproduksi gagal Cetak dan SKU dengan menunda respons 6 detik, serta dua gejala tes Faktur dengan penundaan 6,2 detik. Perbaikan menunggu kesiapan layar sudah masuk melalui P14z3 dan P14z2, lalu CI integrasi dan main hijau. Timeout retry di Rencana belum terkonfirmasi penyebabnya. Saya pertahankan batas worker yang sudah adaptif (3 saat beban rendah, 2 saat beban mencapai jumlah CPU). Log lama sudah memakai 2. Menguranginya lagi bisa memperpanjang durasi. Perubahan itu perlu pengukuran A/B, satu putaran sendiri dan satu putaran bersamaan, dengan beban laptop tercatat.

## Batas waktu dan pemilihan runner

- `check` 35 menit dari durasi CI penuh normal sekitar 21 menit. `pilih-runner` 3 menit untuk checkout dan permintaan API. `uji-cadangan` mewarisi batas 35 menit untuk bukti dan 40 menit untuk job cadangan dari workflow yang dipanggil.
- Migrasi Staging memakai 2 menit untuk `periksa` (sampel 14–34 detik), 7 menit untuk `migrasi` (57 detik–3 m 11 d), dan 4 menit untuk `auth` (47 detik–2 m 20 d), dari run 47620859332, 47640117700, dan 47672081068.
- `CI_LIMPAH` kosong melewati `pilih-runner`. `CI_RUNNER=github` langsung memilih Ubuntu. Saat limpahan aktif, pemilih membaca menit seluruh akun Owner untuk bulan berjalan UTC. Ia mencocokkan label laptop pada job CI dan Migrasi yang antre atau berjalan, dengan mengecualikan run sendiri. Jika ada laptop online kosong dan tidak ada job laptop yang menunggu, CI memilih laptop. Selain itu CI memilih Ubuntu apabila pemakaian di bawah 1.500 menit. Billing, status runner, atau antrean gagal dibaca berarti laptop. Status API adalah cuplikan saat dicek dan bisa berubah sebelum job dijadwalkan.
- Di Ubuntu, `check` memakai jalur Supabase `ci` dan cache Linux. Bukti cadangan tetap memakai pengaturan `CADANGAN_RUNNER` yang ada. Untuk uji penuh P17 tanpa mengubah pengaturan repo, input manual `uji_ubuntu_p17` hanya berlaku di cabang `codex/p17`.
- Anggaran uji penuh Ubuntu sekitar **20–35 menit untuk `check`** sebagai perkiraan awal dari CI penuh terukur dan batas baru. Tambahkan kira-kira **1 menit untuk pemilih** saat aktif. Satu job kecil Langkah 0 terukur 6 detik, yang dibulatkan menjadi 1 menit. Bukti cadangan biasanya ±1 menit dan memakai jatah Ubuntu hanya jika `CADANGAN_RUNNER=github`. Angka 1.500 adalah pemicu pindah ke laptop. Pemilih sendiri masih memakai menit Ubuntu dan beberapa run bisa membaca angka billing yang sama sebelum pemakaian terbaru tercatat. [Pembulatan per job](https://docs.github.com/en/actions/how-tos/monitor-workflows/view-workflow-runs/view-job-execution-time)

## Panduan Owner

Repo ini dimiliki akun pribadi. Pakai **fine-grained personal access token** yang akses repositorinya dibatasi ke **ssn-platform**, dengan izin berikut.

| Izin | Kegunaan |
|---|---|
| Repository permissions → **Administration** → **Read-only** | `GET /repos/{owner}/{repo}/actions/runners`. Akun pemilik token perlu akses admin repo. [Dokumentasi runner](https://docs.github.com/en/rest/actions/self-hosted-runners#list-self-hosted-runners-for-a-repository) |
| Repository permissions → **Actions** → **Read-only** | Membaca daftar workflow run dan job untuk menentukan antrean laptop. [Dokumentasi run](https://docs.github.com/en/rest/actions/workflow-runs#list-workflow-runs-for-a-repository) · [Dokumentasi job](https://docs.github.com/en/rest/actions/workflow-jobs#list-jobs-for-a-workflow-run) |
| Account permissions → **Plan** → **Read-only** | `GET /users/{username}/settings/billing/usage`, izin akun untuk membaca pemakaian Owner. Referensi endpoint ini mendukung fine-grained token pada akun dengan platform billing baru. Tutorial billing umum masih menyebut token klasik. Akses dengan fine-grained token asli repo ini menunggu verifikasi. [Referensi endpoint akun](https://docs.github.com/en/rest/billing/usage#get-billing-usage-report-for-a-user) · [Tutorial umum billing](https://docs.github.com/en/billing/tutorials/automate-usage-reporting) |

1. Di GitHub klik foto profil → **Settings** → **Developer settings** → **Personal access tokens** → **Fine-grained tokens** → **Generate new token**.
2. Beri nama token, misalnya `Status runner SSN`. Pilih masa berlaku dan akun Owner pada **Resource owner**. Di **Repository access**, pilih **Only select repositories** → **ssn-platform**.
3. Buka **Permissions**. Pilih tiga izin baca pada tabel. **Metadata** adalah izin dasar yang ditambahkan GitHub. Klik **Generate token** dan salin nilainya. [Panduan token GitHub](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens#creating-a-fine-grained-personal-access-token)
4. Di repo **ssn-platform**, buka **Settings** → **Secrets and variables** → **Actions** → tab **Secrets** → **New repository secret**. Isi **Name** dengan `RUNNER_STATUS_TOKEN`. Tempel nilai di **Secret**, lalu klik **Add secret**. [Panduan secret GitHub](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets#creating-secrets-for-a-repository)
5. Setelah PM memverifikasi kedua run cabang dan Owner siap mengaktifkan, buka tab **Variables** → **New repository variable**. Isi nama `CI_LIMPAH` dengan nilai `on`. Cek ringkasan job **pilih-runner** pada run berikutnya untuk melihat angka bulan ini dan pilihan runner. Hapus variabel untuk kembali ke pola laptop. [Panduan variabel GitHub](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-variables#creating-configuration-variables-for-a-repository)

## Perbaikan WebKit Ubuntu

Laptop lulus pada [47676625911](https://github.com/iebtek/ssn-platform/actions/runs/47676625911). Pada commit yang sama, [job Ubuntu 47678693774](https://github.com/iebtek/ssn-platform/actions/runs/47678693774/job/146174479141) berjalan di Ubuntu 24.04 Noble x64 (log 183–190). Playwright **1.65.1** memulihkan cache `playwright-Linux-X64-1.65.1` (1794–1802). `install-deps` selesai dengan ICU **74** dari Noble (2019, 2870). Unduh browser dilewati karena cache hit. WebKit 27.2 revisi **2388** di cache memanggil `libicudata.so.78` saat membuka MiniBrowser (3217).

Playwright memakai revisi 2388 untuk arsip Ubuntu 24.04 dan 26.04. Uji pilihan unduh menunjukkan masing-masing memakai URL `webkit-ubuntu-24.04.zip` dan `webkit-ubuntu-26.04.zip` tetapi nama direktori sama, `webkit-2388`. Pemeriksaan biner MiniBrowser dari arsip resmi 24.04 menemukan kebutuhan `libicudata.so.74`, `libicui18n.so.74`, dan `libicuuc.so.74`. Arsip 26.04 meminta ketiganya dalam versi 78. Ini membuktikan biner dari cache tidak cocok dengan Noble. Asal cache belum terkonfirmasi. [Pilihan arsip Playwright 1.65.1](https://github.com/microsoft/playwright/blob/v1.65.1/packages/playwright-core/src/server/registry/index.ts) · [Pustaka per distribusi](https://github.com/microsoft/playwright/blob/v1.65.1/packages/playwright-core/src/server/registry/nativeDeps.ts)

Linux kini memakai direktori browser khusus dan cache baru dengan ID distribusi, versi OS dari `/etc/os-release`, arsitektur, dan versi Playwright. `playwright install --with-deps chromium webkit` dijalankan juga saat cache hit. Log menampilkan OS dan URL arsip yang dipilih. Sebelum Supabase dimulai, langkah wajib mencoba membuka halaman dengan WebKit memakai viewport dan pengaturan sentuh yang sama dengan profil WebKit 360. Jika gagal, CI berhenti di langkah itu. Ketiga proyek, retry, dan cakupan tes tetap sama.

Pemeriksaan terpisah atas 347 blok kegagalan (rekap log 19248–19597) menemukan semuanya di WebKit 360 dan semuanya memuat galat ICU 78. Tidak ada kegagalan Chromium yang tercatat. Total suite 725 lulus dan 18 dilewati. Supabase, 1.561 tes SQL, fixture dan uji bersamaan, build, serta `uji-cadangan / bukti` lulus. Langkah tambahan untuk alamat aplikasi lama kosong dilewati setelah suite gagal. Perilaku WebKit pada tes aplikasi dan langkah alamat kosong masih menunggu CI berikutnya.

Chromium sendiri memakan sekitar 23 menit pada run itu (tes mulai 17.27.04 dan gelombang gagal WebKit mulai terlihat 17.50.06). Karena WebKit sebelumnya gagal sebelum menjalankan langkah tes, 27,6 menit suite lama belum bisa dipakai sebagai perkiraan suite Ubuntu yang sehat. Ukur pada run PM dengan batas P17 35 menit.

Verifikasi lokal memakai kontainer Ubuntu 24.04.4 Noble x64, Node 26.13.1, dan Playwright 1.65.1. Instalasi baru dengan `install --with-deps webkit` memasang ICU 74 dan mengunduh WebKit 2388 khusus Noble. `cek-webkit.mjs` berhasil menjalankan WebKit 27.2 dan membaca judul halaman uji. Suite aplikasi penuh dan durasinya masih menunggu runner GitHub.
