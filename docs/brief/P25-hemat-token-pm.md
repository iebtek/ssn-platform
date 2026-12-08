# P25: Hemat token PM — ringkas CI, cek-pm, diff bertahap, laporan agent ringkas

> PM 9 Des 2026, ACC Owner (1 A, 2 A, 3 A). Alat PM, bukan aplikasi (tanpa `apps/`, tanpa Staging). Cabang `codex/p25` dari `origin/main`. Berkas alat di `~/Documents/claude-project/alat-pm/`; salin hasil ke `docs/brief/referensi-papan-tugas/` seperti P21h. Pengganti uji Graphify (dibatalkan Owner).

**Tujuan:** biaya PM sebagian besar habis untuk membaca ulang keluaran panjang (log CI, diff, status agent). Alat ini memadatkan keluaran itu tanpa memakai token, sehingga PM hanya membaca yang perlu untuk memutuskan.

## Lingkup
Pakai ulang fungsi yang sudah ada di `pantau_agent.py` (`ringkasan_gagal`, `status_agent`, `ringkas`, `info_ci`); jangan menulis ulang logika yang sama.

1. **`ringkas-ci.sh <run_id>`**: keluaran maks 30 baris: status run, commit, durasi; per job yang gagal: nama tes/step, baris galat pertama (dipotong 200 karakter), apakah lulus setelah diulang (flaky). Run hijau = satu baris. Run berjalan = satu baris + job yang sedang jalan.
2. **`cek-pm.sh`**: satu perintah untuk pemeriksa 30 menit PM. Keluaran maks 10 baris: per agent C#1–C#3 (judul, cabang, jalan/selesai/bertanya, commit terbaru di origin cabang, laporan baru ada/tidak), CI yang sedang berjalan, CI terakhir per cabang aktif. Sekaligus menulis jam ke `/tmp/ssn-pantau/pm-cek.txt`. Baris terakhir `BERUBAH` atau `TETAP` dibanding cek sebelumnya (simpan keadaan di `/tmp/ssn-pantau/`).
3. **`ringkas-diff.sh <cabang>`**: terhadap `origin/main`: jumlah berkas dan baris per kelompok (`apps/`, `supabase/`, `packages/`, `tests/`, `docs/`, lainnya); daftar berkas kode yang perlu dibaca PM. Abaikan dari daftar baca: lockfile, gambar/PNG, tipe database buatan otomatis, rekaman/snapshot tes. Opsi `--isi <kelompok>` mencetak diff kelompok itu saja.
4. **Laporan agent ringkas**: tambahkan aturan di `AGENTS.md`: laporan akhir (`/tmp/ssn-pantau/laporan-C<n>.txt`) maks 15 baris dengan format tetap: Hasil (selesai/bertanya/gagal), Commit, Berubah (layar/berkas), Tes (lulus/gagal + jumlah), Sisa untuk PM, Pertanyaan (bila ada, nomor + opsi + rekomendasi). Rincian tetap di DEV/QA.
5. Tes ramping (pola `tes_pantau_agent.py`) memakai data tiruan, tanpa memanggil GitHub sungguhan di tes. Jangan ubah isi `agents.json`, `papan.json`, `tugas-ok.json` saat menguji (pakai salinan).
6. Tulis `docs/modul/platform/DEV-P25.md` dan `QA-P25.md` dengan contoh keluaran tiap skrip dan perbandingan ukuran (karakter) sebelum/sesudah untuk satu run CI gagal lama (mis. `48041575558`) dan satu diff cabang lama.

## Kriteria selesai
Tiga skrip jalan di laptop Owner, batas baris terpenuhi, tes lulus, aturan laporan di `AGENTS.md`, DEV/QA ditulis, commit dan push cabang. PM menjalankan CI dan menggabung (tanpa `apps/`).
