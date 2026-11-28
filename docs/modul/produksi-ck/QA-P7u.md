# QA P7u · Tes CI stabil

| Pemeriksaan | Hasil |
| --- | --- |
| `tests/area.spec.ts`, WebKit 360, alamat aplikasi lama terisi | 35 lulus, tujuh skenario × lima, satu pekerja, tanpa percobaan ulang |
| `tests/area.spec.ts`, WebKit 360, alamat aplikasi lama kosong | 5 lulus, satu pekerja, tanpa percobaan ulang |
| Typecheck, lint, unit, dan build jalur 1 | Lulus. Dua varian build untuk tes alamat lama lulus. |

Pengujian peran memakai akun fiktif baru untuk setiap tes. Tiap tes memeriksa respons peran, tujuan navigasi, judul, dan pembatasan menu yang sama seperti sebelumnya. Inventaris dan temuan untuk C#2 ada di [DEV-P7u.md](DEV-P7u.md). Kejadian pengalihan HRD ke Outlet belum terulang secara lokal. CI untuk commit P7u, Staging, dan iPhone fisik belum diperiksa.

## Tindak lanjut tinjauan PM

- `akses.spec.ts`, `area.spec.ts`, dan `p1d.spec.ts` lulus 45 skenario di Chromium 360, Chromium 1280, dan WebKit 360. Varian alamat aplikasi lama kosong menambah 3 skenario lulus.
- Satu kegagalan jaringan pada `peran_saya` menampilkan Coba lagi di akar untuk HRD dan di CK untuk Inventory. Setelah klik, respons peran berhasil dan halaman tujuan tampil tanpa login ulang.
- Jam browser memicu dua pemeriksaan berkala. Pemeriksaan pertama gagal, pemeriksaan kedua berhasil, dan judul CK tetap terpasang sepanjang tes.
- Typecheck, lint, unit, dan kedua varian build lulus. Uji lokal mensimulasikan putus jaringan. Perangkat fisik dan Staging belum diperiksa.

Pada penajaman penanganan token, 48 skenario akses, area, dan callback serta 3 skenario alamat kosong lulus di tiga proyek. Uji terarah refresh token kemudian lulus lagi di ketiganya. Supabase lokal benar-benar menolak refresh dengan HTTP 400. Tes menahan pemeriksaan susulan dan memastikan pemeriksaan pertama membuka Masuk, menyimpan tujuan asal, serta tidak menampilkan tombol Coba lagi. Typecheck, lint, unit, dan build lulus.

Setelah penyesuaian halaman publik, 51 skenario akses, area dan callback serta 3 skenario alamat kosong lulus di tiga proyek. Tes baru memastikan penolakan refresh pertama membuat Team Outlet tetap tampil sebagai tamu di `/outlet/`. Skenario CK tetap memastikan pengalihan ke Masuk dan penyimpanan tujuan. Typecheck, lint, unit, dan build lulus.
