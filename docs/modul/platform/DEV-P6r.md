# DEV P6r · Dua runner dan cadangan laptop

- CI memilih `ci` atau `ci2` dari `SSN_JALUR_RUNNER`. Runner GitHub selalu memakai `ci`. Jalur `ci2` memakai API 60501, pratinjau 4250, dan Playwright 4251. Penjaga alamat lokal di tiga spec menerima API baru.
- `CI_RUNNER` memilih tempat CI dan migrasi Staging. `CADANGAN_RUNNER` memilih tempat cadangan, Prod, uji pulih, dan pekerjaan bukti cadangan yang dipanggil CI. Kedua variabel menerima nilai `github` untuk Ubuntu 24.04 dan memakai laptop jika kosong atau `laptop`.
- Postgres uji pulih memakai nama kontainer per job dan port lokal 57432 untuk runner 1 atau 57433 untuk runner 2. Fixture Supabase tetap memakai 57420–57422. Grup konkurensi fixture mengizinkan satu pekerjaan bukti cadangan berjalan pada satu waktu.
- Job yang membuat dump menempatkan berkas sementara dalam folder privat per job di `RUNNER_TEMP`. Langkah `always()` membersihkan folder, Postgres uji pulih, dan Supabase fixture sesuai pekerjaan. Penjaga tujuan dan pemicu Prod tetap berlaku.
- Homebrew menyediakan klien PostgreSQL 17, age, dan AWS CLI. Linux tetap memakai pemasangan klien lewat apt. Langkah pemilihan runner dan jadwal malam ada di [panduan Owner](../../panduan/runner-laptop.md).
