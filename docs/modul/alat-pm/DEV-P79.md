# DEV-P79 · Monitoring Dashboard

P79 mengubah dashboard web lokal alat PM. Bilah judul, kartu agent Idle, bagian Perlu Anda, dan antrean mengikuti mockup `panel-6-agent`. Tab Tugas tetap memakai tabel dan penyaring yang ada. Pemeriksaan apakah syarat sudah tergabung memakai logika Git dari P74. Dashboard hanya membaca data dan menampilkan siapa yang diprioritaskan. Peluncuran tugas tetap lewat PM.

- Antrean menampilkan kartu To Do yang belum dipegang agent atau disetujui uji. Kartu siap jalan tampil dahulu, disusul kartu menunggu syarat dan kartu Draf. Dalam tiap kelompok, tugas mendesak didahulukan, lalu tanggal antre terlama. Kartu tanpa tanggal valid berada di akhir kelompok dengan prioritas yang sama. `lock_sejak` mengisi tanggal Locked, dengan `antre_sejak` sebagai cadangan.
- Kartu yang masih bertanda draf menunggu Lock Owner sekalipun juga memiliki dependensi. Kartu masuk `blocked` manual tetap Terhambat. Papan asli tetap memakai kolom `tunggu_aba`, `tahan_public`, dan `menunggu_tugas`.
- Judul dan status dapat dipindai pada tabel gulir. Kode membuka brief bila tautannya lolos pemeriksaan dokumen yang sudah ada. Baris Perlu Anda setinggi 46 px pada layar lebar dan bertumpuk dengan tinggi otomatis pada ≤820 px, sesuai keputusan PM.

## Keputusan Owner · tabel antrean HP

Owner memilih opsi B. Pada lebar sampai 920 px, kolom **Kode** tetap terlihat di kiri saat tabel digeser. Kolom lain termasuk No ikut bergeser. Di layar lebar susunan tabel mengikuti mockup. Mode cadangan sudah dihapus.

## Pemasangan oleh PM setelah gabung

1. Salin `web-runner-ci.py` ke folder alat PM. Salin `panel.html`, `panel.js`, `contoh.json`, dan `geist.woff2` ke subfolder `runner-ci/` di sana.
2. Pada entri C#6 di `agents.json`, tambahkan `"prioritas": "Alat PM"` dan simpan isi kolom lain. Papan tugas alat PM perlu memakai modul `Alat PM` agar rekomendasi C#6 muncul. Entri agent lama tetap bisa dibaca.
3. Jalankan `bash ../alat-pm/web-runner-ci.sh berhenti` lalu `bash ../alat-pm/web-runner-ci.sh mulai` dari akar repo utama. Muat ulang dashboard dan cek judul, font, enam kartu, prioritas C#6, dan tiga kelompok antrean. Data contoh dipakai lewat mode `--contoh` untuk pengecekan tanpa data aktif.
