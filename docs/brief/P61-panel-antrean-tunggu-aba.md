# P61: panel menandai antrean yang menunggu aba-aba Owner

> PM#1 11 Des 2026, ACC Owner ("1 A", sesudah usulan PM). Alat PM (tanpa `apps/`, tanpa Staging). Cabang `codex/p61` dari `origin/main`. Berkas alat ada di `~/Documents/claude-project/alat-pm/`; salin hasil ke `docs/brief/referensi-papan-tugas/` seperti P26, P31, P33.

**Tujuan:** paket HRD M4–M6 sudah tampil di kotak AGENT QUEUE, tetapi belum boleh jalan sebelum Owner memberi aba-aba. Panel sekarang menulis "Nomor 1 jalan begitu ada agent kosong", jadi Owner bisa salah mengira paket itu akan langsung dikerjakan.

## Fakta yang sudah diperiksa PM
- `papan.json` `todo`: P46–P60 punya `antre_sejak` (urut gelombang) dan `"tunggu_aba": true`; judulnya diawali `⏸ G<n> · `.
- `pantau-codex.py`: `antrean_agent()` (±baris 1166) memilih butir ber-`antre_sejak` dan mengurutkan `urgent` duluan; kotak AGENT QUEUE dibangun ±baris 1397–1411 (4 baris teratas, "+N more", kalimat kaki "Nomor 1 jalan begitu ada agent kosong.", judul kanan "N waiting").
- Aturan PM (CLAUDE.md, skill mode-malam): butir `tunggu_aba` tidak diluncurkan sampai Owner memberi aba-aba.

## Lingkup
1. Urutan: butir siap jalan (tanpa `tunggu_aba`) di atas, butir `tunggu_aba` di bawahnya; di dalam tiap kelompok tetap urgent dulu lalu `antre_sejak`.
2. Butir `tunggu_aba` diberi tanda redup "tunggu aba-aba Owner" di sisi kanan (menggantikan umur antre) dan tidak pernah memakai tanda urgent `!`.
3. Kalimat kaki "Nomor 1 jalan begitu ada agent kosong." hanya tampil bila ada butir siap jalan. Bila semua butir `tunggu_aba`, kaki berbunyi "Menunggu aba-aba Owner."
4. Judul kotak: "N waiting" menghitung butir siap jalan saja; bila ada butir `tunggu_aba`, tambahkan " · M paused" (mis. " 0 waiting · 15 paused ").
5. Samakan pemakai lain antrean bila ada (`cek-pm.sh`, `ringkas_pm.py`, `pantau_agent.py`, `papan-tugas.py`): butir `tunggu_aba` tidak dianggap tugas berikutnya untuk agent kosong.
6. Tes ramping dengan data tiruan (tanpa GitHub atau Codex sungguhan): (a) campuran siap + tunggu_aba → urutan dan kaki benar; (b) semua tunggu_aba → kaki "Menunggu aba-aba Owner.", 0 waiting · n paused; (c) tanpa tunggu_aba → perilaku lama sama persis; (d) butir tunggu_aba + urgent → tanpa `!`, tetap di bawah.
7. Jangan ubah `agents.json`, `papan.json`, `tugas-ok.json`, atau berkas milik agent lain. Jangan ubah tata letak kotak lain.
8. `docs/modul/platform/DEV-P61.md` dan `QA-P61.md` (tangkapan teks panel sebelum/sesudah).

## Kriteria selesai
Tes lulus, skrip aktif di `alat-pm/`, hasil disalin ke `docs/brief/referensi-papan-tugas/`, commit dan push cabang. PM menjalankan CI dan menggabung (cabang tanpa `apps/`).
