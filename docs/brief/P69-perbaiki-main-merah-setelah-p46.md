# P69 · Perbaiki `main` merah setelah P46 digabung (cabang `codex/p69`)

> orchestrator#1, 12 Des 2026. Tugas teknis (Owner 10 Des): tidak mengubah tampilan, aturan bisnis, atau data. Dikerjakan segera karena Staging tidak bisa memuat P46 dan CI `main` merah.

**Tujuan:** CI `main` (run 48825991686) dan migrasi Staging (run 48825991547) merah sejak P46 digabung (`5347a0b2`), sehingga Owner belum bisa menguji P46 di Staging dan setiap CI `main` berikutnya ikut merah.

## Dua masalah (dicek PM dari log)
1. **Migrasi Staging menolak urutan.** `supabase db push` gagal: "Found local migration files to be inserted before the last migration on remote database" untuk `20261211004600_hrd_absensi.sql` dan `20261211004601_hrd_hasil_absen_wakil.sql`. Staging sudah memuat migrasi P52 (`20261211005200`) dan P59 (`20261211005900`–`005902`), yang bernomor lebih besar. P46 belum pernah diterapkan di Staging maupun Prod.
2. **Tes paket domain merah.** `pnpm test` di `packages/domain` gagal: "89.24% line coverage does not meet threshold of 90%" (`coverage` di `packages/domain/package.json`). Berkas `src/hrd/*.ts` (mis. `absensi.ts` 34,69%, `tarif-gaji.ts` 60%) berpengaruh besar. Cabang P46, P52, dan P59 hijau sendiri-sendiri; gabungannya di bawah ambang.

## Lingkup
1. **Nomor migrasi.** Ganti nama dua migrasi P46 menjadi nomor yang lebih besar dari migrasi terakhir di `main` (`20261211005902`), mis. `20261211006000` dan `20261211006001`, dengan isi tidak berubah. Jangan memakai `--include-all` dan jangan mengubah `staging.yml`. Cari semua rujukan nomor lama (tes pgTAP, dokumen DEV/QA P46, `peta-migrasi`, tipe turunan) dan sesuaikan. Cek bahwa cabang `codex/p47` dan `codex/p50` memakai nomor di atas `20261213000000` sehingga urutannya tetap aman; bila tidak, catat di DEV.
2. **Cakupan tes domain.** Tambahkan tes unit yang bermakna (perilaku nyata, bukan sekadar memanggil fungsi) untuk kode di `packages/domain/src/hrd/` yang belum tercakup, sampai cakupan baris ≥ 90% dengan selisih aman (target ≥ 91%). Jangan menurunkan ambang, jangan mengecualikan berkas dari cakupan, dan jangan mengubah kode produksi kecuali ada bug yang ditemukan (laporkan bila ada).
3. **Bukti.** Jalankan di database bersih: migrasi lokal terapkan berurutan, `pnpm test` paket domain, typecheck, lint. Tulis `docs/modul/platform/DEV-P69.md` dan `QA-P69.md` ringkas (penyebab, perubahan, hasil).

## Wilayah berkas
`supabase/migrations/` (hanya ganti nama dua berkas P46), `supabase/tests/` dan dokumen yang merujuk nomor lama, `packages/domain/src/**/*.test.ts` dan `packages/domain/test/`, `docs/modul/platform/`. Tidak menyentuh `apps/`.

## Cara uji PM
Daftar berkas diff hanya di wilayah di atas, CI cabang hijau, lalu gabung ke `main` dan CI `main` serta migrasi Staging hijau.

## Sesudah selesai
Push cabang, tulis hasil, berhenti. PM menggabungkan dan memantau CI `main`.
