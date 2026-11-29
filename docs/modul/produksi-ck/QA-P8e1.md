# QA P8e1 — Revisi Acuan putaran D

| Kriteria | Bukti uji |
| --- | --- |
| Jenis eksplisit dan aturan Kemasan jual | Spec `p8a-acuan` mengecek jenis keempat produk contoh, penolakan Simpan Draf dan Aktifkan saat Produk belum punya kemasan, simpan Sub Produk tanpa kartu Kemasan jual, dan aktivasi Produk setelah memilih kemasan. Wonton menampilkan Plastik isi 10 pcs dengan isi 10 pcs. |
| Hapus aman dan buang draf | Packing Botol 150 ml ditolak dengan “Dipakai di 1 resep” walau dipakai dua versi. Packing baru dan produk aktif yang belum terpakai bisa dihapus lewat konfirmasi. Produk contoh dan produk yang dipakai sebagai bahan ditolak. Nonaktifkan mempertahankan riwayat. Buang draf pertama menyisakan produk di daftar. |
| Atur satuan kemasan | Opsi terakhir membuka popup. Ubah nama satuan memperbarui acuan yang memakai. Tambah dan hapus satuan kosong lewat konfirmasi. Satuan yang terpakai menampilkan alasan dan tombol hapus nonaktif. |
| Istilah cetak dan tampilan HP | Spec memeriksa teks berat pada bahan menyusut dan pratinjau cetak tanpa modal. Pemeriksaan lebar halaman dan axe dilakukan pada layar Acuan di 360 px dan 1280 px. Tangkapan terang tersimpan di `qa-screenshot/p8e1/`. |
| Regresi kategori Bahan Baku | Tes tambahan `p7k-atur-kategori` gagal di jalur 1. Nama baru tampil di popup. Baris Bahan Baku masih menampilkan nama lama. Dua kali uji `origin/main` di jalur yang sama berhenti lebih awal saat daftar memuat setelah Simpan Bahan. Gejala nama lama belum bisa dibandingkan langsung dengan main. |

Typecheck, lint, unit, dan build lolos. Keempat skenario `p8a-acuan` lolos di masing-masing Chromium 360, Chromium 1280, dan WebKit 360 pada jalur 1.

Belum diuji di iPhone fisik, printer fisik, atau dengan data operasional. Jalur 1 memerlukan migrasi kategori dari main untuk tes tambahan tersebut. Perubahan prototipe tersimpan di memori tab. Pengujian akses lokal mencakup Owner dan Inventory.

## PRD 193 · Baris bahan packing di kartu resep

- Kemasan jual adalah satu-satunya daftar dalam cakupan Acuan Produksi dan Acuan Packing yang masih menggabungkan beberapa item dalam satu sel. Tabel bahan masak, Kemasan jual di layar Acuan Produksi, riwayat versi, dan komposisi Acuan Packing sudah memakai baris terpisah. Gabungan nama bahan dalam pesan validasi harga berada di luar tabel dan cetak.
- Playwright memeriksa Botol 150 ml sebagai baris kelompok berisi “Isi 150 g”, lalu tiga subbaris bahan dengan nama, jumlah, dan satuan di sel terpisah. Pemeriksaan juga mencakup media cetak browser dan lebar halaman 360 px. Tangkapan bagian Kemasan jual tersedia di [360 px](qa-screenshot/p8e1/360-cetak.png) dan [1280 px](qa-screenshot/p8e1/1280-cetak.png).
- Typecheck, lint, unit, dan build lulus. Spec Acuan lulus 4/4 pada Chromium 360 dan skenario cetak lulus 1/1 pada Chromium 1280. Printer fisik belum diuji.
