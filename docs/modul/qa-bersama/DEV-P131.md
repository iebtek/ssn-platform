# DEV-P131 · Diagnosis P88 dan P46

## Lingkup

Tugas ini hanya mengubah dua spec diagnosis. Tidak ada perubahan aplikasi, SQL, workflow, fixture bersama, timeout, retry, atau konfigurasi keamanan.

## Commit

| Butir | Commit | Isi |
| --- | --- | --- |
| Diagnosis P88 | `83154d67` | Mencatat status, badan galat, durasi RPC, jumlah karyawan, dan jumlah kejadian absen saat RPC gagal. |
| Diagnosis P46 | `c9d1157c` | Mencatat event video, `readyState`, waktu video, status daring, dan status track pada selfie yang diberi label. |

## Diagnosis P88

Spec tetap memanggil RPC asli pada kasus URL panjang. Saat gagal, log diagnosis hanya berisi ringkasan sintetis. Badan respons tidak disalin mentah ke repo.

Reproduksi lokal jalur 2 pada WebKit 360 yang dijalankan sendirian menghasilkan temuan berikut.

- Alamat uji `2024-01` menerima HTTP 500.
- Kode PostgreSQL `57014` dengan pesan `canceling statement due to statement timeout`.
- Durasi sampai respons 8.504 ms.
- Database berisi 376 karyawan dan 77 kejadian absen.

Tes yang sama sebelumnya lulus 9/9 pada tiga profil browser lokal. Ini menunjukkan gejalanya kambuh dan bergantung pada beban eksekusi, bukan kegagalan asersi bulan. Pada CI historis #50263016804, kasus yang sama gagal pada Chromium 1280 dengan HTTP 500. Shard tersebut menjalankan 1.099 kasus lain yang lulus, dan kasus P88 tercatat dua percobaan dengan total 36,39 detik.

Kesimpulan teknisnya adalah RPC `public.hrd_p48_rekap` mencapai batas waktu kueri. Sumbernya berada di SQL/aplikasi. Tidak ada perbaikan tes P88 karena perubahan itu akan menyamarkan HTTP 500 yang sungguhan. Usulan untuk PM adalah meneruskan bukti ini kepada Owner untuk perbaikan kinerja RPC, indeks, atau rancangan perhitungan pada tugas aplikasi/SQL terpisah.

## Diagnosis P46

Pada empat skenario berlabel, pencatatan kamera menghasilkan urutan `loadedmetadata` lalu `playing`.

| Skenario | Status daring | `readyState` | Status track | Hasil |
| --- | --- | ---: | --- | --- |
| Selfie pertama | daring | 4 | `live` | `playing`, Potret aktif |
| Selfie kedua | daring | 4 | `live` | `playing`, Potret aktif |
| Selfie pertama | luring | 4 | `live` | `playing`, Potret aktif |
| Selfie kedua | luring | 4 | `live` | `playing`, Potret aktif |

Tidak ada event `pause` pada empat potongan log tersebut. Spec P46 lengkap lulus 36/36 pada Chromium 360, Chromium 1280, dan WebKit 360. Kasus yang memuat selfie kedua luring lulus 10/10 pengulangan WebKit.

Pencatatan sekarang juga berjalan ketika asersi tombol `Potret` aktif gagal. Galat dari pencatatan ditangkap sebagai catatan diagnosis dan galat asersi asli dilempar ulang, sehingga kegagalan diagnosis tidak menutupi gejala kamera.

Gejala `Potret` tetap nonaktif belum muncul pada tiruan kamera saat diagnosis awal. Bukti ini belum membuktikan penyebab di perangkat nyata atau pada kamera asli WebKit.

## Sisa untuk PM

- P88 menunggu perbaikan kinerja RPC/SQL oleh tugas aplikasi atau SQL yang terpisah. Jangan mengubah tes untuk menerima HTTP 500.
- P46 belum memiliki penyebab yang terbukti pada tiruan kamera. Uji kamera nyata di perangkat tidak dilakukan dari lingkungan ini.
- CI cabang penuh tiga kali berurutan dan CI `main` belum dijalankan oleh Codex.

## Tindak lanjut CI 51130646049

Job browser P88/P46 lulus. Job `check` gagal pada langkah P58 sebelum tes berjalan penuh karena Docker runner terkena `toomanyrequests: Data limit exceeded` saat menarik image `public.ecr.aws/supabase/edge-runtime:v1.79.5`.

Empat variasi `tests/p88-penjadwal-slip.mjs` dijalankan ulang di Supabase lokal jalur 2 dan semuanya lulus. Tidak ada perubahan kode atau workflow yang aman dan relevan untuk dibuat dari kegagalan registry eksternal ini.

## Perbaikan tinjauan Orchestrator

`selfie` sekarang merekam kamera sebelum memeriksa tombol `Potret`. Saat asersi `toBeEnabled` gagal, `diagnosisKameraAman` dijalankan lalu galat asersi asli dilempar ulang. Jika pencatatan diagnosis sendiri gagal, error itu hanya dicatat dan tidak menggantikan galat asli.

Eksperimen sementara memaksa atribut `disabled` pada tombol Potret di WebKit. Eksperimen menghasilkan log P131-P46 dengan `loadedmetadata`, `playing`, `readyState: 4`, dan track `live`, lalu tetap gagal pada asersi `toBeEnabled` dengan nilai diterima `disabled`. Baris pemaksa sudah dihapus sebelum commit.
