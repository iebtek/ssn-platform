# DEV P26 — CI susulan setelah penerusan

PM mulai dengan `./tunggu-ci.sh <run_id>` di `alat-pm/`. CI cabang tetap dimulai PM seperti biasa. Saat run merah memenuhi syarat penerusan P21h, pemantau menunggu proses Codex yang dibukanya. Jika agent selesai dan commit perbaikan sudah ada di origin, pemantau memakai run CI yang sudah tercatat untuk commit tersebut atau memulai satu run baru. Pemantau yang sama menunggu hasil akhirnya. Batas dua penerusan per cabang dan penanda `ci-resume-off` tetap berlaku.

- **TANYA** muncul jika laporan meminta jawaban atau agent berhenti tanpa push baru. Laporan tetap ada di `/tmp/ssn-pantau/laporan-C<n>.txt`.
- **GALAT** muncul jika proses agent gagal, mencapai batas 90 menit, commit hanya ada di laptop, giliran berubah, atau CI susulan tidak bisa dipastikan. Saat proses Codex sampai batas waktu, pemantau menyampaikan galat dan proses agent tetap berjalan.
- Sebelum mulai CI, alat memeriksa kembali pemilik, cabang, dan commit origin di bawah kunci agent. `ci-setelah-push.json` mencatat permintaan per cabang dan commit sebelum dikirim. Jika jawaban GitHub terputus, pemantau mencari run yang terlanjur masuk. Bila run belum terlihat, periksa GitHub sebelum PM memicu CI manual. Pengecekan ini mencegah dua pemantau lokal mengirim permintaan yang sama. Pemicu manual di GitHub yang terjadi persis bersamaan tetap berada di luar kunci lokal.
- Setelah agent dilepas menjadi **Siaga**, status panel berasal dari penugasan kini dan panel tidak membuka sesi lama. `cek-pm.sh` memakai pemeriksaan laporan yang sama dan mengabaikan laporan giliran lama.

Pemasangan mengganti dua berkas Python secara atomik dan menyimpan `.bak-p26`. Perintah shell memakai jalur yang sama. Proses pemantau Python yang sudah berjalan tetap memakai kode yang dimuat saat mulai. Panel menggunakan mekanisme muat ulang yang sudah ada. Pemantau baru memakai P26.
