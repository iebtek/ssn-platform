# QA P89 · Revisi uji Alur 1 Putaran 1

Supabase lokal jalur 2 dan data sintetis. Layar utama diuji di Chromium 1280×720, Chromium 360×800 dan WebKit 360. Popup Verifikasi pengajuan juga diuji pada 360×520.

| Butir | Hasil lokal | Bukti |
|---|---|---|
| BUG-45 | Kedua kotak toleransi berjarak dan sejajar dengan selisih garis bawah ≤ 1 px | Tes `p89-bug45-jam-kerja` dan regresi simpan/batal `p50-jam-kerja` |
| BUG-46 | Nama lama diformat di daftar/rincian dan masih bisa dicari dengan spasi asli. Fokus tanpa edit tidak mengaktifkan Simpan. Enter memformat isi dan kiriman. | Tes `p89-nama` dan tiga contoh domain, ditambah ekspor dan slip pada `p54-periode-gaji` |
| BUG-47 | Kisi 12 bulan, bulan tanpa data, perpindahan tahun dan reset Semua bulan diuji. Regresi mencakup Riwayat absen, Periode gaji, Verifikasi dan tiga layar Seblak Berkah. | `p89-bulan`, `p47-riwayat-banding`, `p54-periode-gaji`, `p56-seblak-berkah` |
| BUG-48 | Judul, tahapan HP tertutup, ringkasan empat angka, tautan dan pengukuran Temuan lulus. Aksi Owner, HRD, Finance, dan kondisi tutup diperiksa. | `p89-gaji` dan `p54-periode-gaji` |
| BUG-49 | Kompensasi tetap punya pemilih penerima. Tombol Batal/Tolak sejajar pada HP. Escape mengembalikan fokus. Alasan kosong/spasi menahan Tolak. Kaki terlihat pada HP pendek. Shift Freelance menampilkan status dan alasan wajib. | `p89-popup` dan tangkapan sebelum/sesudah |
| BUG-50 | Empat panel, enam kondisi absensi, tautan baris, peringatan jadwal, warna foto kuning dan saran tutup tanpa jam diperiksa. Server mengelompokkan foto, temuan, pengganti, serta onboarding. | `p86-beranda-jadwal` dan `p89_rincian_beranda.test.sql` |
| BUG-51 | Latar Batalkan rencana sama persis dengan merah utama. Teks putih di kedua tema. Kontras tautan Beranda HRD 5,88 terang dan 6,85 gelap. | `p86-beranda-jadwal` dan tangkapan tombol aktif |

## Perbandingan dengan mockup

- Periode gaji, satu layar awal tanpa gulir. Baris Temuan yang terlihat utuh berubah dari 1 ke 5 pada 1280×720, dan dari 0 ke 3 pada 360×800. Mockup mengukur 4 dan 3. Aplikasi mencakup kerangka navigasi, status dan data sintetis. Kolom status tetap kedua saat tabel digeser.
- Beranda HRD. Perbandingan per bagian dicatat di DEV. Perbedaan yang diminta PM adalah Anjuran tutup tanpa jam. Nilai angka, tahun dan tanggal pada mockup adalah contoh.
- Dialog Jam kerja, pemilih bulan, formulir nama dan keputusan diperiksa di kerangka aplikasi. Form Jam kerja tetap menampilkan tanggal bersama, alasan, dan bilah tombol. Popup keputusan memuat bidang tambahan sesuai jenis data.

Tangkapan layar [QA P89](qa-screenshot/p89/) memuat tampilan terang dan gelap. Hanya data sintetis digunakan.

## Hasil pemeriksaan

- Typecheck, lint, tes unit dan build lulus. Lint mencatat tiga peringatan lama pada contoh dokumentasi.
- Migrasi dari basis data kosong berhasil setelah P88 digabung. pgTAP lulus 3.431 pemeriksaan dalam 90 berkas, termasuk 11 pemeriksaan agregat dan akses P89. Seed CK lama ditolak oleh pemeriksa Purchasing lokal. Tes P89 memakai data sendiri dan lulus tanpa seed itu.
- Playwright lulus 93 skenario, 3 dilewati sesuai proyek. Delapan skenario penerimaan yang mencakup ketujuh BUG gagal pada build awal, pada pemeriksaan yang dituju. Ukuran sebelum/sesudah dan tangkapan popup disimpan. Navigasi keyboard penuh di WebKit macOS memakai Option+Tab.

## Batas uji

Perangkat fisik, login Google, Staging dan Production tidak diuji. Tiga skenario Edge Periode gaji dilewati karena runtime Edge tidak dijalankan. Pembuktian Owner untuk popup keputusan mencakup Verifikasi pengajuan. Putusan Freelance lulus sebagai HRD dan masih dibatasi untuk Owner pada UI dan server. Lihat catatan BUG-41 P88 di DEV. Bukti ambang pagination memakai tes regresi Seblak Berkah dan Rekap gaji, sedangkan pengecekan di setiap menu pemilih bulan belum dijalankan satu per satu.
