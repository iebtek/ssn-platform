# DEV P105 · Riwayat absen, nama Freelance, dan Jadwal Crew

## 1. Kartu Riwayat absen

- Acuan tata letak adalah Head Office › Rekap absen › rincian. Riwayat absen memakai `KartuRingkasKehadiran` dan `ringkasBulanAbsen` yang dipakai layar acuan. Komponen kartu mencakup Hadir, tepat waktu dan Telat, Alpa, Izin, Sakit, serta Total jam.
- Riwayat bisa menerima penolakan lama bersama banding yang sudah mengesahkannya. Saat menghitung kartu, halaman menyesuaikan baris tersebut agar hari sah ikut dihitung. Status harian, aksi Banding, pemilih Periode, dan keadaan akses P97 tetap mengikuti alur sebelumnya.
- Design System mencatat kedua pemakai kartu kehadiran. Kartu tidak punya rincian untuk dibuka karena rincian harian sudah ada di tabel utama.

## 2. Nama Freelance

- Tiga migrasi yang disebut dalam brief adalah tiga versi `hrd_daftar_freelance(jsonb)`. Sesuai keputusan PM, migrasi `20261221010500` mengganti definisi aktif dari `20261214005107`. Perubahan fungsi terbatas pada pola nama, batas bawah panjang, dan pesan galat. Pembatas panjang pada tabel ikut disesuaikan karena sebelumnya menerima minimal empat karakter. Indeks `freelance_nama_unik`, grant, `search_path`, dan aturan data pembayaran tidak berubah.
- Formulir Crew sudah memakai `formatNamaOrang` untuk merapikan kapitalisasi dan spasi, membatasi input 40 karakter, lalu mengirimnya untuk diperiksa server. Pencarian Crew dan Head Office mencocokkan teks, sehingga nama satu kata bisa ditemukan. Tidak ada syarat dua kata pada formulir, domain, PRD HRD, atau Design System.
- Daftar siap bayar dan Transfer karyawan menghubungkan registri dengan shift lewat ID. Nama ditampilkan utuh dan bisa dicari sebagai teks. Pemilihan tagihan dan pencatatan transfer memakai ID shift.
- Wallet memakai nama Freelance sebagai bagian teks catatan bersama jenis transaksi dan nomor bayar. `atas_nama` adalah isian pemilik terpisah yang dibawa daftar siap bayar. Keduanya tidak dipecah menjadi kata untuk pencocokan atau pemilihan tujuan transfer.
- Daftar verifikasi HRD dan rekap shift membaca nama dari registri lewat ID Freelance. Rekap transfer memakai ID pembayaran dan shift. Nama satu kata tidak mengubah pengelompokan.

## 3. Jadwal Crew

Tes browser membuat dua outlet, jam, dan pola hari sintetis di Supabase lokal. Crew yang sama terjadwal di kedua outlet. Setelah memeriksa perpindahan dari outlet asal ke outlet lain dan kembali, tes melepas Crew dari outlet kedua dan membuka ulang halaman. Data uji dibersihkan setelah tes.

## Batas tampilan lembur

- Ringkasan menit lembur CK dengan mode per jam dikeluarkan dari kartu saat Riwayat absen memakai kartu rekap.
- Kolom Status hanya menampilkan status dengan prioritas tertinggi. Hari lembur dengan status Masuk sebagian atau Menunggu banding menampilkan status tersebut pada barisnya.

## Sisa untuk PM

Hasil alur, cakupan perangkat, dan batas pembuktian ada di [QA P105](QA-P105.md).
