# P130 · Nyala/mati Ponytail per agent (cabang `codex/p130`)

**Tujuan:** Orchestrator bisa menyalakan Ponytail (aturan "kode sesedikit mungkin") pada satu tugas agent lewat jalur resmi, supaya hematnya bisa diukur dengan pembanding sebelum dipakai semua agent. Tugas Alat Orchestrator, tanpa `apps/`, `supabase/`, atau perubahan perilaku aplikasi.

**Keputusan Owner (22 Des 2026, "8 A"):** C#6 menambah pilihan nyala/mati per agent, lalu diuji di satu agent. Dipertahankan bila hemat minimal 20% tanpa menambah revisi. Bawaan tetap mati.

**Keadaan sekarang:** Ponytail 5.4.0 terpasang di Codex dalam keadaan mati. Profil Codex `ponytail` menyalakannya. `codex exec -p ponytail resume …` diterima Codex CLI 0.177.4, sedangkan `codex exec resume -p ponytail …` ditolak. Peluncur (`mulai_resume` dan `buat_sesi` di `pantau_agent.py`) belum mengenal pilihan ini. Pola tugas ini sama dengan P93 (`--model`).

## Butir (satu commit per butir)

1. **Opsi `--ponytail` dan `--tanpa-ponytail`.** Diterima `siapkan-tugas.sh` (tugas baru dan `--lanjut`) serta subperintah `siapkan-tugas`/`lanjut-tugas`. Tugas baru tanpa opsi = mati, dan argumen `codex exec` persis seperti sekarang. Kedua opsi sekaligus ditolak sebelum ada perubahan pada `agents.json`, papan, atau cabang.
2. **Proses tetap dikenali.** `berjalan()` di `pantau_agent.py` mencocokkan teks `codex exec resume` yang berurutan, sehingga `-p ponytail` di antaranya membuat agent yang bekerja terbaca berhenti. Sesuaikan pengenalan proses di **semua** pemakai (pemantau, panel, antrean pesan, penerusan CI, `cek-pm.sh`, `lepas-agent.sh`). Bentuk lama tetap dikenali, dan sesi agent lain atau perintah `codex exec` yang bukan milik sesi itu tetap tidak cocok.
3. **Tercatat dan dipertahankan.** Pilihan dicatat per agent di `agents.json` (`ponytail`, hanya `true`; kunci tidak ada = mati). Lanjutan, antrean pesan, dan penerusan CI merah memakai pilihan tercatat, seperti `model` dan `effort`. `--lanjut` dengan salah satu opsi mengganti dan mencatatnya. `lepas-agent.sh` menghapus catatannya. Nilai selain boolean ditolak dengan pesan jelas.
4. **Terlihat.** Label agent di `cek-pm.sh` dan panel diberi akhiran `·PT` bila menyala (mis. `6.2sol·M·PT`). Bila mati, label tidak berubah.
5. **Tes.** Tanpa menjalankan Codex asli (periksa argumen yang dibangun): bawaan tidak berubah; opsi menyala pada tugas baru dan `--lanjut`; bertahan lewat antrean dan CI merah; `--tanpa-ponytail` mematikan; opsi ganda dan nilai rusak ditolak tanpa mengubah data; proses dengan dan tanpa profil dikenali, sesi lain tidak; lepas menghapus catatan. Tes baru harus gagal sebelum perubahan dan lulus sesudahnya. Jalankan juga seluruh tes alat yang sudah ada.

## Wilayah berkas

`docs/brief/referensi-papan-tugas/**`, `docs/modul/alat-pm/DEV-P130.md`, `docs/modul/alat-pm/QA-P130.md`. Jangan menyentuh folder `../alat-pm/` yang terpasang maupun `~/.codex/`. Orchestrator memasang hasilnya setelah gabung; tulis langkah pemasangan, pengembalian, dan cara membuktikannya di DEV-P130.

## Di luar lingkup

Mengubah isi atau versi Ponytail, menyetujui hook, memakai `--dangerously-bypass-hook-trust`, menyalakan Ponytail sebagai bawaan, mengubah model atau effort bawaan, aturan izin, urutan antrean, cara gabung, dan `AGENTS.md`.

## Dependensi

Tidak ada untuk kode. Uji nyata sesudah pemasangan butuh hook Ponytail aktif di Codex (dikerjakan Owner).

## Cara uji Owner

Tidak ada layar aplikasi yang perlu dicoba. Setelah dipasang, Orchestrator membuktikan aturan Ponytail benar-benar terbaca pada satu sesi, lalu menjalankan tugas uji dan pembandingnya. Owner menerima perbandingan token, jumlah revisi, dan CI merah untuk memutuskan dipertahankan atau dimatikan.

## Selesai bila

Butir 1–5 lulus tes, DEV-P130 dan QA-P130 terisi, dan cabang `codex/p130` sudah di-push. Laporkan apa yang belum terbukti.
