# Riset: alat orkestrator agent vs alur kita

> PM 8 Des 2026. Sumber: README dan dokumen arsitektur publik di GitHub (kode belum ditelusuri). Keputusan Owner: ambil ide saja, tanpa memasang alatnya (3 B). Ide 1, 2, 3 jadi prioritas tapi dikerjakan nanti.

## Dua alat
- **Orchestrator.inc** (`OrchestratorInc/agent-orchestrator`, Apache-2.0): aplikasi desktop; tiap tugas punya agent, cabang, worktree sendiri sampai PR merge. Sangat dekat dengan alur kita.
- **Paperclip** (`paperclipai/paperclip`, MIT): server + dashboard "perusahaan agent" (struktur organisasi, anggaran, tujuan bisnis). Fokusnya bukan satu aplikasi.

## Perbandingan singkat
| Hal | Kita | Orchestrator | Paperclip |
|---|---|---|---|
| CI merah | PM baca log, lanjutkan agent manual | Otomatis kembali ke agent pemilik cabang | Tidak ada |
| Status tugas | Disunting manual | Dihitung dari fakta, tidak disimpan | Tiket |
| Peninjau | PM membaca diff | Agent peninjau sebelum manusia | Tahap approval |
| Kunci tugas | Penanda manual `agents.json` | Satu sesi satu tugas | Atomic checkout |
| Tugas berulang | Cron sesi (mati bila chat ditutup) | Tidak ada | Routines |
| Anggaran | Tidak ditampilkan | Pelacakan biaya | Batas per agent |

## Tujuh ide (urut manfaat)
1. CI merah otomatis kembali ke agent pemilik cabang (maks 2 percobaan, lalu lapor Owner). **Prioritas.**
2. Status tugas dihitung dari git/CI/agent, bukan disunting tangan. **Prioritas.**
3. Kunci agent atomik `ambil-agent.sh` untuk dua chat PM (kunci basi dicek lewat proses agent). **Prioritas.**
4. Peninjau kedua (subagent) untuk cabang `apps/` dan database.
5. Rutinitas tahan chat ditutup (launchd).
6. Deteksi agent yang berhenti menunggu jawaban.
7. Baris "tujuan" di tiap brief.

## Tidak diambil
Struktur organisasi agent, CEO agent, template perusahaan, anggaran per agent, dan mengganti seluruh alur dengan salah satu alat (aturan kita seperti mockup sebelum ubah UI, uji Staging Owner, dua chat PM, model Codex dikunci, CI runner laptop belum ada di mereka).
