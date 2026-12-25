# P152 · Panel menampilkan model worker yang sebenarnya (cabang `codex/p152`)

**Tujuan:** Owner tahu kapan worker dikerjakan Codex, Sonnet, atau Helium. Rantai magpie memindahkan model otomatis, sedangkan panel hanya menampilkan model yang diminta. Tugas Alat Orchestrator, tanpa `apps/`, `supabase/`, atau perubahan perilaku aplikasi.

**Keputusan Owner (25 Des 2026, `LOCK P152`):** urutan worker Codex → Sonnet → Helium lewat rantai magpie; Ponytail menyala di semua worker. P150 dibatalkan.

## Keadaan sekarang

- `label_model_agen`/`nama_model` di `pantau_agent.py` dan `model_agent` di panel memakai kolom `model` di `agents.json` (yang diminta).
- `magpie usage --csv --last <dur>` memuat per permintaan: `time`, `session`, `requested_model`, `served_model`, `model`, `status`, token. `session` cocok dengan sesi worker. Contoh yang pernah terlihat: diminta `codex/gpt-6.2-sol`, dijawab `claude-sonnet-5-6`; diminta `agy-tui/gemini-helium`, dijawab `gemini-helium`.
- Permintaan `codex/codex-auto-review` (pemeriksa izin) memakai sesi sendiri atau sesi worker dan **bukan** model penulis; jangan dihitung.
- `status_model.py` sudah membaca CSV magpie untuk status Orchestrator. Pakai ulang pola baca dan batas waktunya.
- `pantau_agent.py` yang terpasang sekarang menyalakan Ponytail secara bawaan (`set_defaults(ponytail=True)` pada `siapkan-tugas` dan `lanjut-tugas`). Samakan di sumber repo bila sumbernya masih mati, supaya pemasangan tidak membalikkannya.

## Butir (satu commit per butir)

1. **Model penjawab per worker.** Label worker di panel dan `cek-pm.sh` memakai model penjawab dari permintaan berhasil terbaru pada sesi tugas itu, nama singkat mudah dibaca (mis. `GPT 6.2 Sol`, `Claude Sonnet 5.6 (cadangan)`, `Gemini Helium (cadangan)`). Belum ada bukti, data basi, atau magpie gagal dibaca: tampilkan model yang diminta dengan keterangan belum terbukti; panel tidak boleh rusak atau melambat terasa.
2. **Riwayat per tugas.** Di kartu worker: jumlah permintaan dan token keluaran per model penjawab untuk sesi tugas itu (ringkas), dan tanda Ponytail yang sudah ada.
3. **Peringatan di luar rantai.** Bila penjawab bukan Codex, Sonnet, atau Helium, tandai jelas di kartu. Worker yang sengaja diluncurkan `--model claude/...` tidak diberi peringatan selama penjawabnya sama dengan yang diminta.
4. **Tes.** Data CSV sintetis, tanpa menjalankan magpie asli: tiap model, cadangan, data kosong, rusak, basi, pemeriksa izin diabaikan, di luar rantai, dan Ponytail bawaan menyala. Tes baru gagal sebelum perubahan. Jalankan tes alat yang sudah ada dan sebutkan kegagalan lama terpisah (`tes_pantau_agent.py::test_panel_menunggu_jawaban_pm` sudah gagal di versi terpasang karena `panel.baris_agent` tidak ada).

## Privasi

Kolom akun/penyedia di CSV berisi alamat email. Jangan menyimpan, menampilkan, mencetak, atau memasukkannya ke tes, dokumen, atau gambar.

## Bacaan

`docs/brief/referensi-papan-tugas/**` (sumber alat dan tes), `docs/brief/P130-ponytail-per-agent.md`, `docs/modul/alat-pm/DEV-P130.md` (cara pasang dan balikkan).

## Wilayah berkas

`docs/brief/referensi-papan-tugas/**`, `docs/modul/alat-pm/DEV-P152.md`, `docs/modul/alat-pm/QA-P152.md`. Jangan menyentuh folder `../alat-pm/` yang terpasang, `~/.codex/`, atau konfigurasi magpie. Orchestrator memasang sesudah gabung; tulis langkah pasang dan balikkan di DEV-P152.

## Di luar lingkup

Mengubah rantai model, akun, kuota, biaya, model atau effort bawaan, aturan izin, urutan antrean, cara gabung.

## Cara uji Owner

Buka panel saat ada worker berjalan. Model di kartu harus sama dengan catatan magpie untuk sesi itu.

## Selesai bila

Butir 1–4 lulus tes, DEV-P152 dan QA-P152 terisi, cabang `codex/p152` di-push. Laporkan yang belum terbukti.
