# P70 — Effort agent dipilih per tugas

**Tujuan:** Owner ingin menghemat token agent: tugas rutin memakai effort medium, tugas berisiko tetap high, dan PM bisa memilih tanpa menyunting skrip. Ini tugas teknis alat PM (tanpa `apps/`, tanpa perubahan perilaku aplikasi).

## Latar
`../alat-pm/pantau_agent.py` baris 30 mengunci `ARGUMEN_MODEL_AGEN = ("-m", "gpt-6.2-sol", "-c", "model_reasoning_effort=high")`, dipakai di tiga tempat `codex exec` (baris ±179, ±325, ±632). Keputusan Owner 12 Des: bawaan tugas baru `medium`; `high` untuk migrasi/RLS/SQL, diagnosis CI goyah, konflik gabungan, aturan bisnis rumit.

## Lingkup
1. `siapkan-tugas.sh` (baru dan `--lanjut`) menerima opsi `--effort medium|high` (bawaan `medium` untuk tugas baru; `--lanjut` bawaan = effort yang tercatat untuk sesi itu, atau `high` bila belum tercatat).
2. Effort tercatat per agen di `agents.json` (mis. kunci `effort`), supaya penerusan otomatis `tunggu-ci.sh` (CI merah) memakai effort yang sama dengan tugasnya.
3. Panel/`cek-pm.sh` menampilkan `6.2sol·M` atau `6.2sol·H` per agent (panel sudah menampilkan `6.2sol·H`).
4. Nilai di luar `medium|high` ditolak dengan pesan jelas. Tidak ada perubahan pada `~/.codex/config.toml`.
5. Tes untuk parser opsi dan pemilihan bawaan; tidak ada sentuhan ke `apps/`.

## Di luar lingkup
Mengubah effort agent yang sedang berjalan; mengubah model subagent; mengubah aturan bisnis.

## Selesai bila
- Tugas baru tanpa opsi berjalan dengan `medium`; `--effort high` berjalan dengan `high` (dibuktikan lewat argumen `codex exec` yang tercetak/tercatat, bukan klaim).
- `--lanjut` dan penerusan CI merah mempertahankan effort tugas.
- Tes alat PM lulus dan tidak ada perubahan di `apps/` maupun `supabase/`.

## Catatan
Tugas teknis murni (Owner 10 Des); PM menunggu ACC Owner sekali lagi sebelum meluncurkan (janji 12 Des).
