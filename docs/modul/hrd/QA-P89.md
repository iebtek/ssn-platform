# QA P89 · Revisi uji Alur 1 Putaran 1

Supabase lokal jalur 2 dan data sintetis. Layar utama diuji di Chromium 1280×720, Chromium 360×800 dan WebKit 360. Popup Verifikasi pengajuan juga diuji pada 360×520.

| Butir | Hasil lokal | Bukti |
|---|---|---|
| BUG-45 | Kedua kotak toleransi berjarak dan sejajar dengan selisih garis bawah ≤ 1 px | Tes `p89-bug45-jam-kerja` dan regresi simpan/batal `p50-jam-kerja` |
| BUG-46 | Nama lama diformat di daftar/rincian dan masih bisa dicari dengan spasi asli. Fokus tanpa edit tidak mengaktifkan Simpan. Enter memformat isi dan kiriman. | Tes `p89-nama` dan tiga contoh domain, ditambah ekspor dan slip pada `p54-periode-gaji` |
| BUG-47 | Kisi 12 bulan, bulan tanpa data, perpindahan tahun dan reset Semua bulan diuji. Regresi mencakup Riwayat absen, Periode gaji, Verifikasi dan tiga layar Seblak Berkah. | `p89-bulan`, `p47-riwayat-banding`, `p54-periode-gaji`, `p56-seblak-berkah` |
| BUG-48 | Judul, tahapan HP tertutup, ringkasan empat angka, tautan dan pengukuran Temuan lulus. Aksi Owner, HRD, Finance, dan kondisi tutup diperiksa. | `p89-gaji` dan `p54-periode-gaji` |
| BUG-49 | Kompensasi tetap punya pemilih penerima. Tombol Batal/Tolak sejajar pada HP. Escape mengembalikan fokus. Alasan kosong/spasi menahan Tolak. Kaki terlihat pada HP pendek. Popup shift Freelance menampilkan status dan alasan wajib. Owner bisa membuka Setujui dan Tolak. | `p89-popup` dan tangkapan sebelum/sesudah |
| BUG-50 | Empat panel, enam kondisi absensi, tautan baris, peringatan jadwal, warna foto kuning dan saran tutup tanpa jam diperiksa. Server mengelompokkan foto, temuan, pengganti, serta onboarding. | `p86-beranda-jadwal` dan `p89_rincian_beranda.test.sql` |
| BUG-51 | Latar Batalkan rencana sama persis dengan merah utama. Teks putih di kedua tema. Kontras tautan Beranda HRD 5,88 terang dan 6,85 gelap. | `p86-beranda-jadwal` dan tangkapan tombol aktif |

## Perbandingan dengan mockup

- Periode gaji, satu layar awal tanpa gulir. Baris Temuan yang terlihat utuh berubah dari 1 ke 5 pada 1280×720, dan dari 0 ke 3 pada 360×800. Mockup mengukur 4 dan 3. Aplikasi mencakup kerangka navigasi, status dan data sintetis. Kolom status tetap kedua saat tabel digeser.
- Beranda HRD. Perbandingan per bagian dicatat di DEV. Perbedaan yang diminta PM adalah Anjuran tutup tanpa jam. Nilai angka, tahun dan tanggal pada mockup adalah contoh.
- Dialog Jam kerja, pemilih bulan, formulir nama dan keputusan diperiksa di kerangka aplikasi. Form Jam kerja tetap menampilkan tanggal bersama, alasan, dan bilah tombol. Popup keputusan memuat bidang tambahan sesuai jenis data.

Tangkapan layar [QA P89](qa-screenshot/p89/) memuat tampilan terang dan gelap. Hanya data sintetis digunakan.

## Hasil pemeriksaan

