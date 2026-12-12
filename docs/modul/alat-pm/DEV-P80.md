# DEV-P80 · Monitoring Dashboard

- Kartu keterangan memakai pola lipat dan chevron dari **Perlu Anda**. Kartu berada setelah panel semua tab, mengikuti mockup P80. Elemen `details` menyimpan keadaan buka atau tutup selama halaman tetap dimuat, termasuk saat data baru masuk.
- Pil antrean memakai komponen yang dipakai tabel Antrean agent. Kotak Agent prioritas menjelaskan label C#6 sesuai mockup. Penentuan prioritas tetap memakai konfigurasi agent.
- Judul Tugas memakai pola teks terpotong dari tabel Antrean agent. Ketuk judul yang terpotong untuk membaca lengkap. Di tabel Tugas, kode ber-brief dan tautan Catatan pengerjaan serta Hasil uji memakai warna `--strong`.

## Pemasangan oleh PM setelah gabung

1. Dari akar repo utama, salin dua berkas panel ke instalasi alat PM.

   ```sh
   cp docs/brief/referensi-papan-tugas/runner-ci/panel.html \
      docs/brief/referensi-papan-tugas/runner-ci/panel.js \
      ../alat-pm/runner-ci/
   ```

2. Muat ulang Monitoring Dashboard. Di tab Tugas, cek judul, kode, dan dua tautan dokumen pada baris yang punya dokumen.
3. Geser ke dasar halaman, buka kartu keterangan, lalu ganti tab dan tunggu data diperbarui. Kartu tetap terbuka sampai ditutup atau halaman dimuat ulang.
