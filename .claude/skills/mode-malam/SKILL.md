---
name: mode-malam
description: Mode malam Orchestrator SSN Platform. Owner mengetik `/mode-malam on` sebelum tidur supaya Orchestrator terus memantau, menggabungkan, dan meluncurkan tugas yang sudah di-ACC tanpa menunggu Owner; `/mode-malam off` (atau pesan apa pun dari Owner) mematikannya dan Orchestrator memberi laporan pagi.
---

# Mode malam (Owner 10 Des 2026, grill)

Tujuan: agent tidak menganggur dan progres jalan terus selama Owner tidur, tanpa melanggar gerbang izin.

Status mode disimpan di `/Users/iebtek/Documents/claude-project/alat-pm/mode-malam.json` (`aktif`, `sejak`, `chat`) dan catatan semalam di `/Users/iebtek/Documents/claude-project/alat-pm/catatan-malam.md`, supaya tetap terbaca setelah compact. **Setiap kali bangun (cron, notifikasi agent/CI), baca dulu `mode-malam.json`.**

## `/mode-malam on`

1. Tulis `mode-malam.json` → `{"aktif": true, "sejak": "<tanggal jam>", "chat": "orchestrator#1"}` (hanya ada satu orchestrator sejak Owner 12 Des). Kosongkan `catatan-malam.md` lalu isi judul tanggal.
2. Penjaga layar dan Mac: bila belum ada, jalankan `caffeinate -dims` dengan `run_in_background` (tanpa `&`/`nohup`).
3. Pemantau: pemantau gabungan agent/CI sudah ikut jalan lewat `siapkan-tugas.sh` (jangan menjalankan `tunggu-agent.sh` terpisah). Pastikan pemeriksa CronCreate 30 menit ada (CronList); prompt cron membaca `mode-malam.json` lebih dulu. Bila agent bekerja tetapi tidak ada proses pemantau, panggil `siapkan-tugas.sh --lanjut` hanya untuk tugas ACC yang memang perlu dilanjutkan.
4. Balas Owner singkat: tugas apa saja yang boleh dijalankan/digabung malam ini (tugas ACC di `todo` papan beserta antriannya) sesuai aturan chat ringkas di CLAUDE.md. Tanpa pertanyaan.

## Selama mode malam menyala

**Boleh tanpa Owner** (catat tiap tindakan ke `catatan-malam.md`):
- **Gabung ke `main` (naik Staging)** cabang tugas yang sudah Owner ACC (ada di `todo`/antrian papan), termasuk yang mengubah `apps/`, setelah **CI hijau + peninjau kedua** selesai dan temuannya yang penting sudah diperbaiki agent. Gabung bergiliran, satu cabang per CI `main`. CI `main` merah sesudah gabung → lanjutkan agent pemilik cabang. Sejak pilihan A Owner 12 Des, aturan gabung Staging ini berlaku juga siang; pakai `bash /Users/iebtek/Documents/claude-project/alat-pm/gabung.sh <cabang> <sha> "<judul>"` (path ABSOLUT, Owner 13 Des; tulis baris bukti CI/peninjau di chat dulu). Uji Owner di Staging sebelum Prod dan izin Prod tidak berubah.
- **Urutan gabung menurut nomor migrasi:** sebelum menggabung cabang yang punya migrasi baru, bandingkan nomor migrasinya dengan cabang lain yang belum digabung; `db push` tidak memakai `--include-all`, jadi migrasi bernomor lebih kecil harus masuk lebih dulu. Saat ini **P49 digabung lebih dulu dari P51**. Ragu urutannya → jangan gabung, catat untuk pagi.
- **Pemeriksa izin menolak (gabung ke `main`, pemasangan ke `alat-pm`, peluncuran agent):** jangan diakali dan jangan diulang dengan cara lain. Catat tindakan yang ditolak dan alasannya di `catatan-malam.md`, tulis skrip persis perintahnya di folder tmp job (`$CLAUDE_JOB_DIR/tmp/`), dan siapkan untuk dijalankan Owner dengan `! bash <skrip>` di laporan pagi. Malam hari tidak ada yang menjalankan `!`, jadi pekerjaan lain yang tidak terhalang tetap lanjut. Pemasangan alat PM ke `alat-pm` (mis. panel) tidak dipaksakan malam hari.
- **Kuota Claude habis:** Magpie memakai cadangan Codex GPT-6.2-Sol; aturan dan wewenang sama. Peninjau kedua yang dilayani Codex ditulis "peninjau cadangan (Codex)" di catatan malam.
- **Lock requirement dan C#6 alat PM (Owner 13 Des):** `LOCK <kode>` dari Owner = izin jalan (pengganti aba-aba); tanpa LOCK = Draf, tidak diluncurkan. Syarat nyata antar tugas → `menunggu_tugas` di `papan.json`, tampil "Menunggu", diluncurkan Orchestrator begitu syarat digabung. C#6 diutamakan untuk tugas Alat PM tetapi boleh tugas lain; bila sibuk, tugas alat PM menunggu C#6. Rincian di `CLAUDE.md`.
- Agent selesai → luncurkan tugas berikutnya **hanya dari antrian yang sudah di-ACC** (urut `antre_sejak`, urgent duluan). Usulan tugas baru dari Backlog tidak diluncurkan; simpan untuk pagi. (1 A) Butir antrean bertanda `"tunggu_aba": true` (judul diawali ⏸, mis. paket HRD M4–M6) **tidak diluncurkan** siang maupun malam sampai Owner memberi aba-aba gelombangnya; saat aba-aba datang, Orchestrator menghapus tanda itu (Owner 11 Des).
- **Tugas teknis** (lihat bagian di bawah) boleh diluncurkan saat agent longgar.
- Agent menganggur tanpa tugas ACC/teknis → Orchestrator menyiapkan draf brief dan usulan untuk pagi (dokumen saja). (3 A)
- Pertanyaan bisnis/tampilan dari agent → agent memilih opsi paling sesuai mockup dan PRD, catat di DEV.md "Perlu keputusan Owner"; Orchestrator salin ke `catatan-malam.md`. Pekerjaan tidak berhenti. (6 A)
- Pemeriksa 30 menit + notifikasi selesai seperti biasa (5 A). Cek rutin cukup di panel.

