# Draf visual BUG-77 · Popup detail Pengajuan saya

Status: **Disetujui Owner** 22 Des 2026 lewat `LOCK BUG-77`. Acuan visual untuk implementasi; catatan di bawah menggambarkan keadaan saat mockup dibuat. Tidak untuk Production.

## Asal dan metode

- SHA asal `origin/main`: `5e954639` (sesuai brief BUG-77).
- Usulan dirender dari aplikasi Next.js yang berjalan di worktree draf ini; tidak ada UI aplikasi tiruan untuk menggantikan render.
- Sekarang dirender dari worktree bersih `origin/main` pada SHA yang sama.
- Fixture seluruhnya sintetis: `Kru Uji`, `Rekan Uji`, `Outlet Uji`, nomor `*-UJI-*`, nominal wajar dan jalur bukti fiktif.
- Bukti aplikasi asli disimpan di `bukti/aplikasi-asli/` dan galeri berdampingan di `mockup-popup-pengajuan.html`.

## Perubahan lokal yang diperagakan

File aplikasi yang diubah hanya:

- `apps/web/app/outlet/pengajuan-saya/bersama.tsx`
  - Mode hanya-lihat dan mode `keputusan` sama-sama memakai `<dl>` dua kolom.
  - Status dipindahkan ke kepala popup.
  - Rincian Jam, Yang tidak masuk, Penerima dan Nominal memiliki label terpisah pada kedua mode; sebelumnya mode keputusan menaruhnya sebagai kalimat lepas di bawah `<dl>`.
  - Alasan pengaju berada di kotak `bg-muted`.
  - `info` diberi label Informasi pemeriksaan dan `catatan` diberi label Catatan pemeriksa; keduanya dipisahkan dari alasan asli.
  - Bukti dikelompokkan di bawah heading Bukti, dengan Button aplikasi yang sudah ada.
  - Mode `keputusan` ikut dirapikan pada pasangan label-nilai, tetapi tetap memakai isian penerima/catatan/galat dan kaki aksi `kakiKeputusan`.
  - Memakai konstanta dialog bersama `wadahKeputusan`, `kepalaKeputusan`, `isiKeputusan`, `kakiKeputusan`; tidak membuat komponen aplikasi baru.

## Tangkapan

Ada **25 PNG**: 12 keadaan Sekarang dan 13 keadaan Usulan. Dua belas pasangan utama tetap berdampingan; satu tangkapan tambahan adalah popup keputusan Banding dengan Jam. Pasangan status ditolak sekarang adalah Izin ditolak tanpa bukti + catatan pemeriksa; tidak menduplikasi Banding dua bukti.

- Kompensasi menunggu HRD: laptop 1280×720 dan HP 360×800.
- Banding: satu bukti di HP dan dua bukti di laptop.
- Izin dengan alasan panjang: keadaan awal dan setelah gulir di HP pendek.
- Sakit dengan catatan pemeriksa: tema gelap di laptop.
- Status disetujui; Izin ditolak tanpa bukti dengan catatan pemeriksa.
- Galat buka bukti memakai galat sintetis Storage.
- Verifikasi pengajuan: mode keputusan Kompensasi dan tambahan Banding dengan Jam.
- Finance Kompensasi: mode hanya-lihat.

Uji interaksi otomatis yang sudah dilakukan pada aplikasi Usulan:

- Fokus awal popup berada di tombol X berlabel aksesibel `Tutup`.
- Escape menutup popup.
- Fokus kembali ke tombol pemicu `Lihat IZ-UJI-001`.
- Tidak ada tombol Tutup ganda pada mode hanya-lihat.
- Isi alasan panjang dapat digulir pada HP 360×800 tanpa memindahkan X.
- Typecheck web lulus.

## Belum tersedia / belum teruji

- Tidak membuka browser pengguna dan tidak menjalankan server publik.
- Belum uji perangkat HP fisik Owner.
- Bukti gambar tidak benar-benar diunduh dari Storage; keadaan galat memakai respons sintetis agar alur pesan dapat ditangkap tanpa data asli.
- Tidak menangkap setiap kombinasi tema untuk semua keadaan; tema gelap ditangkap pada keadaan sakit + catatan pemeriksa.
- Belum uji real-time RPC atau akses Staging.
- Galeri adalah berkas lokal draf dan belum dipublikasikan eksternal.

## Keputusan yang mengikuti mockup

Owner menyetujui galeri tanpa perubahan: urutan Jam → Yang tidak masuk → Penerima → Nominal, Jam tampil bila datanya ada, dan nama blok Informasi pemeriksaan serta Catatan pemeriksa.

## Bagian yang berbeda dari Hub

Tidak ada pola visual baru yang disengaja. Draf memperluas pola “Popup keputusan · acuan disetujui” dan “Pola hanya-lihat untuk Pengajuan saya” ke dua mode melalui komponen yang sama. Perbedaan yang perlu ditinjau Owner adalah mode hanya-lihat dan mode keputusan kini sama-sama memakai `<dl>` untuk rincian, serta mode hanya-lihat memiliki kelompok Bukti; kontrol X, fokus, status, alasan muted, kaki aksi, dan komponen tombol tetap mengikuti Hub.
