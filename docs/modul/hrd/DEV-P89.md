# DEV P89 · Revisi uji Alur 1 Putaran 1

| Butir | Commit |
|---|---|
| BUG-45 | `dc462921` · Sejajarkan input toleransi jam kerja |
| BUG-46 | `16ba7608` · Rapikan nama karyawan dan Freelance |
| BUG-47 | `fd4ae928` · Seragamkan pemilih bulan |
| BUG-48 | `06763b79` · Ringkas tampilan Periode gaji |
| BUG-49 | `5a1b72d7` · Seragamkan popup keputusan |
| BUG-50 | `d522c532` · Samakan panel Beranda HRD dengan mockup |
| BUG-51 | `3e294784` · Gunakan merah utama untuk aksi berbahaya |

## BUG-45 · Jam kerja

Dialog mempertahankan grid dua kolom dan pemilih tanggal dari Pengaturan jadwal. Baris label tumbuh bersama dan input tetap sejajar bawah. Acuan tata letak adalah form Ubah jam kerja dan susunan dua kolom di sesama dialog Pengaturan jadwal. Tanggal, isi alasan, dan tombol simpan mengikuti dialog aplikasi.

## BUG-46 · Nama orang

`formatNamaOrang` di domain merapikan spasi dan kapitalisasi. Panggil saat penyuntingan selesai dan saat membuat muatan simpan yang berisi perubahan nama. Form masih bisa dibuka dan ditinggalkan tanpa memicu perubahan nama lama.

| Pemakai | Bagian yang menerima tampilan nama |
|---|---|
| Data Karyawan | Daftar, detail, riwayat, daftar baru, pengajuan perubahan, perbandingan persetujuan, calon pengganti dan ringkasan onboarding |
| Team Outlet | Sapaan Beranda, Data diri, Hubungkan akun, hasil pengajuan pendaftar, Absen, Absenkan teman, ringkasan absen, Jadwal |
| Freelance | Daftar dan pendaftaran dari Outlet, kamera, hasil absen, antrean, daftar dan putusan HRD |
| Jadwal Head Office | Pola mingguan, tambah anggota, anggota hilang, riwayat dan snapshot versi |
| Absensi Head Office | Periksa foto, tolakan foto, daftar dan rincian Rekap absen |
| Pengajuan | Form dan pilihan karyawan, daftar, popup lihat/putusan, Kompensasi Finance |
| Gaji dan Finance | Pengaturan per karyawan, Tunjangan/Penyesuaian, pembagian, Periode dan Rekap gaji, dialog Tutup, CSV Rekap gaji, slip layar dan PDF, Transfer karyawan dan dialognya, Seblak Berkah dan koreksi |

Pencarian dan pencocokan tetap memakai data asli. Ekspor PDF memakai komponen slip yang sama dengan layar. Dokumen SPK yang sudah ditandatangani memakai snapshot asli agar sidik dokumen tetap cocok. Nama pemilik rekening dan kolom identitas barang, pemasok, atau Outlet tetap mengikuti asalnya.

## BUG-47 · Pemilih bulan

Sumber pola adalah Omzet Majoo dan Tanggal Merah, dengan 12 bulan dan panah tahun. Periode gaji, Tunjangan/Penyesuaian dan Transfer karyawan mulai Januari 1900 sampai bulan berjalan. Laporan CheckPoint, Seblak Berkah (tiga layar), Riwayat absen dan tiga daftar pengajuan memakai pilihan dari data masing-masing. Semua bulan hanya ada pada daftar pengajuan, termasuk Verifikasi dan Kompensasi Finance. Rekap absen mengikuti P88.

## BUG-48 · Periode gaji

Pola kartu angka mengikuti gradasi kartu ringkasan. Tahapan dibuat khusus untuk Periode gaji. Daftar Temuan memakai komponen tabel kartu ringkasan dengan kepala melekat dan pemicu rincian teks panjang. Sebutan status di HP mengikuti aturan tabel bersama. P54 tetap menentukan peran, aksi per tahap, status, angka dan penutupan. Ukuran dan selisih terhadap mockup tercatat di QA.

## BUG-49 · Popup keputusan

Verifikasi pengajuan memakai kepala, isi bergulir, dan kaki tetap seperti pola Laporan CheckPoint. Pengaju, nomor, tanggal, jenis, alasan dan catatan ditampilkan terpisah. Bukti dan informasi bersyarat mengikuti detail yang sama. Popup Setujui dan Tolak shift Freelance memakai pola ini setelah perbandingan sebelum. Popup penolakan Periksa foto dan Rekap absen memakai ruang fokus serta kaki yang sama. Bukti lama popup foto ada di `qa-screenshot/p48`.

Audit lain: Wallet memakai konfirmasi singkat dan formulir pemulihan. Laporan CheckPoint memakai putusan massal dengan daftar kejadian yang sudah bisa digulir dan kaki tetap. Maintenance mencampur konfirmasi massal dengan formulir koreksi. Persetujuan data karyawan memakai peninjauan beda data dan pemilihan pengganti. Maintenance dan Persetujuan data karyawan perlu contoh khusus jika akan diseragamkan sebagai putusan massal atau peninjauan data. Form jam pulang manual Freelance tetap memakai pola formulir.

## BUG-50 · Beranda HRD

Acuan panel adalah `Daftar` dan `Kaki` Beranda CK. Tautan penuh bisa diterima pada kaki panel. Agregat baru menambah pengelompokan foto berkendala, pengganti, temuan gaji dan langkah onboarding per Outlet pada pembaca P86. Data yang dikirim hanya label Outlet, nomor langkah, jumlah dan batas banding reguler. Akses server melalui Owner, Manager dan HRD.