**Tetap dilarang:** rilis Prod, tugas baru tanpa ACC (selain tugas teknis), mengubah aturan bisnis/tampilan di luar PRD dan mockup yang disetujui.

## Tugas teknis (Owner 10 Des, berlaku siang dan malam)

Tugas yang **tidak mengubah apa yang dilihat atau dialami pengguna**, aturan bisnis, maupun data: penstabil CI, tes flaky, skrip/alat PM, perapian kode tanpa perubahan perilaku, tindak lanjut teknis di STATUS atau temuan peninjau kedua yang bersifat teknis. Orchestrator boleh menulis brief, mengambil agent yang longgar (tidak ada tugas ACC antre), meluncurkan, lalu menggabungkan ke `main` setelah CI hijau (+ peninjau kedua bila menyentuh `apps/` atau `supabase/`). Kabari Owner sesudahnya. Ragu apakah tugas itu teknis murni → bukan; jadikan usulan.

## Mati: `/mode-malam off` atau pesan apa pun dari Owner

Pesan Owner = teks yang Owner ketik sendiri (bukan prompt cron, bukan notifikasi agent/CI/tugas latar). Saat itu juga (2 B):
1. Tulis `mode-malam.json` → `{"aktif": false, ...}`; hentikan `caffeinate` (TaskStop) bila Orchestrator yang menyalakannya **dan** tidak ada agent yang masih bekerja (Mac tertidur = agent berhenti). Pemantau agent/CI dan cron 30 menit tetap jalan selama masih ada agent bekerja (aturan biasa).
2. Jawab pesan Owner, lalu **laporan pagi** dari `catatan-malam.md`:
   - Yang terjadi semalam: tugas selesai, digabung ke Staging (apa yang perlu dites Owner), CI, tugas teknis.
   - Keputusan Owner yang terkumpul (pilihan agent di DEV.md yang perlu dicek).
   - Usulan untuk tiap agent menganggur, bernomor dengan rekomendasi.
   - Status rutin agent (C#1–C#6), CI, dan antrean tidak diulang di chat karena sudah ada di panel. Sampaikan hanya hasil siap diuji, kendala penting (termasuk tindakan yang ditolak pemeriksa izin beserta skripnya), dan keputusan Owner.
   - Akhiri "Balas dengan nomor dan huruf, mis. 1 A, 2 B" dan baris terakhir = jawaban rekomendasi.

Catatan: mode malam hanya hidup selama jendela Claude terbuka (cron dan pemantau ikut sesi).
