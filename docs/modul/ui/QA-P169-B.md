# QA-P169-B

## Bukti yang dijalankan

- `git diff --check` lulus setelah setiap kelompok perubahan.
- Pemeriksaan kode menemukan perubahan hanya pada lima layar unggah, satu textarea bersama, satu layar galat, dan Design Hub.
- Commit terpisah tersedia untuk empat butir brief.

## Kriteria

- Unggah memakai tombol tampilan sendiri, status, dan hapus pada layar yang diubah: **lulus lewat inspeksi kode**. Alur unggah runtime belum dijalankan.
- Textarea minimum 92 px, padding 9 px 11 px, dan placeholder contoh: **lulus lewat inspeksi kode** pada komponen bersama serta layar yang disentuh.
- Pesan galat di bawah isian, `aria-describedby`, `aria-invalid`, dan mode gelap: **sebagian lulus**. Data Pembeli terhubung. Layar lain yang belum dibuka belum terbukti.
- Design Hub untuk tiga pola: **lulus**. Bagian `unggah-keterangan-galat` ditambahkan pada `index.html`.

## Asersi tes

Tidak ada asersi tes lama yang diubah atau dilonggarkan.

## Belum terbukti

Belum menjalankan `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`, atau Playwright karena lingkungan sandbox menolak pembuatan berkas sementara di `/tmp`. Belum membuat screenshot terang/gelap pada 360 dan 1280. Layar yang belum dibuka sama dengan daftar di DEV-P169-B.
