# P125 · CI: batas waktu job Chromium (1280)

**Tujuan:** Membuat CI cabang dan `main` tidak lagi dibatalkan oleh batas waktu job Chromium (1280) pada suite yang masih sehat, supaya tugas yang menambah tes (P120, P122, P123 dan seterusnya) bisa dinilai hijau atau merah berdasarkan hasil tesnya, bukan jam.

**Status:** Tugas teknis pendukung di bawah mandat teknis Owner 17 Des 2026 dan Night Plan v5 (18 Des 2026). Tidak mengubah perilaku aplikasi, tampilan, aturan bisnis, data, hak akses, atau biaya.
**Dependensi:** Tidak ada.

## Latar belakang (terverifikasi dari run CI)

- Job `Chromium (1280)` di `.github/workflows/ci.yml` (`browser-chromium`) punya `timeout-minutes: 24`.
- Lama job itu sendiri: `main` 24837b39 = 20 menit, `main` e606dc9c = 22 menit, `codex/p119` = 16 menit, `codex/p124` = 17 menit (semua sukses).
- `codex/p122` di 55b0dd16 (sudah memuat `main` terbaru ditambah tes P122): job Chromium dibatalkan pada menit ke-24,5, sementara tiga shard WebKit dan `check` hijau. Penyebabnya batas waktu, bukan tes yang gagal.

## Yang dibuat

1. Naikkan `timeout-minutes` pada job `browser-chromium` saja dari 24 menjadi 40, dengan komentar satu-dua baris yang menyebut alasan dan durasi terukur di atas. Jangan mengubah job lain, nilai batas job lain, daftar tes, pemilihan tes, jumlah percobaan ulang, atau runner.
2. Catat di `docs/modul/qa-bersama/DEV-P125.md` dan `QA-P125.md` (folder boleh dibuat bila belum ada): sebelum/sesudah, durasi job Chromium dari run CI cabang ini, dan usulan lanjutan membagi Chromium menjadi beberapa shard seperti WebKit (usulan saja, tidak dikerjakan di tugas ini).

## Tidak termasuk

- Membagi Chromium menjadi shard, mengubah `playwright.config.ts`, `tests/run-e2e.mjs`, atau tes mana pun.
- Melonggarkan, melewati, atau menonaktifkan pemeriksaan apa pun.
- Perubahan kode aplikasi, migrasi, atau dokumen di luar DEV/QA tugas ini.

## Berkas bersama yang boleh disentuh

Brief ini menyebut `.github/workflows/ci.yml` secara eksplisit, hanya untuk butir 1.

## Kriteria selesai

- Diff `ci.yml` hanya satu baris `timeout-minutes` (ditambah komentar) pada `browser-chromium`.
- CI cabang hijau, termasuk job Chromium (1280). Catat durasi aktualnya di QA.
- Tidak ada perubahan lain di luar `.github/workflows/ci.yml` dan dua dokumen DEV/QA.

## Cara uji Owner

Tidak ada uji layar. Cukup bukti CI hijau dan diff satu baris.

## Batas kerja bersama

Ikuti `AGENTS.md`. Jangan sunting brief, PRD, aturan proyek atau STATUS. Laporkan koreksi dokumen tersebut di DEV kepada Orchestrator. Jangan menimpa perubahan tugas lain. Periksa identitas Git secara privat sebelum commit dan push. Lapor SHA tepat setelah push, tanpa menunggu CI (AGENTS.md baris 27), lalu berhenti.
