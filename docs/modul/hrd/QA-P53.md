# QA P53 · Rumus gaji dan uji mundur

**Status sebagian.** Rumus dan alat uji mundur berjalan lokal dengan data fiktif. Perhitungan otoritatif di server, pembatasan akses per peran, dan impor fiktif di Staging menjadi syarat P54/P55 yang masih terbuka.

| Bagian brief | Status | Bukti |
|---|---|---|
| Outlet | Lulus lokal untuk skenario yang diuji | 10 tes mencakup keputusan 137, denda telat dan pengganda saat banding lupa absen, durasi lintas hari dengan menit Majoo, jam maksimal untuk durasi di bawah satu jam, tarif kosong/Rp0, resign/probation, dan TF 2 minus. |
| CK | Lulus lokal untuk skenario yang diuji | 5 tes mencakup versi jam efektif, batas lembur, pembulatan, dan keputusan 138. Contoh 07.16–15.30 dengan banding lupa absen memberi 8 jam reguler, 14 menit lembur, dan satu denda telat. Tes CK tanpa pulang mengunci perilaku aplikasi sambil menunggu keputusan Owner atas selisih Sheet. |
| Kontrak hitung | Lulus lokal | 4 tes mencakup Outlet/CK, hari pengganti saat baris absen ditolak, tarif periode, dan penjumlahan durasi segmen yang disiapkan pemanggil. |
| Uji mundur K20 | Lulus lokal dengan data fiktif | 7 tes. Dua periode contoh cocok dan dapat diulang. Contoh beda Rp1 gagal sesuai harapan. Selisih status Menunggu, jam pulang kosong, dan baris hilang/lebih terdeteksi. |
| Pengaman berkas rincian | Lulus lokal | Tes CLI menolak tujuan absolut dan relatif di repo, worktree, serta tautan simbolik ke repo. Tujuan di luar repo ditulis dengan izin 0600 dan tidak dapat ditimpa. Git mengabaikan direktori arsip dan pola keluaran uji mundur. |
| Serah terima | Tersedia | Pemetaan dan daftar keputusan di [DEV P53](DEV-P53.md). |

## Menjalankan pembanding

Dari folder proyek di laptop, dengan Node 26:

```sh
node scripts/hrd/uji-mundur-gaji.mjs --contoh
node scripts/hrd/uji-mundur-gaji.mjs --contoh-beda
```

Perintah pertama menampilkan **Rp0 selisih** untuk dua bulan fiktif. Perintah kedua memberi temuan untuk nilai TF 2 yang sengaja diubah. Satu ID yang sama boleh muncul di dua bulan, tetapi tiap daftar dalam satu bulan harus unik.

PM/Owner dapat membuat berkas JSON lokal berisi array satu atau dua objek `{ bulan, masukan, acuan }`. `masukan` berisi `MasukanGajiBulanan` per orang sesuai DEV. `acuan` berisi `{ id, komponen }` dari Sheet. Ikuti contoh bentuk data di `packages/domain/test/p53-fixture.mjs`. Pemeriksaan menerima nilai acuan numerik untuk seluruh komponen. Jalankan di lingkungan lokal setara Staging dengan berkas di luar area commit.

```sh
node scripts/hrd/uji-mundur-gaji.mjs --berkas /jalur/lokal/masukan.json --rincian /jalur/lokal/rincian-baru.uji-mundur-gaji.json
```

Kode keluar 0 berarti cocok, 1 berarti ada selisih, 2 berarti masukan atau tujuan laporan gagal diproses. Simpan data acuan dan rincian per orang secara lokal di luar repo Git. Layar HP dan tangkapan layar tidak berlaku karena P53 menyiapkan skrip tanpa layar aplikasi.

## Hasil pemeriksaan repo

`pnpm typecheck`, `pnpm lint`, `pnpm test`, dan `pnpm build` lulus. Lint melaporkan dua peringatan lama di `referensi-mockup/hrd-review.js`. Suite Node domain mencatat 372 lulus dan 2 dilewati, termasuk 26 tes domain P53 yang semuanya lulus. Vitest mencatat 369 lulus dan 2 dilewati. Tes web dan DB mencatat 12 lulus. Satu tes CLI dengan berkas fiktif juga lulus.

## CI GitHub 48944577373 · percobaan 1

- Job `check` serta WebKit 2/3 dan 3/3 lulus. Chromium 1280 berhenti sebelum tes browser karena unduhan Docker untuk Supabase Edge Runtime terkena batas permintaan. Laporan browser gagal diunggah karena ZIP belum terbentuk. WebKit 1/3 berhenti saat Docker tidak bisa memakai port database 60402 yang sudah terpakai.
- Setelah menyusul `origin/main`, 34 tes terkait lulus, mencakup 19 tes P53 dan pemeriksaan jalur Supabase, unduhan Edge Runtime tiruan, serta konfigurasi Playwright. Pembanding tetap memberi Rp0 untuk dua periode fiktif dan mendeteksi kasus sengaja beda Rp1. `pnpm typecheck`, `pnpm lint`, `pnpm test`, dan `pnpm build` lulus ulang.
- Kedua kegagalan terjadi pada persiapan lingkungan GitHub. Perbaikan konfigurasi runner berada di luar wilayah P53. Hasil pengulangan CI GitHub masih menunggu pemantau.

## Belum terbukti

- Perhitungan otoritatif di server dan pembatasan akses per peran belum tersedia. Impor fiktif di Staging belum dijalankan. Ketiganya menjadi syarat P54/P55.
- Pencocokan dengan angka dari arsip asli. PM/Owner menjalankannya di lingkungan lokal setara Staging.
