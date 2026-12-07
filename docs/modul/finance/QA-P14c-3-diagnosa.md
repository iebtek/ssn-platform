# QA P14c-3 — Diagnosis workflow Wallet Staging

Ketiga run [pasang](https://github.com/iebtek/ssn-platform/actions/runs/47808042089), [tahan](https://github.com/iebtek/ssn-platform/actions/runs/47808149448), dan [status](https://github.com/iebtek/ssn-platform/actions/runs/47808246843) masuk ke penangan galat generik. Artinya validasi awal lewat, tetapi log lama belum membedakan Edge dan database. [Run migrasi Staging](https://github.com/iebtek/ssn-platform/actions/runs/47806846605) sebelumnya berhasil melalui Supabase CLI.

Dugaan utama ada pada koneksi database yang dipakai workflow Wallet. Workflow cadangan menambahkan lokasi Homebrew PostgreSQL sendiri, sementara workflow Wallet sebelumnya hanya mencari `psql` di PATH. Skrip sekarang juga mencari instalasi Homebrew yang dipakai repo. Jika `psql` tersedia, verifikasi sertifikat menjadi dugaan berikutnya. Skrip Wallet mewajibkan `verify-full`; koneksi ini perlu sertifikat CA yang sesuai. Penyebab persis ketiga run belum terkonfirmasi. [Panduan TLS Supabase](https://supabase.com/docs/guides/platform/ssl-enforcement)

Tes tiruan membuktikan log hanya memuat tahap dan jenis galat yang aman untuk HTTP, TLS, koneksi database, Vault, dan antrean. Badan respons, keluaran mentah `psql`, URL koneksi, dan nilai rahasia tidak diteruskan. Tes juga memeriksa pencarian Homebrew di luar PATH, penolakan proyek lain, serta gerbang sebelum mode nyata. [Kode keluar psql](https://www.postgresql.org/docs/17/app-psql.html#APP-PSQL-EXIT-STATUS)

Delapan tes skrip Wallet, sebelas tes Auth Staging, dan empat belas tes CI lulus secara lokal. Workflow Staging dan Wallet asli belum dijalankan sebagai bagian dari diagnosis.
