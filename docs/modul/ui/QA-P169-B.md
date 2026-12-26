# QA-P169-B

## Bukti yang dijalankan

- Typecheck lulus 4 paket. Lint lulus dengan 3 peringatan lama di `docs/`. Tes paket lulus 3 task, termasuk 440 tes domain dengan 2 skip. Build Next.js lulus.
- Chromium 360 lulus 16/16 untuk P11c, P15a, P3, dan guard P169-B. Pengulangan fokus P15a dan guard lulus 2/2.
- Chromium 1280 menjalankan alur P15a, tetapi gagal 1 kasus lama saat berpindah ke tahap Foto sebelum asersi koreksi fokus. Kegagalan ini belum terbukti terkait perubahan P169-B.
- Guard memeriksa selector fokus tanpa input tersembunyi, nama tombol foto, hubungan atribut galat, dan `disabled` pada hapus berkas Bahan Baku, Acuan Produksi, serta Broadcast. Tes ini belum mengukur tinggi tombol, jumlah baris daftar, atau tinggi textarea lewat browser.
- Tangkapan yang tersedia di `qa-screenshot/p169-b/` berasal dari QA sebelumnya. Tangkapan baru khusus unggah dan galat pada koreksi ini belum dibuat.

## Pemeriksaan galat per isian

- Sudah diperiksa dan dihubungkan ke isian: Data Karyawan, Data Pembeli, Supplier, sumber bahan Outlet, dan angka Acuan Produksi.
- Galat umum simpan atau muat pada layar lain tetap memakai banner atau lokasi alur sebelumnya. Layar lain yang belum memiliki galat per isian khusus belum diperiksa satu per satu.

## Pemeriksaan textarea

- Pemakai yang diubah memakai contoh kontekstual untuk alamat, pesan WhatsApp, alasan, catatan, deskripsi, QC, waste, dan pengumuman. Dialog dengan `rows` yang ada tetap mempertahankan jumlah barisnya.
- Tinggi minimum bersama tetap 92 px dengan padding 9 px 11 px. Pengukuran browser baru untuk semua layar yang berubah belum terbukti.

## Belum terbukti

- WebKit, perangkat iPhone asli, serta screenshot baru 360 dan 1280 untuk unggah dan galat belum dijalankan. Hasil CI sesudah push menunggu pemantau.
