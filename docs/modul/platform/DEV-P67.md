# DEV P67 · CI cabang lebih ringan

## Kondisi awal

Pemilih awal `scripts/ci/checks.py` diuji dengan jalur dari `git diff --name-only --no-renames BASE...HEAD` dan daftar spec dari pohon Git di HEAD masing-masing. P52 dan P59 memakai kedua induk commit penggabungan di `origin/main` supaya perubahan cabang yang sudah digabung tetap terlihat. Keluaran `specs=[]` berarti suite browser penuh.

| Cabang dan revisi | Durasi sebelum (dari brief PM) | Jalur yang masing-masing memicu suite penuh | Pilihan awal |
| --- | --- | --- | --- |
| P46 · `4eca0abd...d35626f6` | 67 menit · run 48798934263 merah | `apps/web/app/_hrd/absensi/*`, `apps/web/app/outlet/absen/page.tsx`, `apps/web/app/gaya/workspaces.ts`, tipe DB, `packages/domain/src/hrd/absensi*.ts`, migrasi `20261211004600_hrd_absensi.sql` dan `20261211004601_hrd_hasil_absen_wakil.sql`, SQL `p46_absensi.test.sql` | `[]` · 130 berkas spec tersedia |
| P52 · `4dfa8c10^1...4dfa8c10^2` | 42–85 menit | `apps/web/app/head-office/pengaturan-gaji/*`, `apps/web/app/gaya/workspaces.ts`, tipe DB, `packages/domain/src/hrd/tarif-gaji*.ts`, migrasi `20261211005200_hrd_tarif_gaji.sql`, SQL `p52_tarif_gaji.test.sql` | `[]` · 130 berkas spec tersedia |
| P59 · `0574ff37^1...0574ff37^2` | 87 menit | `apps/web/app/head-office/{data-karyawan,pengguna}/*`, tipe DB, migrasi `202612110059{00,01,02}_*.sql`, SQL `{bug12_pulihkan_akun,p15a_akses,p21b_hrd,p59_riwayat_akses,p59_terakhir_masuk,undangan}.test.sql`, helper `tests/p59-aksi-karyawan.ts` | `[]` · 131 berkas spec tersedia |

Tipe DB merujuk ke `packages/db/src/database.types.generated.ts`. Run P46 mencatat `check` gagal dan WebKit laptop lulus. Brief juga mencatat P66 63 menit dan `main` 106 menit.

## Pemilihan browser hasil P67

Setiap perubahan modul yang dikenali menambah spec-nya ke tiga spec bersama. Saat menu workspace berubah bersama layar yang dikenali, pemilih juga menjalankan regresi Area dan Gaya. Perubahan daftar workspace sendiri, komponen bersama, dependensi, workflow, serta jalur tanpa pasangan spec menjalankan suite penuh. Tipe database hasil generate mengikuti migrasi dalam diff. Tanpa migrasi, perubahan tipe sendiri memilih suite penuh.

| Cabang | Spec hasil replay dengan pemilih P67 | Jumlah |
| --- | --- | ---: |
| P46 | `akses-peran-ck`, `area`, `bersama-komponen`, `ck-tema-gelap`, `gaya`, `p14z-bilah-penjaga`, `p46-absen` | 7/130 |
| P52 | `akses-peran-ck`, `area`, `bersama-komponen`, `ck-tema-gelap`, `gaya`, `p14z-bilah-penjaga`, `p52-pengaturan-gaji` | 7/130 |
| P59 | `akses-peran-ck`, `akses`, `bersama-komponen`, `ck-tema-gelap`, `p14a-peran-purchasing`, `p15a-hrd`, `p15b-hrd-komunikasi`, `p21b-hrd`, `p22-onboarding`, `p28-onboarding`, `p32-tabel-hrd`, `p5-stok`, `p59-kelola-akses` | 13/131 |

Nama di tabel memakai akhiran `.spec.ts`. P59 mengubah `p5-stok.spec.ts`, jadi spec itu tetap dijalankan untuk P59. Migrasi dan tes SQL yang dipetakan memilih browser terkait dan tetap menjalankan seluruh pgTAP lewat `pnpm jalur test-db`. Push kode ke `main` tetap memilih semua pemeriksaan. Pengecualian lama untuk push yang hanya berisi dokumentasi tetap berlaku.

## Tes goyah

