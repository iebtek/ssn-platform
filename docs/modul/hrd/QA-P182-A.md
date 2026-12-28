# QA P182-A · Periode gaji, Jadwal, dan Periksa foto

| Kriteria | Hasil dan bukti |
| --- | --- |
| Periode gaji membuka Periksa foto sesuai bulan | **Lulus.** Playwright memeriksa tanggal yang dikirim ke layanan dan kedua ujung daftar pada November 1–30, Oktober 1–31, Februari 1–28 dan 1–29, serta bulan berjalan 1–29 Desember pada jam uji. Akses langsung dan tautan lama dari Beranda tetap memakai rentang bawaannya. Tanggal tautan yang tidak valid dan akhir bulan di masa depan diuji. |
| Bandingkan angka temuan dengan daftar | **Lulus pada data uji dengan cakupan yang sama.** Dua baris Crew menunggu di November cocok dengan angka Temuan 2. Sebelum perbaikan, daftar uji malah memuat tiga baris dari 29 Nov–29 Des. Periode gaji menghitung orang–tanggal Crew, Periksa foto juga memuat Freelance, dan Beranda menghitung bukti foto satu per satu. Detail cakupan ada di [DEV](DEV-P182-A.md). |
| Jadwal dimulai dari tanggal Berlaku mulai | **Lulus.** Tes fungsi memeriksa Senin, Rabu di tengah bulan, dan Rabu lintas tahun. Playwright memeriksa Analisa, kepala tabel, tanggal versi berikutnya, baris Terjadwal dan Kebutuhan, serta kasus Sabtu dan Minggu pada CK. Klik Selasa 29 Des mengubah indeks Selasa dari `1111111` menjadi `1011111` saat disimpan. Angka hari Senin tetap sama. |
| Saringan Penanda dengan komponen bersama | **Lulus.** Lima pilihan tampil. Luar radius menemukan penanda pada foto Pulang, GPS gagal bisa dipilih bersama, hasil terpilih dibersihkan, dan reset menghapus Penanda. Tabel tetap memakai komponen bersama. |
| Mockup selaras | **Lulus.** Playwright membuka kedua bingkai, mengecek penghapusan kontrol Rekap absen dan atribut Periksa foto, mengurutkan ulang tanggal pada Jadwal, serta memeriksa kepala pola CK. |
| Ukuran layar | **Lulus.** Chromium 360/1280 dan WebKit 360 lewat Playwright. Tangkapan terang 360/1280 diperiksa. Tes memeriksa lebar dokumen dan tabel Jadwal serta akses ke filter di HP. |

## Tangkapan sebelum dan sesudah

Masing-masing folder berisi pasangan 360 dan 1280 px dengan data fiktif. `periode-gaji` menunjukkan Temuan, `foto-dari-periode` memperlihatkan tanggal dan hasil, `jadwal-pekan-lintas` serta `jadwal-tabel` menunjukkan Analisa dan kepala pola, dan `penanda` menunjukkan filter Luar radius.

[Sebelum](qa-screenshot/p182-a/sebelum/) · [Sesudah](qa-screenshot/p182-a/sesudah/)

## Ditambah

- Rentang eksplisit dari Temuan Periode gaji ke Periksa foto.
- Urutan tanggal sejak Berlaku mulai pada Analisa dan tabel Jadwal.
- Filter lima Penanda, tes regresi, dan tanggal pola yang bisa diubah di mockup.

## Dihapus

- Tombol Unduh dan saringan Jabatan di mockup Rekap absen.
- Kolom Atribut tidak dipakai dan pilihan atribut pada dialog foto yang ada di mockup lama.

## Pemeriksaan dan batas bukti

- `pnpm typecheck`, `pnpm lint`, `pnpm test`, serta `pnpm build` lewat jalur 2 lulus. Lint mencatat tiga peringatan lama. Suite paket dan Node mencatat 926 tes lulus, 4 terlewat.
- Playwright pada jalur 2 lulus 147 kasus di tiga proyek browser. Rangkaian regresi utama lulus 144, termasuk 27 pemeriksaan inti P182-A. Tiga pemeriksaan Periode gaji melalui Edge dan database lokal lulus pada uji susulan dengan mode contoh. Perbandingan hitungan foto dan pengurutan Jadwal memakai balasan data uji yang dikendalikan Playwright.
- Data Staging, login Google sungguhan, perangkat iPhone, dan foto/GPS perangkat asli belum diuji.
