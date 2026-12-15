# P93 · Opsi `--model` untuk agent (cabang `codex/p93`)

**Tujuan:** Orchestrator bisa menugaskan agent dengan model selain `gpt-6.2-sol` lewat jalur resmi (papan, pemantau, CI), terutama Claude Sonnet 5.5 sebagai cadangan saat kuota Codex habis, tanpa menjalankan `codex exec` dengan tangan. Tugas alat PM (tanpa `apps/`, `supabase/`, atau perubahan perilaku aplikasi).

**Keputusan Owner (15 Des 2026, "1 A"):** tugas teknis ini jalan sekarang di agent idle (prioritas C#6). Uji nyata Sonnet sesudahnya memakai butir F P91 setelah C#3 selesai ("2 B"). DeepSeek tidak dipakai dalam bentuk apa pun (Owner 15 Des).

**Keadaan sekarang:** `MODEL_AGEN = "gpt-6.2-sol"` di `pantau_agent.py` dipakai tetap oleh `argumen_model_agen(effort)`. `siapkan-tugas.sh` dan `--lanjut` hanya punya `--effort`. `web-runner-ci.py` sudah membaca `a.get("model")` untuk label, tetapi tidak ada yang menulis atau memakainya. Uji kecil 15 Des membuktikan `codex exec -m claude/claude-sonnet-5-5 -c model_reasoning_effort=medium` jalan lewat gateway Magpie.

## Butir (satu commit per butir)

1. **Opsi `--model`.** `siapkan-tugas.sh` (tugas baru dan `--lanjut`) dan subperintah `siapkan-tugas`/`lanjut-tugas` di `pantau_agent.py` menerima `--model <id>`. Bawaan tetap `gpt-6.2-sol`, jadi tanpa opsi ini perilaku dan argumen `codex exec` persis seperti sekarang.
2. **Daftar putih.** Hanya id yang sah: `gpt-6.2-sol`, `gpt-6.3-astra`, dan model Claude berawalan `claude/` (mis. `claude/claude-sonnet-5-5`, `claude/claude-haiku-5-5`). Selain itu ditolak dengan pesan jelas sebelum ada perubahan apa pun pada `agents.json`, papan, atau cabang. Penyedia berbayar lain (termasuk `deepseek/`) tidak termasuk.
3. **Tercatat dan dipertahankan.** Model dicatat per agent di `agents.json` (`model`, sejalan dengan `effort`). Lanjutan, antrean pesan (P82), dan penerusan CI merah memakai model tercatat itu, bukan bawaan, supaya sesi yang dimulai dengan Sonnet tidak diam-diam pindah ke Sol. `--lanjut --model` boleh mengganti model dan mencatatnya. `lepas-agent.sh` menghapus catatan model.
4. **Terlihat.** `cek-pm.sh` dan panel menampilkan model non-bawaan di baris agent (mis. `sonnet5.5·M`), bawaan tetap `6.2sol·H` seperti sekarang. Selaraskan dengan pembacaan `a.get("model")` di `web-runner-ci.py`.
5. **Tes.** Di `tes_pantau_agent.py`, tanpa menjalankan Codex asli (periksa argumen perintah yang dibangun): bawaan tidak berubah; `--model` dipakai pada tugas baru dan `--lanjut`; model tercatat bertahan lewat antrean pesan dan penerusan CI merah; id tidak sah ditolak tanpa mengubah data; lepas menghapus model. Tes harus gagal sebelum perubahan dan lulus sesudahnya.

## Wilayah berkas

`docs/brief/referensi-papan-tugas/**`, `docs/modul/alat-pm/DEV-P93.md`, `QA-P93.md`. Folder `../alat-pm/` yang terpasang tidak disentuh; Orchestrator memasang hasilnya setelah gabung (tulis langkah pemasangan di DEV-P93, termasuk cara membuktikan pemasangan).

## Di luar lingkup

Mengubah model bawaan, cadangan otomatis di pengaturan Magpie (hanya Owner yang mengubahnya), pemilihan tugas untuk Sonnet, tampilan panel di luar label model, aturan izin, urutan antrean, dan cara gabung.

## Dependensi

Tidak ada. Prioritas C#6 (alat PM).

## Cara uji Owner

Tidak ada yang perlu dicoba Owner. Orchestrator membuktikan lewat tes otomatis, lalu setelah dipasang menjalankan satu tugas uji dengan `--model` dan melaporkan model yang benar-benar melayani (dari log Magpie).

## Selesai bila

Butir 1-5 lulus tes, DEV-P93 dan QA-P93 terisi, sudah di-push ke `codex/p93`. Laporkan jujur apa yang belum terbukti.