| Spec | Bukti dan kondisi yang sekarang ditunggu |
| --- | --- |
| P5 Stok | Run 48775559830 gagal di dua titik pemuatan detail. Perbaikan respons dokumen dari P59 dipertahankan. P59 juga mencatat satu kegagalan WebKit saat membuka Filter Status. P67 membatasi pengecekan ke tabel Inventori Stok dan menunggu opsi berlabel persis setelah filter dibuka. Penyebab kegagalan membuka filter WebKit belum terkonfirmasi. |
| P15a HRD | Run 48775559830 gagal saat bentuk tombol aksi berubah sebelum klik. P59 sudah menunggu status aksi dari akun. P67 menunggu status Menunggu pada baris pemohon dan tabel siap sebelum memilih aksi. Setelah persetujuan tes menunggu tabel selesai menyegarkan. |
| P15b Komunikasi | Run 48739740672 gagal menunggu teks hasil sinkron. Tes kini menunggu respons POST fungsi Edge dan memeriksa keberhasilannya. Pencarian Panduan menunggu tabel tampil dan siap. Tes simpan pilihan tab dan kartu menunggu perubahan atribut sebelum memuat ulang. Run 48738263723 juga mencatat pemilih aksi detail lama yang sudah disesuaikan P59. Penyebab laporan goyah pada kasus Broadcast belum terkonfirmasi. |
| P36 Maintenance | Tes sudah memeriksa respons daftar setelah simpan, tetapi sebelumnya hanya menjalankan uji kesiapan klik. P67 menunggu tabel laporan selesai memuat sebelum merekam respons penyegaran. Penyebab persis galat pada run lama belum terkonfirmasi. |
| P37 Pengajuan | Tes pengiriman nyata kini menunggu POST pengajuan berhasil sebelum mengambil nomor dan membuka lonceng HRD. Kasus dengan data contoh menunggu tabel siap sebelum mengecek pagination. Penyebab persis galat pada run lama belum terkonfirmasi. |

Log gagal job `check` pada 48798934263 kosong ketika dibaca. Catatan P36/P37 di brief menunjuk baris deklarasi kasus. Pemeriksaan log 48739740672, 48738516081, 48775559830, 48750020361, dan 48738263723 tidak menemukan lokasi galat kedua spec itu. Asersi bisnis tetap dipakai dan P67 tidak menaikkan timeout atau menambah retry.

## Menyalakan runner GitHub dan kembali ke laptop

1. Setelah repo public sesuai keputusan Owner, PM membuka **Settings → Secrets and variables → Actions → Variables**, lalu mengatur `CI_RUNNER=github`. Gunakan tombol **Run workflow** pada CI untuk uji cabang. Push `main` menjalankan CI dan Migrasi ssn-staging seperti biasa.
2. Periksa bahwa `check`, Chromium 1280, tiga bagian WebKit, penggabung laporan, fixture uji cadangan, dan ketiga job Staging berjalan di `ubuntu-24.04` bila langkahnya dibutuhkan. Saat fase browser ada paling banyak lima job per run. Runner public standar menyediakan 4 vCPU dan 16 GB RAM. GitHub Free menyediakan 20 job hosted bersamaan untuk akun. [Spesifikasi runner GitHub](https://docs.github.com/en/actions/reference/runners/github-hosted-runners), [batas paralel GitHub Actions](https://docs.github.com/en/actions/reference/limits).
3. Untuk Staging, periksa jenis koneksi yang sudah dipasang. Bila koneksi langsung hanya bisa dijangkau lewat IPv6, runner GitHub membutuhkan **Session pooler** Staging di port 5432. Pemeriksaan tujuan di workflow sudah menerima koneksi tersebut. [Panduan Supabase untuk GitHub Actions](https://supabase.com/docs/guides/deployment/ci/backups).
4. Jika GitHub gagal, PM memilih input **Pakai runner laptop untuk run ini** pada **Run workflow**. Untuk CI cabang gunakan `gh workflow run ci.yml --ref codex/p67 -f runner_laptop=true`. Untuk percobaan Migrasi ssn-staging di laptop gunakan `gh workflow run staging.yml --ref main -f runner_laptop=true`. Jalankan cadangan hanya dari ref repo sendiri yang dipercaya. Satu runner laptop berlabel `ssn` melayani job Chromium, WebKit, dan fixture secara bergiliran. Untuk pindah sementara pada semua run baru, PM dapat memilih `CI_RUNNER=laptop`.
5. Mode lama tetap berlaku selama saklar kosong. Fixture uji cadangan mengikuti pilihan eksplisit CI, sedangkan jadwal cadangan memakai pengaturan `CADANGAN_RUNNER` sendiri. P67 hanya menyiapkan kode. Aktivasi dan pemeriksaan run hosted menjadi langkah PM setelah repo public.

## Durasi

| Pembanding dari brief PM | Sebelum | Sesudah |
| --- | ---: | --- |
| P46 | 67 menit | Belum diukur ulang |
| P52 | 42–85 menit | Belum diukur ulang |
| P59 | 87 menit | Belum diukur ulang |
| P66 | 63 menit | Belum diukur ulang |
| main | 106 menit | Belum diukur ulang |
| P67 | Cabang baru | 61 menit 37 detik · suite penuh · run 48824197273 hijau |

[Run 48824197273](https://github.com/iebtek/ssn-platform/actions/runs/48824197273) pada `895a4e94` hijau dalam 61 menit 37 detik sejak dibuat sampai selesai (16:22:25–17:24:02 UTC). Total mencakup antre awal sekitar 3 menit dan antre tambahan job `check` sekitar 5 menit. Job `check` berjalan 41 menit 32 detik, WebKit (laptop) 19 menit 29 detik, dan `uji-cadangan / bukti` sekitar 1 menit.

Run ini menjalankan suite browser penuh karena P67 mengubah `.github/workflows/` dan `scripts/ci/`. Bukti pengurangan cakupan berasal dari replay `checks.py`: P46 dan P52 masing-masing 7 dari 130 berkas spec, dan P59 13 dari 131. Penghematan waktu CI per modul belum diukur.
