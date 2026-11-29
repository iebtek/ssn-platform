# QA P9r — Inventori Stok

Supabase lokal `ssn-ck-jalur-2`. Ekspor statis menghasilkan dokumen pengalih di folder lama dan halaman aplikasi di folder baru.

| Kriteria | Bukti |
| --- | --- |
| Judul dan label tabel Inventori Stok | Playwright membuka tautan lama lalu memeriksa judul dan tabel di alamat baru. |
| Parameter dan fragmen diteruskan | Tes memakai `?bahan=contoh%20ayam&filter=aktif&filter=minus#stok` dan memeriksa URL lengkap setelah navigasi. Alur Detail Stok memakai `?stok=` pada alamat baru. |
| Keseragaman daftar | 14 menu sidebar lulus pada 360 dan 1280, termasuk Inventori Stok. |
| Pratinjau Cloudflare | PM mengonfirmasi status HTTP 200 dan halaman pengalih tersaji di alamat lama. Navigasi dengan parameter dan fragmen diuji di Chromium lokal. |
| Referensi nama lama di aplikasi dan tes | Yang tersisa adalah halaman dan tes pengalihan, contoh gaya lama, serta nama area kartu Beranda yang dicatat di [DEV-P9r](DEV-P9r.md). |

Typecheck, lint, unit, dan build lulus. Playwright meluluskan 59 tes di Chromium 360 dan 50 di Chromium 1280. Dua benchmark 4G opsional dilewati. Regresi awal terkendala Storage lokal yang belum aktif dan port jalur 2 yang belum diterima tes P5. Pengujian ulang dengan Storage aktif dan port 60201 yang diizinkan lulus, termasuk alur unggah foto.

Tangkapan [360 px](qa-screenshot/p9r/inventori-stok-360.png) dan [1280 px](qa-screenshot/p9r/inventori-stok-1280.png) memperlihatkan judul dan pagination pada hasil pencarian kosong.

WebKit dan perangkat fisik belum diuji.
