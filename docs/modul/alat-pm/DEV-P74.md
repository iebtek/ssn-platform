# DEV P74 · Status tugas Panel Monitoring

- Status **To Do** menggabungkan kartu bernomor antre dan kartu siap biasa. Kartu bernomor tetap terlihat saat daftar To Do diringkas. Status **Mendesak** menang atas To Do dan mempertahankan nomor antre bila ada. Antrean agent tetap diurutkan menurut prioritas dan waktu masuk.
- **Menunggu aba-aba** memakai aturan ⏸, `tunggu_aba`, dan `tahan_public` yang sudah ada. Kolom Menunggu siapa tetap mengikuti alasan lama.
- **Backlog** memuat bug tampungan dari papan dan butir `ide`, `bug`, atau `tugas` dari tabel `docs/backlog.md`. Parser panel memakai lima kolom yang sudah ada, termasuk pipa yang ditulis `\|`. Baris Markdown menampilkan modul dan catatan bila diisi. Kode tampil sebagai `–`, tanpa tautan dokumen. Sumber yang hilang atau rusak disebut di peringatan lokal dan data lain tetap tampil.
- Tampilan meneruskan tabel, lencana status, filter, dan kartu Antrean agent dari tab Tugas Panel Monitoring P72/P73. Kode tetap beku di HP. Ringkasan antrean terminal memakai label To Do dan Menunggu aba-aba. Status **Antre** di slot dan job GitHub Actions tetap dipakai.

## Sisa untuk PM

Jalankan CI cabang. Setelah hijau dan digabung, pasang `web-runner-ci.py`, `pantau-codex.py`, serta `runner-ci/panel.js` dan `runner-ci/contoh.json` dari `docs/brief/referensi-papan-tugas/` ke salinan alat PM. Mulai ulang panel web dan terminal, lalu cek satu butir backlog tanpa kode dan satu tugas bernomor dengan data live.
