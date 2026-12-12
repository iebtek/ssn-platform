# QA P75 · Denda telat saat banding lupa absen

| Kriteria | Hasil | Bukti |
|---|---|---|
| Banding lupa absen disetujui, masuk 10.06, pulang kosong | Lulus | Jadwal 09.45 dan toleransi 5 menit. Hadir 12 jam, dasar denda 21 menit, telat berat. |
| Jam masuk kosong | Lulus | Banding lupa absen tetap memberi 12 jam hadir. Dasar denda 0 menit. |
| Banding Telat disetujui | Lulus | Saat kedua banding disetujui, hadir 12 jam dan dasar denda 0 menit. Telat aktual tetap 21 menit. |
| Regresi P47 dan P53, termasuk keputusan 137 dan 138 | Lulus | 13 tes Vitest pada `jam-absen.test.ts` dan 28 tes Node P47/P53. |
| Uji mundur P53 K20 | Lulus | `--contoh` memberi Rp0 selisih pada dua periode fiktif. `--contoh-beda` mendeteksi selisih Rp1 pada TF 2 per karyawan dan agregat dengan kode keluar 1. |
| Pemeriksaan repo | Lulus | `pnpm typecheck`, `pnpm lint`, `pnpm test`, dan `pnpm build`. Vitest 379 lulus, 2 dilewati. Suite Node cakupan domain 372 lulus, 2 dilewati. Web dan DB 12 lulus. Lint memberi dua peringatan di berkas mockup lama. |
| Riwayat Absen dan Banding P47 | Lulus | 12 tes Playwright pada jalur 4. Masing-masing 4 di Chromium 360, Chromium 1280, dan WebKit 360. Skenario mencakup pengajuan oleh Crew, keseragaman daftar, serta lonceng Crew dan HRD. |
| CI cabang | Belum terverifikasi | Workflow cabang dijalankan PM setelah push. |

Arsip Sheet asli, Staging, dan HP fisik belum diuji. Bukti browser memakai akun lokal dan data fiktif. Tidak ada layar yang berubah untuk difoto atau dicoba ulang Owner.
