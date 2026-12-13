# QA-P88 · Revisi uji Alur 3

## Hasil per BUG

| BUG | Status | Bukti |
|---|---|---|
| BUG-38 | Lulus | pgTAP P48 lulus 50 pemeriksaan. Tes browser sintetis Owner lulus untuk baris terbuka, baris terkunci, Batal dialog, putusan massal, dan klik ganda. |
| BUG-39 | Lulus uji database dan domain | Owner 1 A, 2 A. P48 50, P52 40, P54 30, P55 48 dan P58 60. Atribut baru diabaikan, denda lama nonnol dengan 6 kejadian serta denda telat diabaikan untuk atribut saja, TF 1 beku dan arsip utuh, Banding sekali, slip atribut saja tidak bertambah, revisi sah bersamaan menambah satu versi dan satu lonceng lokal. |
| BUG-40 | Lulus | Tes browser membandingkan ikon dan kelas warna filter dengan baris pada Chromium 360/1280 dan WebKit 360. |
| BUG-41 | Lulus untuk koreksi alpa | pgTAP Seblak Berkah lulus 99 pemeriksaan. Owner dapat dua tindakan sah dengan alasan dan jejak akun. Manager dan Finance ditolak. Tes browser P56 lulus pada tiga proyek. |
| BUG-42 | Lulus | Tes browser memeriksa Hadir, Telat, tepat waktu, Alpa, Izin, Sakit, Total jam, Libur di tabel, dan nilai tetap setelah pindah tab. |
| BUG-43 | Lulus | Tes browser memeriksa Januari 2024, 12 tombol 3×4, bulan masa depan nonaktif, Desember 2026 ke Januari 2027 WIB, format URL lama, dan kembali. |
| BUG-44 | Lulus | 15 kasus pengukuran pagination lulus pada Chromium 360/1280 dan WebKit 360. Semua kontrol utuh dan jarak bawah terukur 16 px. |

## Tes paket

- pnpm typecheck lulus.
- pnpm lint lulus dengan tiga warning lama di berkas panel tugas dan mockup referensi, tanpa error.
- pnpm test lulus.
- pnpm build -- --webpack lulus.
- Tes browser fokus BUG-38, BUG-40, BUG-41, BUG-42, dan BUG-43 lulus 36/36 pada Chromium 360/1280 dan WebKit 360.
- Tes BUG-44 lulus 5/5 Chromium 360 dan 10/10 gabungan Chromium 1280 serta WebKit 360.
- Bukti terang dan gelap tersedia di docs/modul/hrd/qa-screenshot/p88/.

## Catatan uji

Percobaan terakhir pnpm test:e2e:cepat setelah reset Auth lokal mengarah ke /masuk karena sesi lokal tidak valid. Reset jalur lokal juga berhenti saat seed lama CK mencoba menyimpan PO tanpa peran yang sesuai. Tes browser fokus sebelumnya sudah lulus sebelum kondisi Auth ini muncul. Staging, Prod, akun nyata, Wallet nyata, layanan pesan, kamera asli, GPS asli, dan iPhone asli tidak diuji.

## Sisa untuk PM

- BUG-41 hanya mengubah koreksi alpa karena keputusan yang diterima eksplisit mencakup Konfirmasi alpa dan Batalkan alpa. Hambatan Owner pada keputusan Freelance, Tunjangan/Penyesuaian, dan keputusan hari Rekap absen diaudit statis dan belum diubah.
- P86 sudah masuk melalui origin/main. Pratinjau dan CI bergantung pada penyerahan akhir.
