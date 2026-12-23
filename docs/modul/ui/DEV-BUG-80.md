# DEV-BUG-80

## Hasil

- DialogHapus memakai wadahKeputusan, kepalaKeputusan, isiKeputusan, dan kakiKeputusan.
- Keadaan bisa dihapus menampilkan judul jenis, dl identitas, akibat, Batal, dan aksi merah.
- Keadaan ditolak menampilkan judul penolakan, dl identitas, kotak Masih dipakai, tautan pemakaian, dan Tutup.
- Fokus Batal/Tutup, Escape, penguncian saat sibuk, dan pencegahan klik ganda tetap memakai AlertDialog bersama.
- Bahan Baku dan Supplier mendapat Hapus pada BilahAksi detail untuk Owner dan Manager. RPC memakai ck_hapus_bahan dan ck_hapus_supplier yang sama dengan daftar.
- Design Hub memuat bagian Popup Hapus dan tautan mockup BUG-80.

## Pola yang ditiru

- Struktur popup mengikuti bagian dialog-keputusan dan tutup-popup di Design Hub.
- Bilah detail mengikuti pola BilahAksi pada Acuan Packing. Hapus ditempatkan sebelum Batal dan Simpan.
- Penolakan pemakaian memakai sumber parser dan komponen isi pemakaian bersama dari _bersama/induk.tsx.

## Pemeriksaan

- Tipe aplikasi web lulus dengan tsc --noEmit -p apps/web/tsconfig.json.
- ESLint untuk berkas yang berubah lulus.
- pnpm tidak tersedia di lingkungan ini, sehingga skrip pnpm typecheck, tes penuh, build, dan Playwright belum bisa dijalankan.
