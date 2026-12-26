# DEV-P169-B

## Hasil

- Pemilih berkas import resep, Bahan Baku, Broadcast, QRIS Supplier, Data Karyawan, Maintenance, Omzet, Bayar Supplier, Foto Nota, Foto QC, Foto Stok Terbuang, dan Pengajuan memakai tombol tampilan sendiri, status berkas, serta hapus bila alurnya memiliki berkas yang dapat dihapus.
- Foto Produk dan CheckPoint tetap memakai kartu tombol/pratinjau tersembunyi sesuai brief. Fokus dan ukuran huruf kartu foto disamakan pada Foto Nota, Foto QC, Foto Stok Terbuang, dan Maintenance.
- Textarea bersama memakai tinggi minimum 92 px dan padding 9 px 11 px. Keterangan yang disentuh tugas diberi placeholder contoh tanpa data pribadi.
- Galat Telepon Data Pembeli mempertahankan bunyi pesan, tampil sebagai alert di bawah isian, dan tetap terhubung lewat `aria-describedby` serta `aria-invalid`. Galat per isian Data Karyawan memakai pola `IsianHrd` yang sama.
- Design Hub memuat aturan dan contoh untuk unggah, Keterangan, dan pesan galat.

## Pola yang ditiru

- Pemilih berkas mengikuti `apps/web/app/central-kitchen/_bersama/pilih-berkas.tsx` dan pola tombol lampiran pada formulir Pengajuan.
- Daftar foto Maintenance dan tombol hapus berkas Pengajuan dipertahankan sebagai pola daftar berkas yang bisa dihapus.

## Commit

- `6f135660` `fix(ui): samakan pemilih berkas dan status lampiran`
- `dbd4526e` `fix(ui): seragamkan tinggi dan contoh keterangan`
- `c412e9f0` `fix(ui): hubungkan galat ke isian`
- `6300397f` `docs(ui): tambah pola unggah keterangan dan galat di hub`
- `0587e12f` `fix(ui): lengkapi daftar dan hapus unggahan`
- `d5852ce3` `fix(ui): lengkapi contoh keterangan`
- Tes `p163-popup-pengajuan.spec.ts` mengubah satu asersi placeholder sesuai nilai brief.

## Batas yang dipertahankan

Acuan Packing tidak memiliki pemakai file pada kode yang diperiksa. CheckPoint dan Absen tidak diubah bentuk kartu kamera/pratinjaunya karena brief meminta bentuk tetap. Transfer Karyawan dan Foto Produk sudah memakai tombol tersembunyi serta hapus sebelum tugas ini, sehingga tidak perlu diubah.
