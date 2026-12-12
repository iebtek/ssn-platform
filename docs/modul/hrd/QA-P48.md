# QA P48 · Pemeriksaan dan rekap absen HRD

| Kriteria | Hasil dan bukti |
|---|---|
| Jam P47, bulan kalender, beberapa sebab pada hari yang sama | Lulus. Empat tes domain memeriksa jam yang dibayar, Banding jam kosong dan Telat, tanggal ganda, serta batas periode. SQL memeriksa semua sebab, ambang 20.00 dan 12 jam, lembur disetujui, serta jam kosong. |
| Foto privat dan hak putus | Lulus. SQL membuktikan Manager bisa membaca dan gagal memutuskan, Finance gagal membaca foto, dan Crew hanya mendapat bukti yang terkait sesinya. Browser membuka gambar privat dari antrean sebagai HRD dan memeriksa daftar baca saja sebagai Manager. |
| Foto belum diperiksa, Tolak, dan atribut | Lulus. Foto menunggu berbeda dari foto ditolak. Di browser, HRD memperbesar bukti, pindah Masuk/Pulang, menyimpan Apron, lalu menolak pasangan lain dengan alasan. SQL memeriksa alasan wajib, revisi basi, dan pembatalan seluruh batch saat satu bukti gagal. |
| Banding dan temuan independen | Lulus. SQL membuktikan Banding foto hanya membatalkan penolakan yang dirujuk. Riwayat Crew masih Perlu dicek sampai hari itu disahkan. Hasil yang diperiksa P54 tetap satu baris per hari. |
| Dashboard, Rekap, rincian, dan audit | Lulus. Browser memeriksa tabel Dashboard dan tautan Perlu pengganti. Di Rekap, filter Outlet dan tab Perlu dicek menampilkan sebab dekat Nama, Status kolom kedua, Sah terpilih dan Tolak dengan alasan. Rincian menampilkan 2 jam dari hari sah serta jejak keputusan HRD. |
| Ringkasan, tabel geser HP, dan pagination | Lulus. Browser memeriksa lebar dokumen 360 dan 1280 px, tabel temuan bergeser ke samping, serta total 312 jam dari 26 hari tetap sama ketika halaman tabel atau tab diganti. Pagination hilang pada tab yang kosong. |
| Alasan di lonceng Crew | Lulus. Browser melihat masing-masing satu alasan Tolak foto dan Tolak hari, membuka bulan terkait lewat tautan lonceng, lalu menemukan Banding. SQL memeriksa hanya akun Crew subjek yang mendapat pesan. |

## Hasil perintah

- `pnpm typecheck` lulus 4 tugas. `pnpm lint` lulus, dengan 2 peringatan lama pada JavaScript mockup. `pnpm test` lulus 3 tugas, termasuk 391 tes Vitest lulus dan 2 dilewati.
- `pnpm test:e2e:cepat tests/p48-pemeriksaan-absen.spec.ts` lulus 3 skenario pada jalur C#1. Matriks Playwright lulus 10 skenario dan melewati 2 pemeriksaan ukuran khusus Chromium di WebKit. Alur pemeriksaan dan pagination lulus di Chromium 360/1280 serta WebKit 360.
- Rekap dan Periksa foto dibuka berdampingan dengan Supplier pada 360 dan 1280 px. Tepi judul, cari dan tabel, lebar cari, posisi Kolom pada bilah atas, serta jarak pagination dari dasar kartu sesuai acuan. `tests/keseragaman-daftar.spec.ts` lulus di kedua lebar Chromium.
- 278 pemeriksaan pgTAP lulus pada enam berkas P46, P47, P48, P49, dan P51. Kedua migrasi P48 terpasang di database uji bersih pada port jalur C#1.
- `pnpm build` gagal membuka port proses internal Turbopack pada sandbox laptop. `pnpm build -- --webpack` lulus dan hasil ekspor itu dipakai untuk Playwright.

## Tangkapan layar tema terang

