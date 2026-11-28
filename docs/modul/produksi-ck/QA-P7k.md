# P7k · Hasil uji Atur Kategori

| Kriteria | Bukti |
| --- | --- |
| Typecheck, lint, tes unit, dan build | Lulus di worktree C#3. |
| Aturan kategori dan akses CK | Seluruh tes SQL jalur 3 lulus, 376 pemeriksaan di 12 berkas. Tes P7k memeriksa nama duplikat, batas nama, hitungan pemakai termasuk nonaktif/terhapus, ubah nama, hapus, serta jalur lama `kategori_baru`. |
| Alur Inventory | Chromium 360 dan 1280 membuktikan tambah, ganti nama, hapus kategori kosong, dan ikon hapus nonaktif dengan keterangan untuk kategori terpakai. Nama baru langsung terlihat di pilihan form dan setelah kembali ke daftar bahan. |
| Tinjauan Owner | Chromium 360 dan 1280 memeriksa **Atur kategori…** sebagai opsi terakhir setelah garis pemisah, dengan ikon pensil dan teks berbobot 500. Saat konfirmasi hapus terbuka, fokus masuk ke Batal dan Escape kembali ke daftar kategori. |
| Lebar halaman dan aksesibilitas | Di kedua ukuran, lebar dokumen sama dengan viewport dan axe lulus saat dialog tampil, termasuk ketika keterangan pemakai muncul. |
| Regresi Data Induk | Kelima tes P3 lulus di Chromium 360, termasuk alur pembuatan kategori dari form. |

Tangkapan terang pilihan kategori di [HP 360](qa-screenshot/p7k/pilihan-kategori-360.png) dan [laptop 1280](qa-screenshot/p7k/pilihan-kategori-1280.png), serta popup di [HP 360](qa-screenshot/p7k/atur-kategori-360.png) dan [laptop 1280](qa-screenshot/p7k/atur-kategori-1280.png).

Pengoperasian pada HP asli dan data Staging belum diuji. Migrasi P7k baru tersedia di Staging setelah penggabungan ke main. Kategori Produk asli di luar lingkup. CI cabang menyusul setelah penilaian Owner.
