---
name: mode-malam
description: Mode malam PM SSN Platform. Owner mengetik `/mode-malam on` sebelum tidur supaya PM terus memantau, menggabungkan, dan meluncurkan tugas yang sudah di-ACC tanpa menunggu Owner; `/mode-malam off` (atau pesan apa pun dari Owner) mematikannya dan PM memberi laporan pagi.
---

# Mode malam (Owner 10 Des 2026, grill)

Tujuan: agent tidak menganggur dan progres jalan terus selama Owner tidur, tanpa melanggar gerbang izin.

Status mode disimpan di `/Users/iebtek/Documents/claude-project/alat-pm/mode-malam.json` (`aktif`, `sejak`, `chat`) dan catatan semalam di `/Users/iebtek/Documents/claude-project/alat-pm/catatan-malam.md`, supaya tetap terbaca setelah compact. **Setiap kali bangun (cron, notifikasi agent/CI), baca dulu `mode-malam.json`.**

## `/mode-malam on`

1. Tulis `mode-malam.json` → `{"aktif": true, "sejak": "<tanggal jam>", "chat": "<orchestrator-hrd|orchestrator-broadcast>"}`. Kosongkan `catatan-malam.md` lalu isi judul tanggal.
2. Penjaga layar dan Mac: bila belum ada, jalankan `caffeinate -dims` dengan `run_in_background` (tanpa `&`/`nohup`).
3. Pemantau: pastikan `tunggu-agent.sh` untuk agent yang jalan dan pemeriksa CronCreate 30 menit ada (CronList). Prompt cron menyebut "mode malam aktif: ikuti skill mode-malam".
4. Balas Owner singkat: tugas apa saja yang boleh dijalankan/digabung malam ini (tugas ACC di `todo` papan beserta antriannya) dan tabel C#1/C#2/C#3. Tanpa pertanyaan.

## Selama mode malam menyala

**Boleh tanpa Owner** (catat tiap tindakan ke `catatan-malam.md`):
- **Gabung ke `main` (naik Staging)** cabang tugas yang sudah Owner ACC (ada di `todo`/antrian papan), termasuk yang mengubah `apps/`, setelah **CI hijau + peninjau kedua** selesai dan temuannya yang penting sudah diperbaiki agent. Gabung bergiliran, satu cabang per CI `main`. CI `main` merah sesudah gabung → lanjutkan agent pemilik cabang. (Owner 2 B, hanya saat mode malam.)
- Agent selesai → luncurkan tugas berikutnya **hanya dari antrian yang sudah di-ACC** (urut `antre_sejak`, urgent duluan). Usulan tugas baru dari Backlog tidak diluncurkan; simpan untuk pagi. (1 A) Butir antrean bertanda `"tunggu_aba": true` (judul diawali ⏸, mis. paket HRD M4–M6) **tidak diluncurkan** siang maupun malam sampai Owner memberi aba-aba gelombangnya; saat aba-aba datang, PM menghapus tanda itu (Owner 11 Des).
- **Tugas teknis** (lihat bagian di bawah) boleh diluncurkan saat agent longgar.
- Agent menganggur tanpa tugas ACC/teknis → PM menyiapkan draf brief dan usulan untuk pagi (dokumen saja). (3 A)
- Pertanyaan bisnis/tampilan dari agent → agent memilih opsi paling sesuai mockup dan PRD, catat di DEV.md "Perlu keputusan Owner"; PM salin ke `catatan-malam.md`. Pekerjaan tidak berhenti. (6 A)
- Pemeriksa 30 menit + notifikasi selesai seperti biasa (5 A). Tidak ada perubahan → satu baris "masih menunggu".

**Tetap dilarang:** rilis Prod, tugas baru tanpa ACC (selain tugas teknis), menjalankan agent bertanda chat lain, mengubah aturan bisnis/tampilan di luar PRD dan mockup yang disetujui.

## Tugas teknis (Owner 10 Des, berlaku siang dan malam)

Tugas yang **tidak mengubah apa yang dilihat atau dialami pengguna**, aturan bisnis, maupun data: penstabil CI, tes flaky, skrip/alat PM, perapian kode tanpa perubahan perilaku, tindak lanjut teknis di STATUS atau temuan peninjau kedua yang bersifat teknis. PM boleh menulis brief, mengambil agent yang longgar (tidak ada tugas ACC antre), meluncurkan, lalu menggabungkan ke `main` setelah CI hijau (+ peninjau kedua bila menyentuh `apps/` atau `supabase/`). Kabari Owner sesudahnya. Ragu apakah tugas itu teknis murni → bukan; jadikan usulan.

## Mati: `/mode-malam off` atau pesan apa pun dari Owner

Pesan Owner = teks yang Owner ketik sendiri (bukan prompt cron, bukan notifikasi agent/CI/tugas latar). Saat itu juga (2 B):
1. Tulis `mode-malam.json` → `{"aktif": false, ...}`; hentikan `caffeinate` (TaskStop) bila PM yang menyalakannya **dan** tidak ada agent yang masih bekerja (Mac tertidur = agent berhenti). Pemantau agent/CI dan cron 30 menit tetap jalan selama masih ada agent bekerja (aturan biasa).
2. Jawab pesan Owner, lalu **laporan pagi** dari `catatan-malam.md`:
   - Yang terjadi semalam: tugas selesai, digabung ke Staging (apa yang perlu dites Owner), CI, tugas teknis.
   - Keputusan Owner yang terkumpul (pilihan agent di DEV.md yang perlu dicek).
   - Usulan untuk tiap agent menganggur, bernomor dengan rekomendasi.
   - Tabel C#1/C#2/C#3, CI berjalan, langkah berikutnya, yang ditunggu dari Owner.
   - Akhiri "Balas dengan nomor dan huruf, mis. 1 A, 2 B" dan baris terakhir = jawaban rekomendasi.

Catatan: mode malam hanya hidup selama jendela Claude terbuka (cron dan pemantau ikut sesi).
