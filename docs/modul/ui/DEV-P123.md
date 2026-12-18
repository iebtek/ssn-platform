# DEV-P123 · Segmen terpilih ToggleGroup

`ToggleGroupItem` memakai token `foreground` untuk latar aktif dan `background` untuk teks aktif pada varian bawaan dan `outline`. Penimpa yang sama dihapus dari Berlaku untuk, Termin pembayaran, dan Pelaksana. Kartu Jenis di Perizinan dan Banding memakai garis `foreground`. Warna keterangannya mengikuti state item dengan selector grup bernama `jenis`.

Pemetaan ulang pada `origin/main` menemukan 11 berkas aplikasi dan 13 grup. Pemakai ada di Absen dan Beranda, Dokumen dan Kategori, Supplier, Catat Checkpoint, Jadwal, Laporan Checkpoint, Maintenance, Seblak Berkah, Tunjangan Penyesuaian, Perizinan dan Banding, serta Pengambilan barang di PO dan Faktur. Acuan posisi adalah layar yang sudah ada, termasuk Pengambilan barang dan kartu Jenis. Peta tombol Hub tetap menjadi acuan aksi.

Hub mendokumentasikan ToggleGroup dan memperlihatkan tema terang dan gelap. Bagian Pengambilan barang menautkan aturan segmen. Tes dan bukti pengukuran ada di QA.

## Jalur uji dan worktree

`origin/main` di `b0e26075` sudah menjadi leluhur cabang. Jalur uji P123 memakai port C#6 dengan volume Supabase terpisah `ssn-ck-jalur-6-p123`. Nomor migrasi yang sebelumnya bentrok diverifikasi terhadap baseline setelah inisialisasi. Volume database dan storage jalur 6 lama tetap tersedia. Penyesuaian alat uji lokal berada di direktori sementara di luar repo.

Pada giliran awal progres sempat ditulis ke `/tmp/ssn-pantau/C1.json`. Progres P123 kini tercatat di C#6. Semua penulisan repo untuk P123 dibatasi ke worktree `.worktrees/p8`. Pemeriksaan baca saja menemukan perubahan DEV/QA P112 di worktree `.worktrees/p6`. Berkas itu milik pekerjaan P112 dan sesi P123 tidak menulisnya.

## Perbaikan fixture kamera setelah CI

Laporan WebKit percobaan pertama menunjukkan tombol Potret masih nonaktif dan kamera masih menunggu pada kedua percobaan. Fixture P123 semula menggambar sekali. Kini kanvas kamera menerbitkan bingkai yang berubah sampai aliran dihentikan. Tes menunggu tombol Potret aktif dan pratinjau selfie terlihat sebelum memakai foto, lalu tetap memeriksa warna pilihan Pulang cepat di Absen dan Beranda. Pola bingkai berulang mengikuti fixture P46. Kode aplikasi tidak berubah.

## Sisa untuk PM

Langkah uji Faktur pada brief menyebut dua mode untuk Faktur yang merujuk tugas PO. Pada baseline, server memberi hasil baca untuk rujukan tersebut dan aksi jadwal ulang tetap di PO. Faktur lama dengan pengambilan miliknya sendiri memakai pemilih tanggal Manual saja. Rujukan perilaku ada di `20261221009108_hrd_hak_bukti_pengambilan.sql` dan `faktur-pembelian/pengambilan.tsx`. PM perlu menyelaraskan langkah uji Owner dengan kondisi ini. Uji HP asli dijalankan Owner.
