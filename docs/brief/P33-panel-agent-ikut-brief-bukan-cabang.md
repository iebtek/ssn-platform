# P33: panel mencocokkan agent ke tugas lewat brief yang dipegang, bukan nama cabang

> PM 9 Des 2026, ACC Owner ("1a", sesudah usulan PM). Alat PM (tanpa `apps/`, tanpa Staging). Cabang `codex/p33` dari `origin/main`. Berkas alat ada di `~/Documents/claude-project/alat-pm/`; salin hasil ke `docs/brief/referensi-papan-tugas/` seperti P26 dan P31.

**Tujuan:** dua tugas bisa memakai satu cabang (P32 dikerjakan di cabang `codex/p30`). Panel menampilkan C#3 sebagai "working P30" dan kotak ONGOING TASK kosong ("No open tasks"), padahal `agents.json` mencatat C#3 memegang P32. Owner menegur tampilan ini (9 Des).

## Fakta yang sudah diperiksa PM
- `agents.json` C#3 benar: `brief` = P32, `judul` = "P32 Revisi gabungan temuan uji P30", `cabang` = `codex/p30`.
- Di `pantau-codex.py` (blok `for a in daftar:` sekitar baris 1440, fungsi yang membangun kamus `agen`), tugas ditentukan dari nama cabang: `kode = re.sub(r"^codex/", "", cab)` lalu dicocokkan ke `daftar_tugas`. Cabang `codex/p30` selalu menghasilkan kode `p30`.
- Akibatnya kartu P32 (ada di `papan.json` todo, agent C#3) tidak punya agent, dan kartu P30 mengambil agent C#3.

## Lingkup
1. Tentukan tugas pemegang dari **kode brief** di `agents.json` (nama berkas `docs/brief/P32-...` menghasilkan P32, `docs/brief/bug/BUG-n-...` menghasilkan BUG-n). Nama cabang hanya cadangan bila brief kosong atau tidak dikenal.
2. Bila dua tugas berbagi satu cabang, hasil per-cabang (CI cabang, push, commit, tahap Push/CI) tetap dibaca dari cabang itu untuk **tugas yang dipegang agent**. Tugas lain yang sama cabang tidak ikut menampilkan agent.
3. Periksa semua pemakai pemetaan yang sama (panel, `papan-tugas.py`, `cek-pm.sh`, `ringkas_pm.py`, `pantau_agent.py`) dan samakan.
4. Kotak ONGOING TASK menampilkan tugas yang dipegang agent (P32), tidak kosong.
5. Tes ramping dengan data tiruan (tanpa GitHub atau Codex sungguhan): (a) brief P32 + cabang `codex/p30` = tugas P32; (b) brief P30 + cabang `codex/p30` = tugas P30 (perilaku lama tetap); (c) brief BUG-n; (d) brief kosong memakai cabang; (e) dua kartu berbagi cabang hanya satu yang berisi agent. Verifikasi dengan data nyata: panel menampilkan "C#3 working P32".
6. Jangan ubah `agents.json`, `papan.json`, `tugas-ok.json`, atau berkas milik agent lain. Jangan ubah tata letak atau label panel.
7. `docs/modul/platform/DEV-P33.md` dan `QA-P33.md`.

## Kriteria selesai
Tes lulus, skrip aktif di `alat-pm/`, hasil disalin ke `docs/brief/referensi-papan-tugas/`, commit dan push cabang. PM menjalankan CI dan menggabung (cabang tanpa `apps/`).
