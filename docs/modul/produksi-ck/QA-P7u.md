# QA P7u · Tes CI stabil

| Pemeriksaan | Hasil |
| --- | --- |
| `tests/area.spec.ts`, WebKit 360, alamat aplikasi lama terisi | 35 lulus, tujuh skenario × lima, satu pekerja, tanpa percobaan ulang |
| `tests/area.spec.ts`, WebKit 360, alamat aplikasi lama kosong | 5 lulus, satu pekerja, tanpa percobaan ulang |
| Typecheck, lint, unit, dan build jalur 1 | Lulus. Dua varian build untuk tes alamat lama lulus. |

Pengujian peran memakai akun fiktif baru untuk setiap tes. Tiap tes memeriksa respons peran, tujuan navigasi, judul, dan pembatasan menu yang sama seperti sebelumnya. Inventaris dan temuan untuk C#2 ada di [DEV-P7u.md](DEV-P7u.md). Kejadian pengalihan HRD ke Outlet belum terulang secara lokal. CI untuk commit P7u, Staging, dan iPhone fisik belum diperiksa.
