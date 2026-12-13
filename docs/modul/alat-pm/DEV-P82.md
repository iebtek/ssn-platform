# DEV P82 · Antrean pesan agent

`siapkan-tugas.sh --lanjut` menyimpan pesan bila sesi masih aktif. Pesan ditambahkan menurut urutan penguncian di `antrean-pesan.json` pada folder alat PM. Catatan menyimpan waktu masuk, agent, cabang, sesi, giliran penugasan, isi pesan, dan pilihan `--effort` bila diberikan. Antrean memakai kunci `.agents.lock` yang sudah dipakai untuk ambil dan lepas agent.

Pemantau agent dan pemantau CI merah memakai kunci per sesi yang dipegang proses Codex sampai keluar. Setelah sesi kosong, pemantau memeriksa ulang penugasan dan cabang Git, lalu meneruskan pesan satu per satu. Sebelum setiap pengiriman, isi laporan lama disalin utuh ke `laporan-antrean/` pada folder alat PM. Pemantau mencetak jalur salinannya.

Pesan dihapus setelah Codex keluar dengan kode 0. Jika Codex gagal, pesan dan alasannya tersimpan. Jika pemantau mati sebelum mencatat hasil pengiriman, pesan tetap ditandai sebagai pengiriman yang belum tercatat. Pemantau berikutnya memberi tahu PM dan menahan urutan pesan itu agar tidak terkirim dua kali. `cek-pm.sh` bisa membaca antrean langsung dari berkas, termasuk setelah chat ditutup.

## Pemasangan oleh Orchestrator

1. Setelah gabung, dari akar repo utama, salin dua berkas berikut ke folder alat PM yang terpasang.

   ```sh
   cp docs/brief/referensi-papan-tugas/pantau_agent.py \
      docs/brief/referensi-papan-tugas/ringkas_pm.py ../alat-pm/
   ```

2. Pemantau yang sudah hidup masih memakai kode yang dimuat saat dimulai. Pakai pemantau chat dari versi baru ketika memulai giliran uji. Berkas antrean dan arsip dibuat saat dipakai.
3. Saat agent uji masih bekerja, jalankan `siapkan-tugas.sh --lanjut` dengan satu pesan fiktif lewat alur PM biasa. Pastikan keluar keterangan **diantrekan, belum terkirim** dan pesannya terlihat di `cek-pm.sh`. Setelah sesi selesai, cek pesan sampai sekali ke sesi dan cabang yang sama, salinan laporan awal utuh, dan pesan hilang dari antrean. Laporkan hasilnya ke Owner.
