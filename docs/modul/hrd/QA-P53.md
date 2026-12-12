# QA P53 · Rumus gaji dan uji mundur

| Bagian brief | Status | Bukti |
|---|---|---|
| Outlet | Lulus untuk kasus yang disepakati | 8 tes. Cakupan per komponen meliputi toleransi 5 menit dan batas denda berat 20/21 menit, penggandaan denda setelah kejadian kelima, banding sekali per hari, tarif kosong/Rp0, hari tanpa absen, pilihan jam, skema resign/probation, dan TF 2 minus. |
| CK | Lulus untuk kasus yang disepakati | 4 tes. Contoh memakai dua aturan jam dalam satu bulan. Tes mencakup batas 240 menit lembur, awal lembur bergeser saat telat, pembulatan rupiah, banding, dan label tunjangan. |
| Kontrak hitung | Lulus lokal | 2 tes memanggil kontrak yang sama untuk kedua jenis gaji dan menolak periode tarif keliru. Otorisasi server bersama belum diuji. |
| Uji mundur K20 | Lulus lokal dengan data fiktif | 5 tes. Dua periode cocok per komponen dan total saat diulang. Simulasi Rp1 beda memberi kode keluar 1, perbedaan `TF 2`/kolom `AH` tercatat per orang dan periode. Tes juga mendeteksi baris hilang/lebih, data acuan kosong, dan kasus tertunda. Uji impor via JSON memeriksa keluaran ringkas serta hak akses berkas rincian lokal. |
| Serah terima | Tersedia | Pemetaan di [DEV P53](DEV-P53.md). Pembandingan hanya memakai alat lokal. |

## Dua skenario fiktif yang masih menunggu keputusan

| Skenario | Sheet | P47 | Status P53 |
|---|---|---|---|
| Outlet, jam masuk ada, jam pulang kosong dan belum ada banding | Kolom `K/V` memberi 1 hari dan 12 jam jika baris dianggap sah oleh Sheet | 0 hari dan 0 jam, sesuai keputusan 8 | Tercatat terpisah. Pembanding menandai kasus tertunda ketika masukan historis menandai baris sebagai sah. |
| CK, banding lupa absen disetujui, absen lengkap 07.00–15.30, jam normal 07.00–15.00 | 8 jam reguler dan 30 menit lembur | 8 jam reguler dan 0 menit lembur | Tercatat terpisah sebagai keputusan tertunda. |

## Menjalankan pembanding

Dari folder proyek di laptop, dengan Node 26:

```sh
node scripts/hrd/uji-mundur-gaji.mjs --contoh
node scripts/hrd/uji-mundur-gaji.mjs --contoh-beda
```

Perintah pertama menampilkan **Rp0 selisih** untuk dua bulan fiktif. Perintah kedua memberi temuan untuk nilai TF 2 yang sengaja diubah. Satu ID yang sama boleh muncul di dua bulan, tetapi tiap daftar dalam satu bulan harus unik.

PM/Owner dapat membuat berkas JSON lokal berisi array satu atau dua objek `{ bulan, masukan, acuan }`. `masukan` berisi `MasukanGajiBulanan` per orang sesuai DEV. `acuan` berisi `{ id, komponen }` dari Sheet. Ikuti contoh bentuk data di `packages/domain/test/p53-fixture.mjs`. Pemeriksaan menerima nilai acuan numerik untuk seluruh komponen. Jalankan di lingkungan lokal setara Staging dengan berkas di luar area commit.

```sh
node scripts/hrd/uji-mundur-gaji.mjs --berkas /jalur/lokal/masukan.json --rincian /jalur/lokal/rincian-baru.json
```

Kode keluar 0 berarti cocok, 1 berarti ada temuan atau keputusan tertunda, 2 berarti masukan atau tujuan laporan gagal diproses. Simpan rincian per orang dan data acuan secara lokal. Layar HP dan tangkapan layar tidak berlaku karena P53 menyiapkan skrip tanpa layar aplikasi.

## Hasil pemeriksaan repo

`pnpm typecheck`, `pnpm lint`, `pnpm test`, dan `pnpm build` lulus. Lint melaporkan dua peringatan lama di `referensi-mockup/hrd-review.js`. Suite Node domain mencatat 365 lulus dan 2 dilewati, termasuk 19 tes P53 yang semuanya lulus. Vitest mencatat 369 lulus dan 2 dilewati. Tes web dan DB mencatat 12 lulus.

## CI GitHub 48944577373 · percobaan 1

- Job `check` serta WebKit 2/3 dan 3/3 lulus. Chromium 1280 berhenti sebelum tes browser karena unduhan Docker untuk Supabase Edge Runtime terkena batas permintaan. Laporan browser gagal diunggah karena ZIP belum terbentuk. WebKit 1/3 berhenti saat Docker tidak bisa memakai port database 60402 yang sudah terpakai.
- Setelah menyusul `origin/main`, 34 tes terkait lulus, mencakup 19 tes P53 dan pemeriksaan jalur Supabase, unduhan Edge Runtime tiruan, serta konfigurasi Playwright. Pembanding tetap memberi Rp0 untuk dua periode fiktif dan mendeteksi kasus sengaja beda Rp1. `pnpm typecheck`, `pnpm lint`, `pnpm test`, dan `pnpm build` lulus ulang.
- Kedua kegagalan terjadi pada persiapan lingkungan GitHub. Perbaikan konfigurasi runner berada di luar wilayah P53. Hasil pengulangan CI GitHub masih menunggu pemantau.

## Belum terbukti

- Alur impor/hitung di Staging dan akses per peran pada titik panggil server.
- Pencocokan dengan angka dari arsip asli. PM/Owner menjalankannya bersama setelah aturan untuk dua skenario tertunda dipastikan.
