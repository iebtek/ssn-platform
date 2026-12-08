# P27: Selidiki akar masalah tes Safari HP (WebKit-360) yang sering gagal di CI

> PM 9 Des 2026, ACC Owner (1 A). Hanya tes dan pengaturan CI; tanpa `apps/`, tanpa database, tanpa Staging. Cabang `codex/p27` dari `origin/main`.

**Tujuan:** tes Safari HP yang gagal acak berkali-kali menahan gabungan (BUG-10, BUG-11, P21k) dan memakan waktu 30–40 menit per putaran CI. Harus diketahui penyebabnya: tesnya, aplikasinya, atau mesin CI yang kewalahan.

## Lingkup
1. Kumpulkan data: gunakan `bash ../alat-pm/ringkas-ci.sh <run>` untuk run `48129783144` (main), `48129918901`, `48138587934`, `48145683528` (BUG-11), `48041575558` (P21k). Tabulasi tes WebKit-360 yang gagal, berapa kali, dan pola (selalu "tidak tampil dalam 5 detik"? tes mana saja berulang?).
2. Cocokkan dengan beban mesin saat run (jumlah runner dan agent aktif, durasi job). Bedakan: (a) tes yang gagal di mana pun, (b) gagal hanya saat beban tinggi.
3. Usulkan dan, bila aman, terapkan perbaikan di tes/CI: batas waktu tunggu yang wajar untuk WebKit, jumlah worker WebKit sesuai beban, urutan/sharding, atau pengulangan terarah. Jangan melemahkan asersi.
4. Bila penyebab dominan ternyata kapasitas mesin, tulis angka pendukung (bahan keputusan mesin tambahan; backlog "Mesin tambahan untuk runner CI").
5. `docs/modul/platform/DEV-P27.md` dan `QA-P27.md`. Commit dan push cabang.

## Kriteria selesai
Penyebab dijelaskan dengan data, perbaikan (bila ada) lulus lokal 3x berturut di WebKit 360 pada tes yang paling sering gagal, laporan maks 15 baris.
