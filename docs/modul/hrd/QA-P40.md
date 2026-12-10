# QA P40 — Kompensasi sampai Wallet

| Pemeriksaan | Hasil |
| --- | --- |
| Crew SPV memilih Staff satu outlet. HRD menyetujui. Finance mengunggah bukti fiktif dan menandai Sudah TF. | Lulus. Antrean belum ada saat Disetujui dan muncul sesudah Ditransfer. |
| Satu catatan Wallet dengan akun outlet, kategori induk Beban Karyawan, IDR −40.000 dan nomor pengajuan. | Lulus. Database menyimpan ID Wallet, layar menampilkan Tercatat, dan pekerja berikutnya mengambil nol tugas. |
| Wallet menyimpan lalu putus, pencocokan gagal, Finance memakai Coba lagi. | Lulus. Layar menampilkan Gagal dan penyebabnya. Pencocokan berikutnya memulihkan status Tercatat dengan ID yang sama. Satu POST dan satu catatan. |
| Chromium 360, satu worker, tanpa retry, tiga putaran. | 6/6 lulus dalam 49,9 detik termasuk persiapan. Pasangan skenario: 13,6 detik, 13,4 detik, dan 15,3 detik. Perkiraan tambahan CI lokal sekitar 13–16 detik per putaran, di bawah sasaran 1 menit. |
| Regresi Chromium 360 dengan dua worker. | 22/22 lulus dalam 22,5 detik. Mencakup P40, Maintenance P36, Wallet P37, pembayaran supplier P14c-1, dan handler Wallet P14c-3. |
| Alur utama Maintenance pada profil lainnya. | 2/2 lulus di Chromium 1280 dan WebKit 360. |
| Basis data Supabase lokal baru dari migrasi. | 2.288 pemeriksaan di 59 berkas SQL lulus. |
| Pemeriksaan statis dan unit. | Typecheck, lint, unit, dan build lulus. Lint mencatat dua peringatan lama di referensi mockup HRD. |

## Batas uji

Wallet memakai server tiruan dan handler asli. Autentikasi HTTP pekerja ke PostgREST, pemicu terjadwal, Wallet asli, dan CI cabang belum diverifikasi. Bukti transfer berupa gambar fiktif 1 × 1.

## Uji ulang CI 48480123067

- Sebelum perbaikan, tes handler P14c-3 lulus lalu P40 gagal `handler is not a function` dalam satu worker. Setelah menggunakan fixture bersama, P14c-3, P37, dan P40 lulus 33/33 di Chromium 360, tiga putaran dengan satu worker dan tanpa retry.
- BUG-1 lulus 15/15 dengan tiga worker dan tanpa retry, lima kali per profil Chromium 360, Chromium 1280, dan WebKit 360. Pemeriksaan dialog dan posisi bilah tetap diuji.
