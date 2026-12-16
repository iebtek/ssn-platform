# P112 · Perluasan pemeriksaan tipe server dan tes

**Tujuan:** menemukan kesalahan tipe pada kode di luar empat paket yang diperiksa saat ini, dengan lingkungan yang sesuai untuk tiap kelompok.

## Pelaksanaan dan bukti

Boleh menambah konfigurasi pemeriksaan khusus, skrip dan pengujian baru di `scripts/ci/` serta langkah di job `check` dekat `pnpm typecheck` pada `.github/workflows/ci.yml`. Pertahankan bagian DB milik P111. Jangan mengubah pemilih CI, paket, tes perilaku, fungsi terbitan atau sumber aplikasi.

- Hitung cakupan sebelum dan sesudah per direktori, termasuk `tests/**/*.ts`, TSX, reporter Playwright dan `supabase/functions/` (implementasi dan tes). Periksa seluruhnya dalam mode ketat tanpa menghasilkan berkas aplikasi. Bedakan kendala pengenalan lingkungan dari galat kode nyata. Inventaris alat lokal dan CI sebelum memilih mekanisme. Gunakan tipe yang sesuai lingkungan Node, React dan Deno. Periksa `scripts/supabase/siapkan-fungsi.mjs` dan pemetaan domain periode gaji. Siapkan salinan fungsi hanya di tempat sementara, jangan menjalankan fungsi atau memakai kredensial.
- Pertahankan pemeriksaan lama. Buat pemeriksaan yang bisa dijalankan lokal dan sekali di CI saat kode berubah. Hindari tipe longgar, penonaktifan aturan, daftar pengecualian yang menyembunyikan galat dan pengabaian kode keluar. Bila ada galat nyata di luar batas atau alat kurang, pilah berdasarkan penyebab, laporkan perbaikan minimal ke Orchestrator. Jangan aktifkan langkah yang selalu merah atau mengklaim cakupan penuh dari subset. Lanjutkan bagian terpisah yang bisa dibuktikan.
- Gunakan salinan sementara untuk membuktikan kesalahan tipe sengaja pada berkas server dan tes terdeteksi, kemudian pulihkan dan periksa hasil bersih. Laporkan waktu pemeriksaan, daftar yang belum tercakup, alasan dan bukti diagnostik tanpa data pribadi.

## Ketentuan bersama

Gunakan `origin/main` terbaru yang memuat brief ini, dasar pemeriksaan `3a8a610f`. Ikuti `AGENTS.md` di cabang `codex/p112`. Pekerjaan teknis saja, pertahankan perilaku, UI, izin dan data. Tanpa layanan baru, dependensi baru, perubahan lockfile, pemanggilan pihak luar, Staging atau Production saat uji. Jangan tampilkan isi konfigurasi privat, identitas atau data asli. Jalankan `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build` dan uji khusus di atas. Catat perubahan, hasil gagal dan lulus, keterbatasan dan sisa di `docs/modul/alat-pm/DEV-P112.md` dan `docs/modul/alat-pm/QA-P112.md` selain wilayah yang disebutkan. Verifikasi identitas Git publik sebelum commit dan metadata hasil sebelum push. Satu commit per butir fungsional. Push hanya cabang tugas. Laporkan ke Orchestrator untuk review dan CI.

## Cara uji Owner

Tidak ada langkah manual baru. Orchestrator memeriksa bukti regresi, hasil CI cabang dan main serta Staging. Rilis Production tetap memerlukan izin terpisah.
