# P66 · Skrip satu perintah untuk menyiapkan dan meluncurkan tugas agent (cabang `codex/p66`)

> orchestrator#1, 11 Des 2026. Owner 3 A. Tugas teknis (alat PM), tidak menyentuh `apps/`.

**Tujuan:** orchestrator cukup memutuskan dan meninjau; langkah persiapan yang sekarang diketik satu per satu (buat cabang, ambil agent, rapikan papan, luncurkan agent + pemantau) dijalankan satu skrip tanpa memakai token model.

## Yang sekarang dikerjakan PM dengan tangan
1. `git fetch`, pindahkan worktree agent ke cabang baru `codex/<kode>` dari `origin/main` (worktree C#1 `.worktrees/p3`, C#2 `p4`, C#3 `p5`; baca dari `agents.json` bila ada, jangan dikodekan mati bila sudah tercatat di sana).
2. `bash ../alat-pm/ambil-agent.sh <C#n> <brief> <judul> codex/<kode> <chat>` lalu ambil nomor `Sesi:`.
3. Di `../alat-pm/papan.json` kartu `todo` dengan kode itu: hapus `antre_sejak` dan `tunggu_aba`, hapus "⏸ " di judul.
4. `codex exec resume -m gpt-6.2-sol -c model_reasoning_effort=high -o /tmp/ssn-pantau/laporan-C<n>.txt <sesi> "<prompt>" > /tmp/ssn-pantau/log-C<n>.txt 2>&1 < /dev/null; bash ../alat-pm/tunggu-tugas.sh <C#n>`.

## Butir (satu commit per butir)
1. **`alat-pm/siapkan-tugas.sh <C#n> <kode> <brief> <judul> <chat> [--catatan "<teks>"]`** (kode di repo seperti alat pantau lain, mis. sub-perintah di `pantau_agent.py`): jalankan langkah 1–4 berurutan. Prompt baku: "Tugas baru dari PM (<chat>): kerjakan brief <brief> di cabang codex/<kode> (worktree ini). Baca utuh brief itu, aturan bersama yang dirujuknya, dan AGENTS.md. Satu commit per butir, tulis DEV/QA sesuai brief, jalankan tes terkait, push cabang. Bila sumber bentrok atau butuh keputusan bisnis, berhenti dan tanya PM di jawaban akhir." + catatan bila ada. Kode kartu harus lolos pola KODE di `papan-tugas.py`.
2. **Penolakan aman:** berhenti tanpa mengubah apa pun bila agent tidak Siaga, worktree kotor, cabang `codex/<kode>` sudah ada (sarankan lanjutan sesi lama), berkas brief tidak ada, atau kartu tidak ada di `todo`. Kunci yang sama dengan `ambil-agent.sh`. Bila gagal setelah agent diambil, lepas lagi dan kembalikan papan.
3. **`--lanjut <C#n> "<pesan>"`:** lanjutkan sesi cabang yang sedang dipegang agent (jawaban PM) dengan perintah langkah 4 yang sama.
4. **Tes** (pola tes alat pantau yang ada, tanpa memanggil Codex sungguhan): jalur sukses, tiap penolakan, rollback, papan diperbarui hanya kartunya sendiri. Perbarui `CLAUDE.md` bagian "Alat agent" dan skill `pm-mulai` dengan cara pakainya.

## Tidak termasuk
Memutuskan tugas mana yang boleh jalan (gerbang izin tetap di PM), menggabung cabang, rilis.

## Selesai bila
Tes alat pantau lulus; DEV/QA di `docs/modul/alat-pm/`; PM bisa meluncurkan tugas dengan satu perintah `run_in_background`.
