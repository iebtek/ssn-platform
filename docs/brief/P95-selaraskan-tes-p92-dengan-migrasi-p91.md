# P95 · CI `main` merah: tes P92 menolak baris bawaan migrasi P91 (cabang `codex/p95`)

**Tujuan:** CI `main` kembali hijau setelah P91 dan P92 bersatu, dengan bagian Baca dan revisi Periode gaji P92 benar-benar berjalan pada database baru, bukan berhenti di pemeriksaan awal.

**Keputusan Owner (15 Des 2026, "1 A, 2 A"):** tugas kecil P95. Pelaksana pertama agent Codex; bila gagal (kuota, 529, mati sebelum push), Orchestrator mengalihkan ke subagent Sonnet 5.5.

## Keadaan sekarang (dibaca Orchestrator dari log dan kode)

- CI `main` #49552832470 untuk `7380e626` (gabungan P92): merah hanya di job `check`, langkah "Uji Baca dan revisi Periode gaji P92 pada database yang baru dibuat". Run pasangan #49552832333 hijau.
- Galatnya: `AssertionError: Database uji P92 berisi data selain bawaan migrasi`, dari `pastikanBersih` (`tests/p92-periode-gaji.mjs:72`), dengan selisih `hrd.checkpoint_hanya_tiba` = 1.
- Penyebab: daftar bawaan `barisBawaan` (`tests/p92-periode-gaji.mjs:56`) dibuat sebelum P91 masuk. Migrasi `20261221009107_hrd_checkpoint_hanya_tiba.sql` baris 10 menanam satu baris (`insert into hrd.checkpoint_hanya_tiba default values;`). Cabang P92 hijau karena diuji tanpa migrasi P91.
- Dari pembacaan Orchestrator, migrasi P91 dan P92 lain hanya meng-insert di dalam fungsi, bukan saat migrasi. Itu belum terbukti sebagai satu-satunya selisih: pemeriksaan berhenti pada selisih pertama.

## Butir (satu commit per butir)

1. **Reproduksi dulu.** Pada database baru dari semua migrasi di `main`, jalankan tes P92 seperti CI (`node tests/p92-periode-gaji.mjs "supabase_db_<proyek>"`) dan catat daftar lengkap selisih terhadap `barisBawaan`, bukan hanya yang pertama muncul. Lampirkan di DEV-P95.
2. **Perbaiki daftar bawaan.** Tambahkan baris bawaan migrasi yang sah (minimal `hrd.checkpoint_hanya_tiba`: 1; tambah lain hanya bila butir 1 membuktikannya ditanam migrasi). Jangan melonggarkan `pastikanBersih`: tetap menolak baris data asing, dan tetap menolak jumlah yang berbeda dari bawaan.
3. **Bukti sebab-akibat.** Tes gagal pada keadaan sebelum perbaikan (dengan migrasi P91 terpasang) dan lulus sesudahnya. Pastikan pemeriksaan data asing masih gagal bila satu baris asing sengaja ditambahkan.
4. **Bagian Baca dan revisi benar-benar jalan.** Jalankan tes P92 penuh sampai selesai pada database gabungan dan laporkan hasilnya apa adanya, termasuk bila ada kegagalan baru di balik pemeriksaan awal (itu temuan, laporkan, jangan disembunyikan).

## Wilayah berkas

`tests/p92-periode-gaji.mjs`, `docs/modul/hrd/DEV-P95.md`, `QA-P95.md`. **Tidak** menyentuh `supabase/migrations/**`, aplikasi, atau berkas lain.

## Di luar lingkup

Mengubah migrasi P91 atau P92, melonggarkan pemeriksaan data bersih, melewati langkah CI, menyentuh Production, Staging, atau data.

## Dependensi

Tidak ada. Semua migrasi sudah di `main`.

## Cara uji Owner

Tidak ada yang perlu dicoba Owner.

## Selesai bila

Butir 1-4 dikerjakan, DEV-P95 dan QA-P95 terisi, CI cabang hijau, sudah di-push ke `codex/p95`. Laporkan jujur apa yang belum terbukti.
