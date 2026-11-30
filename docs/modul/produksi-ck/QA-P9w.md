# QA P9w · Stabilitas WebKit 360

Verifikasi di Supabase lokal jalur 3. WebKit 360 dijalankan di macOS. Kedua putaran pengulangan memakai tiga worker dan menjalankan build paksa bersamaan. Browser membaca salinan hasil build supaya berkas yang sedang diakses tetap tersedia selama build. Beban diambil dengan `sysctl -n vm.loadavg` setiap 15 detik, dengan kolom di bawah memakai rata-rata 1 menit.

| Skenario | WebKit 360 · 20 pengulangan | Bukti |
| --- | --- | --- |
| Satuan Bahan | 20 lulus, 0 gagal | Buat, simpan, buka ulang, hapus satuan, lalu simpan dan buka ulang lagi. |
| P3 Data Induk | 20 lulus, 0 gagal | Supplier, dialog kategori, dan Bahan Baku. |
| Alur Stok | 20 lulus, 0 gagal | Pembukaan Detail Stok dan navigasi balik dari Faktur, Opname, serta Terbuang. |
| P5 Alur Stok | 20 lulus, 0 gagal | Putaran khusus setelah sinkronisasi foto. Termasuk navigasi draf, dialog Hapus, dan pemeriksaan foto. |

Putaran awal gabungan menghasilkan **79/80**. Beban 1 menit tercatat **12,75–147,90** (51 sampel). Satu kegagalan P5 terjadi saat membuka foto, sebelum menunggu gambar kecil terdekode dan menggulir tombol. Pengulangan khusus P5 sesudah perubahan lulus **20/20**, pada beban 1 menit **4,81–12,90** (11 sampel). Perubahan foto belum diverifikasi pada puncak beban putaran awal. Temuan dan langkah perbaikannya ada di [DEV P9w](DEV-P9w.md).

- **Lulus 30/30** untuk empat spec lengkap pada Chromium 360, Chromium 1280, dan WebKit 360, setelah penyesuaian foto P5.
- Typecheck, lint, unit, dan build lulus. Lint mencatat satu peringatan impor tidak dipakai yang sudah ada di `tests/p8g3-kelompok-wa.spec.ts`.
- Browser menguji aplikasi lokal dan data fiktif. Safari pada iPhone, Staging, dan CI setelah push belum diuji.
