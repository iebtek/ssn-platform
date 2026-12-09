# QA P37 · Pengajuan M2

Semua bukti memakai data fiktif di jalur lokal 2. Pola layar mengacu pada bagian M2 mockup HRD v3 dan Pengaturan Wallet v3.

| Kriteria | Hasil dan bukti |
|---|---|
| Izin dan kuota ditegakkan di server | Lulus. SQL memeriksa Sakit H+2, hari ketiga dengan dan tanpa bukti, Izin pribadi lewat H+1, penanda Mendadak H-1, rentang sah, dan kuota yang mulai ulang saat berganti bulan. Tes domain juga memeriksa waktu masuk/pulang dan tenggat Banding. |
| Akses per peran dan bukti privat | Lulus untuk batas akses P37. Crew lain tidak dapat membaca pengajuan maupun menandatangani tautan bukti. HRD dan pengaju dapat mengakses bukti sesuai kebijakan; Manager tidak dapat mengakses foto kesehatan. Hak Manager memverifikasi mengikuti keputusan T1, dicatat di DEV. |
| Kompensasi dan transfer | Lulus. SQL menolak Staff, outlet lain, kompensasi ganda, dan transfer sebelum persetujuan atau tanpa bukti. Pengaju melihat hasil transfer. Browser memeriksa catatan penolakan dan bukti transfer wajib. |
| Akun Wallet outlet dan regresi supplier | Lulus dengan Wallet tiruan. Lima pemilih memisahkan akun outlet dari akun supplier. Kategori induk Beban Karyawan dipakai; kategori hilang menghentikan pencatatan. SQL menguji klaim tunggal, dan simulasi respons putus menguji pencocokan tanpa POST kedua. |
| Pemberitahuan dalam aplikasi | Lulus di SQL dengan fondasi P35 dipasang di database lokal. Pengajuan baru dikirim ke tiga peran pemeriksa, putusan dan transfer ke pengaju. Penampilan lonceng melalui rute resmi menunggu integrasi P35. |
| Data M4/M5 | Pengajuan tersimpan di aplikasi. Tidak ada operasi tulis Sheet. Pembacaan oleh M4/M5 dan retensi setelah tutup periode belum teruji. Panel absen dan cek jadwal mengikuti batas brief. |

## Pemeriksaan

- `pnpm typecheck`, `pnpm lint`, `pnpm test`, dan build jalur 2 lulus. Tes unit 676 lulus, 4 dilewati. Lint melaporkan dua peringatan pada skrip mockup lama.
- SQL jalur 2 lulus dalam dua putaran. Putaran pengajuan dan regresi Wallet supplier mencatat 89 pemeriksaan. Putaran dengan SQL pemberitahuan P35 mencatat 57 pemeriksaan, termasuk tiga asersi pemberitahuan P37. Kedua putaran mengulang sebagian tes.
- Playwright cabang langsung menemukan 404 untuk pengajuan karena katalog rute utama belum memuat P35. Pengujian layar diulang dengan katalog rute sementara di salinan QA lokal. Katalog itu hanya dipakai untuk verifikasi lokal. Validasi role dan bukti juga diperiksa secara terpisah di SQL.
- Putaran terakhir di salinan QA mencatat 36 lulus, 15 dilewati sesuai pengaturan profil. Ketiga profil menjalankan alur P37 dan regresi layar Wallet supplier. Simulasi HTTP Wallet berjalan sekali, sedangkan keseragaman daftar CK lulus di kedua profil Chromium.
- Verifikasi dibandingkan dengan Supplier pada 360 dan 1280 px. Tepi judul, pencarian, tabel, dan pagination sejajar di masing-masing layar. Lebar pencarian sama, 160 px di HP dan 224 px di laptop. Di laptop pagination keduanya berakhir di y=876. Di HP Verifikasi berakhir di y=884, sedangkan Supplier y=940 pada data uji dengan kepala dan filter yang lebih tinggi. Pagination Verifikasi berada di bawah kartu dan hilang untuk satu baris.

## Bukti layar

| Layar | HP 360 px | Laptop 1280 px |
|---|---|---|
| Pengajuan saya | [HP](qa-screenshot/p37/pengajuan-saya-360.png) | [Laptop](qa-screenshot/p37/pengajuan-saya-1280.png) |
| Menu Buat pengajuan | [HP](qa-screenshot/p37/buat-pengajuan-360.png) | [Laptop](qa-screenshot/p37/buat-pengajuan-1280.png) |
| Perizinan | [HP](qa-screenshot/p37/perizinan-360.png) | [Laptop](qa-screenshot/p37/perizinan-1280.png) |
| Banding | [HP](qa-screenshot/p37/banding-360.png) | [Laptop](qa-screenshot/p37/banding-1280.png) |
| Kompensasi Crew | [HP](qa-screenshot/p37/kompensasi-crew-360.png) | [Laptop](qa-screenshot/p37/kompensasi-crew-1280.png) |
| Verifikasi pengajuan | [HP](qa-screenshot/p37/verifikasi-360.png) | [Laptop](qa-screenshot/p37/verifikasi-1280.png) |
| Filter Jenis | [HP](qa-screenshot/p37/filter-jenis-360.png) | [Laptop](qa-screenshot/p37/filter-jenis-1280.png) |
| Dialog Tolak | [HP](qa-screenshot/p37/tolak-360.png) | [Laptop](qa-screenshot/p37/tolak-1280.png) |
| Kompensasi Finance | [HP](qa-screenshot/p37/kompensasi-finance-360.png) | [Laptop](qa-screenshot/p37/kompensasi-finance-1280.png) |
| Dialog Transfer | [HP](qa-screenshot/p37/transfer-360.png) | [Laptop](qa-screenshot/p37/transfer-1280.png) |
| Pengaturan Wallet | [HP](qa-screenshot/p37/pengaturan-wallet-360.png) | [Laptop](qa-screenshot/p37/pengaturan-wallet-1280.png) |

Kartu aturan formulir terlihat pada tangkapan Perizinan, Banding, dan Kompensasi Crew. P37 memakai dialog untuk detail dan tidak menambah komponen kartu ringkasan buka-tutup.

## Belum terbukti

Akses melalui menu dan lonceng P35 pada cabang terpadu, login Google nyata, kamera HP fisik, Wallet nyata, dan hasil CI. Data periode gaji serta impor nilai Sheet menunggu tahap peralihan.
