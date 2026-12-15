# DEV P94 · Checkpoint Logistik di WebKit 360

## 1. Reproduksi awal

Worktree `codex/p94` mulai dari `c0da4181`, dengan gabungan P91 `4d296077` sebagai induk. Perbandingan `babde9d6..4d296077` hanya menunjukkan dua berkas brief. Kode, fixture, konfigurasi Playwright, dan workflow sama pada kedua revisi.

Metadata GitHub menunjukkan WebKit (3/3) gagal dua kali pada [CI main #49530864185](https://github.com/iebtek/ssn-platform/actions/runs/49530864185) dan lulus pada [CI P91 #49519755453](https://github.com/iebtek/ssn-platform/actions/runs/49519755453). Ketiga job memakai instance GitHub Actions yang berbeda. Rincian galat awal berasal dari brief Orchestrator karena unduhan log tanpa autentikasi ditolak GitHub dengan HTTP 403.

Di macOS ARM64, Node 26.15.0 dan Playwright 1.65.1 memakai Supabase lokal jalur 2. Runner GitHub memakai Ubuntu 24.04 x64. Tiga kasus lama lulus **36/36** di WebKit 360 dengan `--repeat-each=12 --workers=3`, tanpa retry. Kasus penolakan duplikat dan dua kasus goyah masing-masing lulus 12 kali. Shard pembanding memakai `CI=true node scripts/lokal/jalur.mjs test --grep-invert 'alamat kosong' --project=webkit-360 --shard 3/3`. Hasil shard dicatat di QA.

## 2. Sebab yang terukur

Percobaan WebKit pada build awal P94 menaruh catatan lewat formulir saat offline, menahan respons RPC pengiriman, lalu mengembalikan penolakan duplikat. Respons pembacaan kedua memuat catatan server untuk outlet yang sama.

| Kondisi sebelum respons pengiriman dilepas | Kiriman | Pembacaan data hari | Penolakan terlihat | Catatan server terlihat |
| --- | ---: | ---: | --- | --- |
| Koneksi tetap online | 1 | 2 | Ya | Ya |
| Offline lalu online lagi | 1 | 1 | Ya | Tidak |
| Offline lalu online lagi, diulang | 1 | 1 | Ya | Tidak |

Perubahan koneksi menjalankan ulang efek sinkronisasi dan menonaktifkan penanda `aktif` pada efek sebelumnya. Kiriman sebelumnya tetap diterima oleh penangan penolakan dan antrean ditandai, tetapi penyelesaian efek tersebut melewatkan `segarkan()`. Efek berikutnya melewati catatan yang sudah ditandai dengan penolakan. Akibatnya pengguna melihat penolakan, sementara data resmi belum muncul sampai layar membaca ulang data.

Urutan persis pada runner GitHub belum diketahui. Tes awal memakai satu putaran offline lalu online dan menghitung permintaan hari tanpa memeriksa penolakan atau isi respons. Percobaan terkendali membuktikan cacat aplikasi yang menghasilkan gejala sama. Percobaan itu mengubah koneksi sekali lagi saat RPC berjalan agar kondisi pemicunya bisa diulang.

## 3. Perbaikan

Efek Checkpoint membatalkan timer yang belum mulai saat koneksi berubah. Jawaban dari kiriman yang sudah berjalan tetap menyegarkan data untuk akun yang masih aktif di layar.

Tes memberi kondisi offline lewat tampilan, menyimpan antrean lewat formulir, dan menahan jawaban RPC sampai perubahan koneksi berikutnya terlihat. Respons penolakan membuat catatan resmi tersedia bagi pembacaan berikutnya. Tes memastikan pesan penolakan dan baris catatan resmi tampil dalam dokumen yang sama. Fixture halaman Playwright mengelola penutupannya, dan penghalang respons dilepas juga saat tes gagal.

## 4. Dua kasus goyah

Kedua kasus lulus 12 kali masing-masing sebelum perubahan dan 12 kali sesudah perubahan di WebKit 360. Kegagalan khusus runner GitHub belum terisolasi. Pemeriksaan posisi pemilih jam tetap mengukur kedua pilihan. Pemeriksaan kiriman saat antrean sibuk tetap menguji pesan tunggu, retensi isian, dan satu kiriman baru. Rinciannya ada di QA.

## 5. Pembuktian dan sisa untuk Orchestrator

Tes regresi baru gagal 3/3 di build awal pada pemeriksaan baris resmi setelah pesan penolakan sudah terlihat. Tes yang sama lulus 12/12 pada build perbaikan di WebKit 360, ditambah satu kali pada setiap profil Chromium 360, Chromium 1280, dan WebKit 360 dalam paket P91. Dua putaran shard 3/3 setelah perbaikan masing-masing mencatat 319 lulus, 0 gagal, dan 3 dilewati.

Orchestrator menjalankan CI cabang dan tinjauan kedua karena ada perubahan di aplikasi. [QA-P94](QA-P94.md) mencatat batas bukti lokal.
