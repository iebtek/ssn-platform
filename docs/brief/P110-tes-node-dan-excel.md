# P110 · Tes Node tambahan dan pembaruan cache Excel

**Tujuan:** menjalankan tes yang selama ini perlu dipanggil manual dan menghitung ulang hasil saat sumber impor berubah.

## Pelaksanaan dan bukti

Batas perubahan ada di `package.json` akar pada perintah `test` dan masukan `@ssn/domain#test` di `turbo.json`. Jangan mengubah tes, ambang pengukuran, berkas paket lain atau workflow.

- Masukkan `scripts/hrd/impor-karyawan.test.mjs` (4 kasus), `scripts/hrd/uji-mundur-gaji.test.mjs` (1) dan `tests/p36-retensi-worker.test.mjs` (3) secara eksplisit ke tahap Node. Pertahankan tes paket, 41 kasus terdahulu dan penerusan kode keluar ketika tahap mana pun gagal. Uji dari akar dengan Node 26, berkas sementara di luar Git, Excel dan jaringan tiruan.
- Baca impor di `packages/domain/src/impor/template.test.mjs` baris 3–5. Tambahkan ketiga masukan web untuk pembuat template dan pembaca data awal serta resep. Jaga masukan bawaan dan empat masukan sinkronisasi dokumen. Gunakan pola sempit sesuai pemakaian.
- Perlihatkan 49 kasus Node tepat sekali di jalur unit saat cache kosong dan terisi. Uji kegagalan terkendali salah satu kasus tambahan ketika cache terisi. Periksa hash dan masukan Turbo, buktikan perubahan masing-masing dari tiga sumber memicu tes domain ulang, sedangkan berkas yang tidak terkait tetap bisa memakai cache. Pakai salinan sementara dan singkirkan perubahan simulasi sebelum commit.

## Ketentuan bersama

Gunakan `origin/main` terbaru yang memuat brief ini, dasar pemeriksaan `3a8a610f`. Ikuti `AGENTS.md` di cabang `codex/p110`. Pekerjaan teknis saja, pertahankan perilaku, UI, izin dan data. Tanpa layanan baru, dependensi baru, perubahan lockfile, pemanggilan pihak luar, Staging atau Production saat uji. Jangan tampilkan isi konfigurasi privat, identitas atau data asli. Jalankan `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build` dan uji khusus di atas. Catat perubahan, hasil gagal dan lulus, keterbatasan dan sisa di `docs/modul/alat-pm/DEV-P110.md` dan `docs/modul/alat-pm/QA-P110.md` selain wilayah yang disebutkan. Verifikasi identitas Git publik sebelum commit dan metadata hasil sebelum push. Satu commit per butir fungsional. Push hanya cabang tugas. Laporkan ke Orchestrator untuk review dan CI.

## Cara uji Owner

Tidak ada langkah manual baru. Orchestrator memeriksa bukti regresi, hasil CI cabang dan main serta Staging. Rilis Production tetap memerlukan izin terpisah.
