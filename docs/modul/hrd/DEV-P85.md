# DEV P85 · Diagnosis akses Staging P83

## Audit permintaan P83

P83 memakai `GET /v1/projects/{ref}/api-keys?reveal=true` dengan autentikasi Bearer untuk aksi `isi` dan `hapus`. Metode, jalur, parameter, serta bentuk daftar respons sesuai kontrak. Untuk token dengan izin terbatas, Supabase membedakan izin baca API Keys dan izin tambahan API Key Secrets untuk membuka nilai. Kode 403 pada pengisian P83 belum menunjukkan izin atau penyebab spesifik yang memicu penolakan. [Daftar kunci proyek](https://supabase.com/docs/reference/api/v1-get-project-api-keys), [Cara mengambil kunci lewat Management API](https://supabase.com/docs/guides/getting-started/api-keys).

Perbaikan terbatas pada penanganan galat klien. JSON rusak atau daftar berisi unsur selain objek sekarang menghasilkan pesan tetap. Penolakan HTTP memakai kode numerik yang divalidasi. Kegagalan koneksi, konfigurasi akses kosong, dan kunci yang tidak tersedia punya pesan masing-masing. Permintaan P83 dan pemilihan `service_role` lama tetap dipakai. Masker dipasang sebelum kunci diberikan ke klien Storage dan nilai tetap hanya di memori.