| Layar | 360 px | 1280 px |
|---|---|---|
| Dashboard HRD | [HP](qa-screenshot/p48/dashhrd-360.png) | [Laptop](qa-screenshot/p48/dashhrd-1280.png) |
| Periksa foto | [HP](qa-screenshot/p48/foto-360.png) | [Laptop](qa-screenshot/p48/foto-1280.png) |
| Perbesar foto dan atribut | [HP](qa-screenshot/p48/foto-besar-360.png) | [Laptop](qa-screenshot/p48/foto-besar-1280.png) |
| Tolak foto | [HP](qa-screenshot/p48/foto-tolak-360.png) | [Laptop](qa-screenshot/p48/foto-tolak-1280.png) |
| Rekap per orang | [HP](qa-screenshot/p48/rekapabsen-360.png) | [Laptop](qa-screenshot/p48/rekapabsen-1280.png) |
| Perlu dicek | [HP](qa-screenshot/p48/rekapabsen-cek-360.png) | [Laptop](qa-screenshot/p48/rekapabsen-cek-1280.png) |
| Tolak hari | [HP](qa-screenshot/p48/rekapabsen-tolak-360.png) | [Laptop](qa-screenshot/p48/rekapabsen-tolak-1280.png) |
| Rincian | [HP](qa-screenshot/p48/rekapabsen-rinci-360.png) | [Laptop](qa-screenshot/p48/rekapabsen-rinci-1280.png) |

## Belum diuji

- iPhone asli, kamera/GPS/offline HP asli, login Google sungguhan, data arsip Sheet, dan pengiriman Wallet nyata. Playwright memakai akun lokal dan foto contoh buatan.
- Alur Freelance sampai persetujuan shift sudah diuji di SQL. Alur tersebut di layar dan HP asli belum diuji.
- Pembekuan hasil, retensi foto, dan pengecualian Banding setelah tenggat pada periode resmi terbuka menunggu P54. CI dan pratinjau Staging mengikuti push serta urutan migrasi PM.

## Perbaikan CI 48996431672

- Artefak Chromium dan WebKit menunjukkan Rekap masih memuat saat baris yang dicari melewati batas lima detik. Sekarang filter Outlet diteruskan ke database sebelum kalender disusun. Hari tanpa kejadian atau pengajuan tetap membaca jadwal efektif dan lebih ringan dihitung. Uji lokal dengan 903 Crew fiktif mencatat Semua Outlet turun dari berhenti pada batas 40 detik menjadi 2,4 detik. Filter satu Outlet yang memuat tiga Crew selesai sekitar 9 ms.
- Regresi lokal P47/P48 lulus 79 pemeriksaan SQL, termasuk Crew yang absen lintas Outlet dan Alpa tanpa kejadian. Playwright P48 lulus 8 skenario pada tiga proyek dan melewati 1 cek ukuran khusus Chromium di WebKit. Typecheck, lint, tes unit, dan build Webpack lulus.
- Tiga kasus Potret P46 yang gagal pada WebKit CI lulus saat diulang di WebKit lokal. Hasil WebKit runner GitHub dan CI commit perbaikan masih menunggu pemantau.

## Revisi peninjau kedua

- 157 pemeriksaan pgTAP P47, P48, dan P51 lulus. Tes Freelance membuktikan kedua foto menerima status OK beserta pemeriksa dan waktu. P51 kemudian menyetujui shift, dan upaya mengubah foto ditolak. Tes ini menemukan benturan nama variabel waktu yang sudah diperbaiki di migrasi P48.
- SQL juga membuktikan hitungan Belum absen sesuai dengan Rekap untuk jadwal lintas Outlet dan izin sakit. Pembaca P54 menerima tanggal pertengahan bulan dan tetap mengambil temuan sejak tanggal 1 sampai akhir bulan.
- Tiga profil Playwright P48 menghasilkan 8 lulus dan 1 dilewati karena pengukuran Supplier khusus Chromium. Tautan Belum absen membuka daftar Crew terjadwal yang belum masuk. Dua tangkapan Dashboard diperbarui. Typecheck, lint berkas terkait, serta build Webpack lulus.

## Penyelarasan rentang foto Dashboard dan Periksa foto

- 47 pemeriksaan pgTAP P48 lulus pada database uji bersih. Kartu memasukkan foto umur 30 hari, mengecualikan foto umur 31 dan 45 hari, serta cocok dengan jumlah bukti menunggu dalam rentang daftar yang sama. Foto umur 45 hari tetap bisa dibuka dengan memilih tanggalnya.
- Playwright P48 lulus 8 skenario pada Chromium 360/1280 dan WebKit 360. Satu pengukuran khusus Chromium dilewati di WebKit. Tes memeriksa label 31 hari pada kartu. Tangkapan Dashboard 360 dan 1280 px diperbarui. Typecheck, lint berkas terkait, dan build Webpack lulus.
