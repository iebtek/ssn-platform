# P111 · Konflik simpan dan migrasi penyesuaian gaji P55

**Tujuan:** menguji bahwa dua penyimpanan bersamaan tidak menimpa revisi yang lebih baru dan data lama tetap benar sesudah migrasi.

## Pelaksanaan dan bukti

Wilayah tugas ini hanya bagian pengujian database P54 di job `check` pada `.github/workflows/ci.yml` dan, bila perlu, dua skrip P55 berikut. Pertahankan langkah P54 dan bagian `pnpm typecheck` milik P112.

- Dari `docs/modul/hrd/QA-P55.md`, periksa kembali `tests/p55-kunci-bersamaan.mjs` dan `tests/p55-upgrade.mjs` terhadap skema mutakhir termasuk P88. Gunakan hanya database uji lokal terisolasi yang bisa dibuang di jalur sendiri. Verifikasi kontainer sebelum setiap uji. Pembuatan dan pembersihan dibatasi ke data fiktif yang dibuat tes itu. Perubahan skema uji harus dibatalkan atau dijalankan di salinan sekali pakai, tanpa CASCADE atau reset data lain.
- Periksa konflik revisi nominal dan pembagian. Setelah tab kedua ditolak, pastikan nilai, catatan riwayat dan revisi benar. Buktikan 13 pemeriksaan upgrade dari P54 termasuk periode lama terkunci. Ulangi dan cek tidak ada sisa pada skema atau data. Uji penanganan gagal dini. Hentikan Supabase lokal milik tugas saat selesai.
- Sesudah masing-masing tes terbukti aman dan lulus lokal, panggil di CI dengan kontainer yang sama dengan P54, satu kali saat DB aktif, tanpa pengulangan di job browser. Buktikan kegagalan terdeteksi. Bila ada yang belum bisa diuji, tahan pemasangan bagian itu dan laporkan penyebabnya. Jangan menyunting migrasi atau fungsi aplikasi.

## Ketentuan bersama

Gunakan `origin/main` terbaru yang memuat brief ini, dasar pemeriksaan `3a8a610f`. Ikuti `AGENTS.md` di cabang `codex/p111`. Pekerjaan teknis saja, pertahankan perilaku, UI, izin dan data. Tanpa layanan baru, dependensi baru, perubahan lockfile, pemanggilan pihak luar, Staging atau Production saat uji. Jangan tampilkan isi konfigurasi privat, identitas atau data asli. Jalankan `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build` dan uji khusus di atas. Catat perubahan, hasil gagal dan lulus, keterbatasan dan sisa di `docs/modul/alat-pm/DEV-P111.md` dan `docs/modul/alat-pm/QA-P111.md` selain wilayah yang disebutkan. Verifikasi identitas Git publik sebelum commit dan metadata hasil sebelum push. Satu commit per butir fungsional. Push hanya cabang tugas. Laporkan ke Orchestrator untuk review dan CI.

## Cara uji Owner

Tidak ada langkah manual baru. Orchestrator memeriksa bukti regresi, hasil CI cabang dan main serta Staging. Rilis Production tetap memerlukan izin terpisah.
