# QA P21k — Resign dan akses karyawan

## Database lokal jalur 3

Reset lokal tanpa seed, lalu terapkan revisi akhir migrasi pada database lokal. Seluruh 1.901 pemeriksaan SQL lulus dari 47 berkas.

| Skenario | Bukti |
| --- | --- |
| Resign hari ini atau nanti | RPC menerima keduanya dan menolak tanggal lampau. Hari-H masih berstatus Aktif, mempertahankan peran, menyegarkan sesi, dan menerima pengumuman baru. |
| Resign efektif | Tanggal dimundurkan satu hari di fixture untuk mewakili hari berikutnya. Token ditolak, peran kosong, detail diri dan lonceng ditutup. Undangan, peran, Gmail, dan tautan profil tetap tersimpan. |
| Batalkan atau pulihkan | Aktivasi ulang dengan alasan wajib membatalkan jadwal sebelum akses terputus atau memulihkan akses sesudahnya. Crew yang mencoba masuk pertama setelah resign tetap dapat memakai undangan yang sama saat kembali. |
| Pintu akses | Aksi RPC Cabut lama dan penonaktifan undangan langsung untuk karyawan terhubung ditolak. Perubahan peran dan kirim ulang tertutup sesudah efektif. Owner terakhir terlindungi, termasuk saat menjadwalkan resign. |
| Komunikasi dan Onboarding | Regresi penerima pengumuman lulus. Daftar pengganti memberi label Segera keluar pada hari-H dan Sudah keluar setelah lewat. |

## Cek kode

`pnpm typecheck`, `pnpm lint`, `pnpm test`, dan `pnpm jalur build` dijalankan di jalur 3. Hasil unit domain 330 lulus dan 2 dilewati oleh konfigurasi tes.

## Browser

48 lulus di Chromium 360, Chromium 1280, dan WebKit 360, satu worker. Cakupan: detail dan daftar karyawan, alur daftar baru serta persetujuan, login Crew, Onboarding/Komunikasi, dan lonceng. Detail memeriksa hilangnya Cabut akses, status Aktif beserta tanggal efektif, banner sesudah efektif, aksi yang terkunci, dan hasil Aktifkan kembali tanpa pesan hijau tambahan.

| Detail Karyawan | HP 360 | Laptop 1280 |
| --- | --- | --- |
| Resign terjadwal | [HP](qa-screenshot/p21k/terjadwal-360.png) | [Laptop](qa-screenshot/p21k/terjadwal-1280.png) |
| Resign efektif | [HP](qa-screenshot/p21k/efektif-360.png) | [Laptop](qa-screenshot/p21k/efektif-1280.png) |

CI dan Staging belum diuji. Pergantian hari WIB disimulasikan dengan fixture. Akun yang pernah dicabut manual sebelum P21k memerlukan keputusan pemulihan dari PM.
