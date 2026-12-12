# QA BUG-19 · Impor omzet Majoo

| Kriteria | Hasil dan bukti |
|---|---|
| Ringkasan A–B terbaca | Lulus. Tes P50 yang sudah ada menghasilkan selisih omzet dan transaksi nol. |
| Ringkasan K–L terbaca | Lulus. Tes BUG-19 mengulang penolakan sebelum perbaikan. Sesudah perbaikan, selisih omzet dan transaksi nol serta hasil omzet harian sesuai data fiktif. |
| Alur baca Excel | Lulus untuk XLSX fiktif A–B di `tests/p50-pengaturan-jadwal.spec.ts`. Cakupan otomatis K–L terbatas pada tes unit `packages/domain/test/jadwal-cases.mjs`, yang memasok isi lembar sebagai baris dan kolom. |
| Pemeriksaan lain | Lulus. Tujuh tes Jadwal mencakup antara lain Outlet campur, tanggal tidak valid, duplikat berbeda, serta ringkasan kosong. |
| Browser lokal | Lulus 2/2 di Chromium 360 dan 1280 px. Tes P50 mencakup unggah XLSX fiktif A–B, pratinjau Cocok/Beda, penolakan berkas rusak, simpan ke respons database tiruan, dan impor ulang. Uji awal dihentikan saat tab belum muncul. Ulang dengan build yang memakai konfigurasi Supabase lokal lulus. |
| Tampilan | Diff hanya memuat pembaca, tes, dan catatan BUG-19. |
| CI cabang | Menunggu PM menjalankan CI GitHub setelah push. |

`pnpm typecheck`, `pnpm lint`, `pnpm test`, dan `pnpm build` lulus. Lint melaporkan dua peringatan di skrip mockup yang sudah ada. Vitest menjalankan 388 tes lulus dan melewati 2 tes. Pemeriksaan cakupan unit lulus.

## Uji HRD di Staging

1. Buka Head Office › HRD › Jadwal › Pengaturan jadwal › Omzet Majoo, di laptop atau HP.
2. Pilih berkas Detail Penjualan asli untuk satu Outlet dan bulan lalu.
3. Pastikan status **Cocok**, selisih omzet dan transaksi nol, dan **Simpan** tersedia.
4. Simpan, lalu buka Analisa tim di Jadwal untuk periode yang memakai omzet tersebut. Pastikan analisa terisi.

Uji berkas asli, penyimpanan di Staging, dan Analisa tim menunggu verifikasi HRD.
