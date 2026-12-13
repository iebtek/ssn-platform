# DEV P82 · Antrean pesan agent

`siapkan-tugas.sh --lanjut` menyimpan pesan bila sesi masih aktif. Pesan ditambahkan menurut urutan penguncian di `antrean-pesan.json` pada folder alat PM. Catatan menyimpan waktu masuk, agent, cabang, sesi, giliran penugasan, isi pesan, dan pilihan `--effort` bila diberikan. Antrean memakai kunci `.agents.lock` yang sudah dipakai untuk ambil dan lepas agent.

Pemantau agent dan pemantau CI merah memakai kunci per sesi yang dipegang proses Codex sampai keluar. Saat sesi kosong, pemantau memeriksa ulang penugasan dan cabang Git, meneruskan pesan satu per satu, dan memegang kunci antrean sampai hasilnya tercatat. Bila pemantau lama sudah berhenti, `--lanjut` berikutnya meneruskan antrean dari pesan terlama dan memantau hasilnya. Sebelum mengakhiri pemantauan, alat mengecek kembali antrean di bawah kunci yang sama dengan penulis pesan.

Sebelum setiap pengiriman, isi laporan lama disalin utuh ke `laporan-antrean/` pada folder alat PM. Pemantau mencetak jalur salinannya. Pengiriman ulang membuat salinan baru.

Pesan dihapus setelah Codex keluar dengan kode 0. Jika Codex gagal, pesan dan alasannya tersimpan. Jika pemantau mati sebelum mencatat hasil, pesan tetap tertahan sampai PM memilih tindakan. `ANTREAN TERTAHAN` dan `cek-pm.sh` mencetak perintah dengan jalur absolut dan ID pesan.

- `siapkan-tugas.sh --antrean lihat <ID>` menampilkan isi lengkap dan status pesan.
- `siapkan-tugas.sh --antrean kirim-ulang <ID>` meneruskan pesan terdepan ketika sesi asal sedang kosong dan penugasan serta cabangnya masih sama. Untuk hasil yang belum tercatat, cek sesi asal dulu. Tambahkan `--konfirmasi` bila pesan memang perlu dikirim ulang.
- `siapkan-tugas.sh --antrean buang <ID>` mengeluarkan pesan dari antrean, termasuk pesan dari penugasan yang sudah dilepas. Bila masih ada pesan untuk sesi asal yang sedang kosong, perintah meneruskan antreannya. Jika pemantau masih mencatat hasil kirim, tunggu sebelum melakukan kirim ulang atau buang.

## Pemasangan oleh Orchestrator

1. Setelah gabung, dari akar repo utama, salin tiga berkas berikut ke folder alat PM yang terpasang.

   ```sh
   cp docs/brief/referensi-papan-tugas/pantau_agent.py \
      docs/brief/referensi-papan-tugas/ringkas_pm.py \
      docs/brief/referensi-papan-tugas/siapkan-tugas.sh ../alat-pm/
   ```

2. Pemantau yang sudah hidup masih memakai kode yang dimuat saat dimulai. Pakai pemantau chat dari versi baru ketika memulai giliran uji. Berkas antrean dan arsip dibuat saat dipakai.
3. Saat agent uji masih bekerja, jalankan `siapkan-tugas.sh --lanjut` dengan satu pesan fiktif lewat alur PM biasa. Pastikan keluar keterangan **diantrekan, belum terkirim** dan pesannya terlihat di `cek-pm.sh`. Setelah sesi selesai, cek pesan sampai sekali ke sesi dan cabang yang sama, salinan laporan awal utuh, dan pesan hilang dari antrean. Laporkan hasilnya ke Owner.
