# QA P14u — Maskot dan logo bersih

| Kriteria | Bukti |
| --- | --- |
| Maskot dan logo | PNG yang dilayani aplikasi identik dengan acuan. Masuk dan menu samping terbuka memakai logo lengkap 920×470. Sidebar laptop yang diciutkan tetap menampilkan maskot selebar 32 px. Tes logo turut memeriksa transparansi dan bagian wajah yang tetap putih. |
| Label Owner | Keputusan 5 Desember membatalkan Management. Selisih `apps/`, `packages/`, `supabase/` dan `tests/` terhadap `origin/main` tinggal dua gambar dan tes P14u untuk maskot/logo. |
| Tangkapan | Masuk 1280, menu samping terbuka 1280, dan menu samping 360 terang serta gelap ada di [qa-screenshot/p14u](qa-screenshot/p14u/). Tangkapan label di Pengguna dihapus. |

Typecheck, lint, dan build lulus. Sebanyak 33 tes P14u, logo, Masuk dan Akses lulus di Chromium 360/1280 serta WebKit 360 dengan satu worker.

Login Google sungguhan, perangkat fisik, dan Staging belum diverifikasi.
