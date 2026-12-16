# P109 · Tes cabang untuk Wallet, pengaturan gaji dan CheckPoint

**Tujuan:** menangkap kegagalan saat berkas yang dipakai tes berubah sendiri di cabang.

## Pelaksanaan dan bukti

Batas perubahan ada di `scripts/ci/checks.py` dan `scripts/ci/test_checks.py`. Periksa hasil `select` dan `pilih_spec`. Di dasar audit `web` bisa mati untuk perubahan implementasi Wallet meskipun berkas Playwright mengimpornya. `GAJI` hanya memilih P52 dan `CHECKPOINT` hanya P38/P42.

- Petakan perubahan di `supabase/functions/wallet-kirim/`, termasuk titik masuk, pembayaran, dan `scripts/finance/wallet-tiruan.mjs` ke pengujian yang memakai implementasi atau tiruan itu, langsung maupun lewat pembantu. Cek P14c-3, P14c-5, P37, P40, P44, P57 dan P58. Pertahankan DB untuk Supabase dan kasus respons putus tanpa kirim ulang di Chromium 360. Untuk `scripts/lokal/port.mjs` pilih browser penuh karena dipakai semua profil.
- Tambahkan P101 untuk perubahan tarif di domain dan Pengaturan Gaji termasuk draf lintas tab. Lengkapi cakupan CheckPoint dengan tes P91 terkait tujuan, bukti dan kirim ulang. Jaga tes sebelumnya, pilihan gabungan, jalur penuh saat pemetaan meragukan, aturan main serta penghematan untuk dokumentasi dan area yang sudah tepat.
- Gunakan tes pemilih pada perubahan satu berkas dan campuran untuk membuktikan kegagalan pada dasar lalu lulus setelah koreksi. Bedakan browser mati dari daftar kosong yang berarti semua tes ketika aktif. Jalankan `python3 -B -m unittest discover -s scripts/ci`. Laporkan daftar pilihan, sisa tes pemakai yang terlewat dan pengaruh pada banyaknya pekerjaan CI. Hindari menyalakan seluruh tes untuk semua perubahan.

## Ketentuan bersama

Gunakan `origin/main` terbaru yang memuat brief ini, dasar pemeriksaan `3a8a610f`. Ikuti `AGENTS.md` di cabang `codex/p109`. Pekerjaan teknis saja, pertahankan perilaku, UI, izin dan data. Tanpa layanan baru, dependensi baru, perubahan lockfile, pemanggilan pihak luar, Staging atau Production saat uji. Jangan tampilkan isi konfigurasi privat, identitas atau data asli. Jalankan `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build` dan uji khusus di atas. Catat perubahan, hasil gagal dan lulus, keterbatasan dan sisa di `docs/modul/alat-pm/DEV-P109.md` dan `docs/modul/alat-pm/QA-P109.md` selain wilayah yang disebutkan. Verifikasi identitas Git publik sebelum commit dan metadata hasil sebelum push. Satu commit per butir fungsional. Push hanya cabang tugas. Laporkan ke Orchestrator untuk review dan CI.

## Cara uji Owner

Tidak ada langkah manual baru. Orchestrator memeriksa bukti regresi, hasil CI cabang dan main serta Staging. Rilis Production tetap memerlukan izin terpisah.
