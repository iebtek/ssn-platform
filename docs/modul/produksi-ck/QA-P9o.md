# QA P9o — Isian angka satu pintu

- **Perilaku isian** Kesembilan skenario P9o lulus di Chromium 360/1280 dan WebKit 360. Takaran, Hasil standar, dan Jumlah bahan langsung berubah dari 25.000 menjadi 2.500 saat satu nol dihapus, posisi kursor benar, dan modal dihitung ulang. Mengetik 25000 menghasilkan 25.000, koma desimal tetap bisa diketik, dan isian kosong ditandai. Huruf, spasi, serta minus ditolak saat diketik, juga saat ditempel di Chromium. Dialog Frekuensi opname menerima tanggal 31 dan menolak penerapan tanggal 32.
- **Tes penjaga** Lulus lewat `pnpm test`. Untuk membuktikan tes menangkap regresi, `acuan-produksi/form.tsx` dikembalikan sementara ke versi sebelum P9o. `node --test apps/web/isian-angka-satu-pintu.test.mjs` keluar dengan status 1 dan melaporkan `form.tsx:83 inputMode="decimal"` serta `form.tsx:90 parseNonNegativeNumber di onChange`. Setelah kode baru dipasang kembali, tes lulus.
- **Cek kode** Typecheck, lint, unit test, dan build lulus.
- **Regresi Chromium 360/1280** Semua 42 skenario P8a, P8e3, P9k, dan P9m Acuan lulus. Supabase lokal jalur 1 sempat belum memiliki fungsi `ck_beranda`. Migrasi `20261129000300_ck_beranda.sql` yang sudah ada diterapkan ke jalur 1 untuk uji ulang.
- **Bukti visual** [Form 360 px](qa-screenshot/p9o/360-acuan-produksi.png), [kartu modal 360 px](qa-screenshot/p9o/360-modal-resep.png), dan [form beserta kartu modal 1280 px](qa-screenshot/p9o/1280-acuan-produksi.png). Takaran dan hasil standar tampil 2.500, dengan Modal per 100 g sebesar Rp18.000.

Perangkat fisik dan pratinjau Staging belum diuji. Tempel lewat papan klip diuji di Chromium.
