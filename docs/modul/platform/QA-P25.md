# QA P25 — Ringkasan PM

| Kriteria | Hasil |
| --- | --- |
| Ringkas CI | Lulus. Kasus success satu baris, aktif dua baris, gagal paling banyak 30 baris. Tes memeriksa job/step, judul tes, batas galat 200 karakter, dan tes yang pulih saat diulang. |
| Cek PM | Lulus. Fixture tiga agent menguji laporan baru, run aktif dan selesai, jam WIB, batas 10 baris, serta BERUBAH → TETAP dan deteksi commit baru. |
| Ringkas diff | Lulus. Repo sementara memeriksa semua kelompok, penyaringan artefak pada daftar baca, serta `--isi apps` dan `--isi lainnya`. |
| Regresi | 13 tes Python lulus, termasuk tes P21h. Sintaks Bash, typecheck, lint, tes unit, dan build lulus. |
| Ukuran keluaran | Contoh nyata historis mencatat pengurangan 99,2% untuk log gagal dan 95,1% untuk diff. |

Tes otomatis tidak menghubungi GitHub. Data kerja `agents.json`, `papan.json`, dan `tugas-ok.json` tidak ditulis oleh tes maupun ketiga skrip. Playwright tidak relevan untuk perubahan alat PM. CI cabang dijalankan PM.

Ketiga perintah juga dijalankan dari `alat-pm/` di laptop. Ringkas CI menghasilkan 4 baris pada run historis. Cek PM menghasilkan 8 baris dan menulis jam. Ringkas diff dan pemilihan kelompok berhasil dibuka.
