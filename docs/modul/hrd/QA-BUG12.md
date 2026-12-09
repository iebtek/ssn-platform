# QA BUG-12 · Pemulihan akun lama

- Reproduksi pada database lokal sebelum migrasi menghasilkan 11 kegagalan dari 16 pemeriksaan baru. RPC mengakhiri status resign Manager tetapi peran tetap hilang dan label akun tetap Nonaktif.
- Setelah reset database jalur 3 tanpa seed, seluruh pgTAP lulus, **2.019 pemeriksaan**. Tes baru mencakup kelima peran, riwayat tanpa peran dan peran yang berbeda, undangan yang belum pernah dipakai masuk, profil yang belum tertaut, akses sesi, label, blokir Gmail aktif ganda, serta jejak pelaku dan waktu. Kasus undangan yang dibuat belakangan dan Gmail login berbeda juga lulus setelah tinjauan kedua. Tes P21k untuk Gmail aktif ganda diperketat dari membiarkan aksi selesai tanpa membuka akses menjadi menolak aksi. Pemeriksaan undangan tanpa riwayat, profil milik karyawan lain, Crew dan Owner terakhir tetap lulus.
- Typecheck, lint, dan unit lulus. CI dan Staging menunggu verifikasi PM dan Owner.
- Build lulus. Spes Data Karyawan lulus **9/9** di Chromium 360, Chromium 1280, dan WebKit 360. Tes BUG-12 menguji label **Nonaktif** menjadi **Aktif**, peran tetap Manager, dan baris pemulihan menampilkan waktu serta **Oleh Owner**.
- Peninjau kedua memeriksa risiko undangan yang baru dibuat, Gmail profil yang berbeda, dan tampilan audit. Ketiganya ditangani. Pada putaran pertama, peran diambil saat riwayat dibuka. Revisi di bawah kini menyimpan peran saat aksi. Identitas pelaku tersimpan di database.

| Bukti | 360 px | 1280 px |
| --- | --- | --- |
| Label akun pulih | [HP](qa-screenshot/bug12/akun-aktif-360.png) | [Laptop](qa-screenshot/bug12/akun-aktif-1280.png) |

## Revisi peninjau PM

- Skenario P21k kembali memakai satu karyawan tanpa tautan. Versi sebelum revisi menyalakan undangannya dan hook token mengizinkan masuk. Versi revisi mempertahankan hasil `AKSES_DICABUT`, meskipun status kerjanya pulih. Tes Gmail ganda masih berjalan sebagai skenario terpisah.
- Tes BUG-12 melindungi Owner terakhir setelah undangannya pulih. Tes juga mengubah peran pelaku dari Owner ke HRD dan memeriksa bahwa riwayat lama tetap menyimpan peran Owner saat aksi. Playwright memeriksa baris historis tanpa snapshot tampil tanpa label **Oleh**.
- Katalog PostgreSQL menunjukkan enam fungsi API yang langsung atau lewat pembantu memanggil proyeksi memakai `security definer`. Pembantu `hrd.isi_riwayat` dan `hrd.proyeksi` tidak dapat dieksekusi langsung oleh `authenticated`. Tes memeriksa izin skema/fungsi dan batas unik `profil.undangan_id`.

Hasil akhir revisi di jalur 3: **2.023 SQL lulus** setelah reset bersih, **9 tes browser lulus** di Chromium 360/1280 dan WebKit 360, serta typecheck, lint, unit, dan build lulus. Peninjau kedua tidak menemukan penghalang baru. CI dan Staging belum diuji.

## CI 48227932716 percobaan 1

Suite pada runner laptop mencapai batas global 45 menit. Ringkasan mencatat 13 gagal (2 Chromium 1280, 11 WebKit 360), 13 lulus saat retry, dan 65 belum sempat berjalan. Kegagalan akhir tersebar pada alur CK, terutama detail PO/Faktur dan bilah aksinya. Kasus pemulihan akun BUG-12 tidak tercantum sebagai kegagalan. Pada P4 WebKit, dua percobaan CI masing-masing menghabiskan 68 dan 33 detik sebelum gagal, sedangkan pengulangan lokal lulus dalam 13 detik. CI memulai tiga worker dengan load 1 menit 6,05 dan mencatat peringatan durasi serta penghentian pekerja Edge selama suite. Log tidak cukup untuk memastikan penyebab masing-masing timeout.

Uji terarah pada versi `65583225` di jalur 3, satu worker tanpa retry, mengulang semua 13 kasus gagal pada profil asal. Hasilnya **2/2 Chromium 1280 dan 12/12 WebKit 360**, termasuk satu tes penjaga pemulihan akun. Kegagalan tidak muncul kembali, sehingga perubahan putaran ini hanya mencatat diagnosis. Lingkup suite, timeout, retry, dan isi asersi tetap sama. Hasil CI penuh masih perlu diverifikasi oleh pemantau setelah push.

## CI 48234803570 percobaan 1

Runner memilih laptop karena kedua runner tampak kosong dan antrean kosong. Pemilihan itu memakai status antrean, sedangkan load satu menit saat Playwright mulai sudah 35,57 pada 8 CPU dan Playwright memilih dua worker. Suite kembali mencapai batas 45 menit, dengan 3 kegagalan akhir di Chromium 1280, 6 lulus saat retry, dan 532 tes belum berjalan. Tiga kasus akhir (P4 Pembelian, P7k Kategori, P8c Konversi Faktur) masing-masing lulus tiga kali tanpa retry di Chromium 1280 jalur 3. Alur P15a dan penjaga BUG-12 juga masing-masing lulus dua kali di Chromium 360.

Untuk hasil flaky kartu Data Karyawan, eksperimen lokal menahan respons daftar secara terpisah. Setelah daftar siap, posisi tabel berubah dari 477,5625 ke 473,5625 px, sama dengan CI. Posisi dan tinggi kartu tetap identik. Tes kini menunggu daftar siap sebelum mengambil ukuran, dengan respons kartu tetap ditahan untuk diuji. Toleransi 1 px dan asersi yang lain tetap sama.

Suite lengkap menunggu CI ulang oleh pemantau. Batas CI tetap 45 menit. Data ini mengarahkan pemeriksaan ke kondisi runner ketika suite dimulai, sementara penyebab spesifik tiga kegagalan akhir CK belum bisa dipastikan.

Penantian kesiapan daftar lulus pada kedua keadaan kartu di tiga profil (**6/6**). Typecheck, lint, unit, dan build lulus.