Perbandingan dengan mockup

| Bagian | Keputusan |
|---|---|
| Kepala dan kartu | Waktu pemutakhiran di kanan, empat kartu dan label memakai hitungan aplikasi dan mempertahankan peringatan jadwal kosong |
| Verifikasi HRD | Periksa foto kuning sesuai keputusan Alur 3. Rincian perizinan dan kompensasi tetap bisa langsung dibuka. Banding menampilkan batas reguler dari server |
| Jadwal dan pengganti | Acuan kebutuhan yang kosong ditandai belum tersedia. Rincian mencantumkan Outlet dan jumlah aktual |
| Rekap gaji | PM menetapkan `Anjuran tutup` dan tanggal dari `periodeGaji(bulan).anjuranTutup` di kepala panel dan tiap baris. Tidak ada jam, status terlambat atau warna bahaya dari tanggal ini |
| Onboarding | Judul tugas memakai nama langkah yang ada di aplikasi dan dikelompokkan per Outlet |
| Tabel | TabelCK tetap menyediakan kolom, rincian absensi dan aksi lihat |

## BUG-51 · Merah utama

Tombol bahaya penuh dari packages/ui dan gaya/b memakai merah utama. Aksi teks, ikon, menu dan tautan Beranda HRD memakai token `action-primary`. Pada tema gelap, token mencampur 55% merah utama dengan putih. Warna yang terhitung di browser `#C8102E` di atas `#FFFFFF` (5,88), dan `#EE7C7C` di atas `#141414` (6,85). Pesan galat, status, dan peringatan tetap memakai token masing-masing.

## Gabungan P88 dan main

Arahan PM untuk BUG-41 mengikuti P88. `origin/main` di `9985ea03` masuk lewat `6b911d96` tanpa konflik. `origin/codex/p88` di `79b4cb4f` masuk lewat `2e88a139`. Aturan akses Owner untuk putusan hari Rekap, putusan dan isi pulang Freelance, serta simpan Tunjangan/Penyesuaian berasal dari P88. P88 terbaru `4289a3c0` masuk lewat `1d1e1260` tanpa konflik. Reset lokal menerapkan `20261221008803_hrd_aksi_owner_p88.sql`, lalu `20261221009001_hrd_pertahankan_atribut_slip.sql`, lalu `20261221009002_hrd_rincian_beranda.sql`. Migrasi Beranda P89 dipindah dari `09000` ke `09002` sebelum masuk main. Seluruh migrasi P88 cocok dengan versi di cabang P88.

| Berkas yang konflik | Penyelesaian |
|---|---|
| `apps/web/app/head-office/rekap-absen/data.ts`, `page.tsx`, `rincian/layar.tsx` | Pertahankan navigasi, izin dan jejak peran P88 serta format nama P89. |
| `docs/panduan/design-system/index.html` | Pertahankan bagian Design Hub dari kedua cabang. |
| `docs/modul/hrd/DEV-P88.md`, `QA-P88.md` | Pakai laporan P88 terbaru. |
| `supabase/migrations/20261221008800_hrd_putusan_foto_owner.sql`, `20261221008802_hrd_tunda_denda_atribut.sql` | Pakai migrasi P88 terbaru. |
| `supabase/tests/p48_pemeriksaan_absen.test.sql`, `p52_tarif_gaji.test.sql` | Pakai tes SQL P88 terbaru. |
| `tests/p88-bulan-rekap.spec.ts`, `p88-foto.spec.ts`, `p88-pagination.spec.ts`, `p88-ringkasan-absen.spec.ts` | Pakai tes browser P88 terbaru. |

Tes pagination Seblak Berkah P88 mengikuti pemilih bulan P89 dengan mencari tombol bulan. Pemeriksaan ambang dan peran tetap sama. Tes batas tahun Rekap menunggu data terlihat sebelum membuka pemilih bulan pada navigasi kedua. Tes popup P89 kini membuka Setujui dan Tolak sebagai Owner dan memeriksa status, alasan wajib serta letak kaki dialog.

Bukti tes dan batas verifikasi ada di [QA-P89.md](QA-P89.md).

## Perbaikan CI 49169663886

Gabungan P88 `410bcf27` memperbaiki jarak tabel pendek pada Pengaturan jadwal dan menyelaraskan tes P8e3 dengan lima kontrol pagination. Gabungan masuk lewat `22a31663` tanpa konflik.

BUG-46 memperbarui data sintetis tes pendaftaran, Data Karyawan, Kompensasi dan Freelance serta nama yang dicari tes Jadwal. BUG-47 menyesuaikan tes P90 dengan tombol kalender CheckPoint. BUG-50 mempertahankan nama tautan kaki Beranda CK termasuk panah dan memperbarui tes tautan Perizinan HRD yang kini memuat jumlah pengajuan. BUG-51 menyelaraskan tes P12h dan P8a dengan token merah utama sambil mempertahankan pemeriksaan aturan ikon dan aksi.

## Perbaikan CI 49173037553

Dua job gagal pada klik saklar Pengaturan Seblak Berkah. Wadah form dapat menyusut sampai area tabel tertutup konten di sekitarnya. P88 `b17b6327` memberi ruang pada tabel dengan membungkus bagian Per Outlet sebagai grid. P89 menguji klik biasa pada ukuran profil CI dan pada HP 360×640. Penggabungan `9a68ea40` menyelesaikan satu konflik di `apps/web/app/head-office/dashboard-hrd/page.tsx` dengan memakai wadah Beranda P88 serta kepala dan isi panel P89. Tes pagination Status Outlet tambahan memakai pemilih bulan yang sama dengan layar P89.
