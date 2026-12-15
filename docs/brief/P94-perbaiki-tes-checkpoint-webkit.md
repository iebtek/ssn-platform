# P94 · CI `main` merah: tes Checkpoint gagal di WebKit 360 (cabang `codex/p94`)

**Tujuan:** CI `main` kembali hijau setelah P91 digabung, dengan sebab gagalnya dipastikan (bug aplikasi atau tes rapuh), bukan sekadar tes dilonggarkan, supaya P92 dan gabungan berikutnya bisa naik.

**Keputusan Owner (15 Des 2026, "1 A, 2 coba agent Codex dulu, bila gagal routing ke Sonnet 5.5"):** perbaikan dikerjakan sebagai tugas baru. Pelaksana pertama agent Codex; bila gagal, Orchestrator mengalihkan ke Sonnet 5.5.

## Keadaan sekarang (dibaca Orchestrator dari log CI)

- CI `main` #49530864185 untuk `4d296077` (gabungan P91): merah di `WebKit (3/3)` pada percobaan 1 dan 2. Job lain hijau.
- Gagal di kedua percobaan: `tests/p91-checkpoint-aman.spec.ts:163` "penolakan duplikat dari antrean menyegarkan data server tanpa muat ulang". Polling 5 dtk `expect.poll(() => pembacaan).toBeGreaterThan(1)` (baris 176) tidak terpenuhi, lalu tes macet di `page.context().close()` sampai batas 120 dtk.
- Goyah (gagal sekali, lulus saat diulang): `tests/p91-alur4.spec.ts:76` (gagal di `expect(...).toBe(true)` baris 132, pilihan jam harus berada di dalam kotak pemotongnya) dan `tests/p91-checkpoint-aman.spec.ts:182`.
- Di CI cabang P91 (`babde9d6`, #49519755453) ketiga tes itu lulus di WebKit 360 (tes baris 163 lulus 1,5 dtk). Penyebab beda antara cabang dan `main` belum diketahui.
- Kode yang diuji: `apps/web/app/head-office/checkpoint/layar.tsx` (`ulangAntrean` mengembalikan `perluSegar`; efek di sekitar baris 258 memanggil `segarkan()`; pendengar `online`/`offline` di sekitar baris 241).

## Butir (satu commit per butir)

1. **Reproduksi dulu.** Jalankan lokal profil `webkit-360` seperti CI: `node scripts/lokal/jalur.mjs test --grep-invert 'alamat kosong' --project=webkit-360 --shard 3/3` dan tes baris 163 berulang (`--repeat-each`). Catat apakah gagalnya terulang, dan bila tidak, bedanya dengan runner CI. Lampirkan hasil di DEV-P94.
2. **Tentukan sebab.** Tulis di DEV-P94 apakah `segarkan()` memang tidak terpanggil di WebKit (bug aplikasi pada perbaikan temuan C P91) atau tesnya yang rapuh (mis. peristiwa `online` dikirim sebelum pendengar terpasang, urutan `setFixedTime`, penghitung `pembacaan`). Sebut bukti, jangan menebak.
3. **Perbaiki sebabnya.** Bug aplikasi diperbaiki di aplikasi. Tes rapuh dibuat andal dengan menunggu kondisi nyata, bukan menaikkan batas waktu, menambah retry, atau melewati tes. Pertahankan makna tes (penolakan duplikat menyegarkan data server tanpa muat ulang).
4. **Dua tes goyah.** Periksa `p91-alur4.spec.ts:76` dan `p91-checkpoint-aman.spec.ts:182` dengan cara yang sama; perbaiki bila sebabnya jelas, bila tidak catat di QA-P94 apa yang diketahui.
5. **Bukti sebab-akibat.** Tes yang diperbaiki gagal pada kondisi rusak yang disengaja (atau pada kode lama bila itu bug) dan lulus sesudah perbaikan. Jalankan ulang shard 3/3 WebKit 360 beberapa kali, laporkan jumlah lulus/gagal apa adanya.

## Wilayah berkas

`tests/p91-*.spec.ts`, `tests/p91-lokal*`, `apps/web/app/head-office/checkpoint/**` hanya bila sebabnya bug aplikasi, `docs/modul/hrd/DEV-P94.md`, `QA-P94.md`. **Tidak** menyentuh `supabase/migrations/**` (nomor `009200` milik P92 menunggu) atau berkas di luar daftar ini.

## Di luar lingkup

Perubahan tampilan atau aturan bisnis Checkpoint, menaikkan batas waktu global, mematikan profil WebKit, menyentuh Production, Staging, atau data.

## Dependensi

Tidak ada. P92 (`codex/p92`, `d1f5f03a`) menunggu CI `main` hijau setelah tugas ini digabung.

## Cara uji Owner

Tidak ada yang perlu dicoba Owner. Bila sebabnya bug aplikasi, Orchestrator menjelaskan dampaknya ke Owner sebelum gabung.

## Selesai bila

Butir 1-5 dikerjakan, DEV-P94 dan QA-P94 terisi (sebab, bukti, yang belum terbukti), CI cabang hijau di semua profil, sudah di-push ke `codex/p94`. Laporkan jujur apa yang belum terbukti.
