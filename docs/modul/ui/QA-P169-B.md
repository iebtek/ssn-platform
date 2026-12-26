# QA-P169-B

## Bukti yang dijalankan

- `git diff --check` lulus setelah setiap kelompok perubahan.
- Pemeriksaan kode menemukan perubahan hanya pada lima layar unggah, satu textarea bersama, satu layar galat, dan Design Hub.
- Commit terpisah tersedia untuk empat butir brief.
- TypeScript domain, db, UI, dan aplikasi web lulus.
- Lint penuh lulus dengan tiga warning lama di `docs/`, tanpa error.
- Test Turbo lulus dengan 3 task, 440 test domain lulus dengan 2 skip, dan test web lulus.
- Build jalur 4 lulus.
- Playwright P163 lulus 18/18 pada Chromium 360 dan 1280. Tes ukuran, fokus, textarea, dan mode terang/gelap lulus 4/4.
- Playwright P76 Omzet lulus 2/2. Playwright P119 pemilih bukti Bayar lulus 2/2 pada 360 dan 1280.
- Screenshot P163 dan P165 tersimpan di `docs/modul/ui/qa-screenshot/p169-b/`.
- Diagnosis CI 51985510131: kegagalan P147 dan P14a berasal dari fixture `p14b-nota-fixture.ts` yang menerima HTTP 503 saat Storage API tidak aktif. Setelah Storage API lokal diaktifkan, P147 dan P14a lulus 26/26 pada Chromium 1280 dan WebKit 360.

## Kriteria

- Unggah memakai tombol tampilan sendiri, status, dan hapus pada layar yang diubah: **lulus** lewat inspeksi kode dan tes browser P163, P76, serta P119. Perilaku unggah Foto Nota, Foto QC, Foto Stok Terbuang, QRIS Supplier, dan Maintenance belum dibuka runtime satu per satu.
- Textarea minimum 92 px, padding 9 px 11 px, dan placeholder contoh: **lulus** lewat typecheck, build, dan tes P163 pada terang/gelap.
- Pesan galat di bawah isian, `aria-describedby`, `aria-invalid`, dan mode gelap: **lulus untuk Data Karyawan dan Data Pembeli**. Galat umum simpan/muat tetap di tempat semula. Layar lain yang tidak memiliki galat per isian belum dibuktikan.
- Design Hub untuk tiga pola: **lulus**. Bagian `unggah-keterangan-galat` ditambahkan pada `index.html`.

## Asersi tes

Asersi P163 diubah dari placeholder `Tuliskan penjelasan singkat…` menjadi `Contoh: Sakit dan perlu istirahat di rumah…` sesuai brief. Tidak ada asersi perilaku unggah atau validasi yang dilonggarkan.

## Belum terbukti

Belum menjalankan WebKit dan iPhone asli. Tes Data Pembeli gagal di Chromium 360 karena asersi lama memilih dua tombol `Tambah pembeli` yang sama, sementara Chromium 1280 lulus. Tes P163 awal gagal karena build tanpa `SSN_JALUR`, lalu lulus setelah rebuild jalur 4.

CI 51985510131 belum terbukti lulus ulang. Kegagalan yang tercantum pada P145, P146, P147, P148, P149, dan P14a perlu dipantau setelah push ulang.
