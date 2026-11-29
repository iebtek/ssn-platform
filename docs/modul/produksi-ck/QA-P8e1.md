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
