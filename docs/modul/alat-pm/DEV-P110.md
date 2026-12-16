# DEV P110 · Tes Node dan cache Excel

Dasar kerja `origin/main` di `0ce294bc`, yang memuat brief dan mencakup `3a8a610f`.

- **Tahap Node.** `package.json` menambahkan tes impor karyawan (4 kasus), uji mundur gaji (1), dan pekerja retensi (3) ke daftar eksplisit. Sembilan berkas lama dan tes paket dipertahankan. Operator `&&` menghentikan perintah saat Turbo gagal. Jika Turbo lulus, tahap Node tetap dijalankan dan kode keluarnya menjadi hasil `pnpm test`.
- **Cache tes domain.** `turbo.json` mencatat tepat tiga berkas yang diimpor langsung oleh `packages/domain/src/impor/template.test.mjs`: pembuat template, pembaca data awal, dan pembaca resep. Setiap jalur menunjuk satu berkas. Masukan bawaan Turbo dan keempat berkas sinkronisasi dokumen dipertahankan.

Hasil dan keterbatasan pengujian ada di [QA P110](QA-P110.md).

## Sisa untuk PM

Tinjau kedua commit dan periksa CI cabang. Pemeriksaan CI setelah gabung dan Staging mengikuti alur PM.
