# DEV P85 · Diagnosis akses Staging P83

## Audit permintaan P83

P83 memakai `GET /v1/projects/{ref}/api-keys?reveal=true` dengan autentikasi Bearer untuk aksi `isi` dan `hapus`. Metode, jalur, parameter, serta bentuk daftar respons sesuai kontrak. Untuk token dengan izin terbatas, Supabase membedakan izin baca API Keys dan izin tambahan API Key Secrets untuk membuka nilai. Kode 403 pada pengisian P83 belum menunjukkan izin atau penyebab spesifik yang memicu penolakan. [Daftar kunci proyek](https://supabase.com/docs/reference/api/v1-get-project-api-keys), [Cara mengambil kunci lewat Management API](https://supabase.com/docs/guides/getting-started/api-keys).

Perbaikan terbatas pada penanganan galat klien. JSON rusak atau daftar berisi unsur selain objek sekarang menghasilkan pesan tetap. Penolakan HTTP memakai kode numerik yang divalidasi. Kegagalan koneksi, konfigurasi akses kosong, dan kunci yang tidak tersedia punya pesan masing-masing. Permintaan P83 dan pemilihan `service_role` lama tetap dipakai. Masker dipasang sebelum kunci diberikan ke klien Storage dan nilai tetap hanya di memori.

## Diagnosis P85

Workflow menjalankan job khusus `diagnosis` hanya untuk pemicu manual dari `main`, dengan kredensial Management API yang sama. Tujuan dibaca dari entri Staging di repo lalu dicocokkan dengan sidik ref yang tercatat saat audit P85. Runner GitHub mencetak variabel langkah di log, jadi workflow diagnosis mengambil ref langsung dari repo. Bila ref dalam repo berubah, pemeriksaan berhenti sebelum tersambung. Env diagnosis hanya berisi token Management API. [Cara runner GitHub menampilkan detail langkah](https://github.com/actions/runner/blob/main/src/Runner.Worker/Handlers/ScriptHandler.cs).

Dua permintaan GET ke host HTTPS resmi memeriksa metadata proyek tertentu dan daftar metadata kunci dengan `reveal=false`. Izin kedua permintaan diperiksa terpisah. Klien hanya mengambil status HTTP, langsung menutup respons, serta menolak pengalihan dan tidak mencoba ulang. Setiap sambungan memakai batas waktu 10 detik, dan GitHub membatasi job dua menit. [Metadata proyek](https://supabase.com/docs/reference/api/v1-get-project), [Daftar kunci proyek](https://supabase.com/docs/reference/api/v1-get-project-api-keys), [Izin token](https://supabase.com/docs/guides/platform/personal-access-tokens).

Keluaran hanya berisi tahap, kategori tetap, dan kode HTTP bila valid. Proses keluar dengan kode 0 hanya bila kedua permintaan menerima HTTP 200. Penyebab penolakan 403 dilaporkan belum diketahui. Workflow mempertahankan `cek` sebagai pilihan bawaan, dan langkah P83 lama tetap menerima opsi izin dampak hanya untuk `isi`.

## Sisa untuk PM

Setelah CI cabang hijau, tinjau perubahan sebelum gabung. Sesudah gabung, Orchestrator menjalankan satu diagnosis baca saja dari `main`. Keputusan tentang perubahan akses atau pengisian contoh memerlukan izin Owner terpisah. Hasil kedua tahap hanya menunjukkan akses metadata pada saat permintaan.
