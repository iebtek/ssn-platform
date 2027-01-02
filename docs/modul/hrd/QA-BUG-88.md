# QA · BUG-88

Tangkapan mode terang dari aplikasi di Chromium dengan data uji fiktif. Lebar latar mencakup kedua tombol, jarak antartombol, bantalan, dan garis tepi. Ukuran sama saat opsi 2 nonaktif.

| Lebar layar | Lebar latar sebelum → sesudah | Opsi 2 terpilih | Opsi 2 nonaktif |
|---|---|---|---|
| 1280 px | 551 → 90,125 px | [Sebelum](qa-screenshot/bug-88/sebelum-1280.png) · [Sesudah](qa-screenshot/bug-88/sesudah-1280.png) | [Sebelum](qa-screenshot/bug-88/sebelum-1280-opsi-2-nonaktif.png) · [Sesudah](qa-screenshot/bug-88/sesudah-1280-opsi-2-nonaktif.png) |
| 360 px | 294 → 90,125 px | [Sebelum](qa-screenshot/bug-88/sebelum-360.png) · [Sesudah](qa-screenshot/bug-88/sesudah-360.png) | [Sebelum](qa-screenshot/bug-88/sebelum-360-opsi-2-nonaktif.png) · [Sesudah](qa-screenshot/bug-88/sesudah-360-opsi-2-nonaktif.png) |

## Hasil

- **Lebar, label, dan tampilan lulus.** Enam skenario Playwright pada Chromium 1280, Chromium 360, dan WebKit 360. Latar pas dengan isi, ID grup cocok dengan label, dan halaman tidak melebar. Segmen terpilih hitam, menampilkan centang, dan tetap setinggi 36 px. Opsi 2 nonaktif dengan opasitas 50%.
- **Pilih 1/2 dan Simpan lulus dengan data uji fiktif.** Ketiga profil menyimpan pilihan 2 lalu 1. Teks jadwal mengikuti pilihan, permintaan simpan membawa jumlah dan revisi yang benar, dan pesan tersimpan muncul.
- Regresi P123 dan P56 melalui jalur 3 lulus 17 tes. `test:e2e:cepat` lulus 6 di Chromium 360, disusul 5 di Chromium 1280 dan 6 di WebKit 360. Skenario khusus HP 360×640 dilewati di Chromium 1280 sesuai rancangan tes.
- `pnpm typecheck`, `pnpm lint`, `pnpm test`, dan build melalui `SSN_JALUR=3 pnpm jalur build` lulus. Lint mencatat 3 peringatan lama. Tes repo mencatat 934 lulus dan 4 dilewati.

## Belum terbukti

CI cabang, iPhone fisik, login Google, dan penyimpanan voucher ke basis data melalui layar belum diperiksa. Tes simpan memeriksa permintaan dan respons tiruan.