- Typecheck, lint, tes unit dan build lulus. Tes unit mencatat 834 lulus dan 2 dilewati. Lint mencatat tiga peringatan lama pada contoh dokumentasi.
- Migrasi dari basis data kosong berhasil. Migrasi akses Owner P88 `20261221008803` berjalan sebelum agregat Beranda P89 pada pengujian awal, sewaktu nomor migrasinya masih `20261221009000`. pgTAP lulus 3.446 pemeriksaan dalam 90 berkas, termasuk 11 pemeriksaan agregat dan akses P89. Seed CK lama ditolak oleh pemeriksa Purchasing lokal. Tes P89 memakai data sendiri dan lulus tanpa seed itu.
- Playwright lulus 438 skenario unik di tiga konfigurasi browser, 3 dilewati. Putaran gabungan pertama mencatat 422 lulus dan 13 gagal. Dua belas kasus Seblak Berkah mencari pemilih bulan lama, dan satu kasus Rekap di WebKit sempat gagal membuka pemilih setelah pindah halaman. Penyesuaian pada kedua tes lulus dalam 18 uji terarah, termasuk tiga skenario simpan Freelance Owner.
- Owner membuka **Setujui** dan **Tolak** di popup P89. Tes P51 menyimpan jam pulang manual dan menolak shift terbuka lewat layar sebagai Owner. Tes SQL P51 juga membuktikan persetujuan dan pencatatan pelaku Owner. Putusan Rekap dan simpan Tunjangan/Penyesuaian lolos regresi P88/P55.
- Delapan skenario penerimaan yang mencakup ketujuh BUG gagal pada build awal, pada pemeriksaan yang dituju. Ukuran sebelum/sesudah dan tangkapan popup disimpan. Navigasi keyboard penuh di WebKit macOS memakai Option+Tab.

## Batas uji

Perangkat fisik, login Google, Staging dan Production tidak diuji. Tiga skenario Edge Periode gaji dilewati karena runtime Edge tidak dijalankan. Bukti ambang pagination memakai tes regresi Seblak Berkah dan Rekap gaji, sedangkan pengecekan di setiap menu pemilih bulan belum dijalankan satu per satu.

## Uji ulang CI 49169663886

Seluruh 87 kasus yang tercatat gagal pada percobaan pertama atau ulang masing-masing profil CI lulus di lokal. Paket terarah menjalankan 297 kasus di Chromium 360, Chromium 1280, dan WebKit 360 dengan Supabase dan Edge contoh. Hasilnya 279 lulus dan 18 dilewati sesuai profil. Termasuk di dalamnya pagination, saklar Pengaturan jadwal, pendaftaran, Wallet, keputusan Owner Freelance, laporan CheckPoint dan kedua tema Beranda CK. Cek tipe, lint, build dan 834 tes unit lulus, dengan dua tes unit dilewati dan tiga peringatan dokumentasi lama pada lint. Paket penuh CI berjalan setelah push.

## Uji ulang CI 49173037553

Klik saklar Pengaturan Seblak Berkah gagal sebelum perbaikan di Chromium dan WebKit 360. Sesudah perbaikan, klik biasa pada 360×640 dan 1280 mematikan saklar, mengunci bonus, dan menyimpan pengaturan. Alur pemilih bulan dan salinan bulan depan juga lulus. Sebanyak 27 tes P56 dan 12 kasus pagination P88 Seblak Berkah lulus di tiga profil browser. Bukti data sintetis tema terang ada pada [360 px](qa-screenshot/p89/seblak-berkah-pengaturan-360-terang.png) dan [1280 px](qa-screenshot/p89/seblak-berkah-pengaturan-1280-terang.png).

Migrasi Beranda HRD dipindah ke `20261221009002` untuk memberi urutan setelah migrasi P88 `20261221009001`. Reset lokal dengan P88 `b17b6327` berhasil dan 3.455 pemeriksaan SQL lulus. Seed CK lama masih ditolak oleh pemeriksa Purchasing lokal. Skenario saklar dan salin bulan lulus 25 kali di Chromium dan WebKit pada profil CI dan HP 360×640. Lima pengulangan varian HP dilewati di profil laptop.

## Verifikasi gabungan P88 4289a3c0

Reset Supabase lokal jalur 2 menerapkan `20261221009001_hrd_pertahankan_atribut_slip.sql` sebelum `20261221009002_hrd_rincian_beranda.sql`. Sebanyak 3.466 pemeriksaan SQL lulus, termasuk tes slip historis P88 dan ringkasan Beranda P89. Penjadwal slip lokal lulus dengan Edge lama dan baru, termasuk denda historis TF 2, TF 1 beku, dan Penyesuaian yang dicatat satu kali. Seed CK lama tetap ditolak oleh aturan Purchasing. Tes memakai fixture terpisah.

Cek tipe, lint, build dan 834 tes unit lulus. Dua tes unit dilewati dan lint mencatat tiga peringatan lama. Pada Chromium 360, Chromium 1280 dan WebKit 360, 182 kasus browser lulus. Satu varian HP 360×640 dilewati di profil laptop. Cakupan meliputi P56 lengkap, klik saklar pada tinggi 900 dan 640, simpan dan salin bulan, PDF slip, Edge Periode gaji, Beranda HRD, pagination Seblak Berkah, serta aksi Owner di Rekap, Penyesuaian dan Freelance. Pratinjau, perangkat fisik, login Google, Staging dan Production belum diuji.
