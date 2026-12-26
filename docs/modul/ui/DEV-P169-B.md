# DEV-P169-B

## Hasil

- Pemilih berkas import resep, Broadcast, QRIS Supplier, Data Karyawan, Maintenance, dan Pengajuan memakai tombol tampilan sendiri, status berkas, serta hapus bila alurnya memiliki berkas yang dapat dihapus.
- Textarea bersama memakai tinggi minimum 92 px dan padding 9 px 11 px. Keterangan yang disentuh tugas diberi placeholder contoh tanpa data pribadi.
- Galat Telepon Data Pembeli mempertahankan bunyi pesan, tampil sebagai alert di bawah isian, dan tetap terhubung lewat `aria-describedby` serta `aria-invalid`.
- Design Hub memuat aturan dan contoh untuk unggah, Keterangan, dan pesan galat.

## Pola yang ditiru

- Pemilih berkas mengikuti `apps/web/app/central-kitchen/_bersama/pilih-berkas.tsx` dan pola tombol lampiran pada formulir Pengajuan.
- Daftar foto Maintenance dan tombol hapus berkas Pengajuan dipertahankan sebagai pola daftar berkas yang bisa dihapus.

## Commit

- `6f135660` `fix(ui): samakan pemilih berkas dan status lampiran`
- `dbd4526e` `fix(ui): seragamkan tinggi dan contoh keterangan`
- `c412e9f0` `fix(ui): hubungkan galat ke isian`
- `6300397f` `docs(ui): tambah pola unggah keterangan dan galat di hub`

## Sisa untuk PM

Pemakai `type="file"` yang belum dibuka dan diseragamkan dalam tugas ini adalah Acuan Produksi/Packing, Bahan Baku, Omzet, Foto Nota, Foto QC, Foto Stok Terbuang, CheckPoint, Absen, Maintenance detail lama, Bayar Supplier, transfer karyawan, serta foto Produk. Kartu kamera/pratinjau CheckPoint dan Absen sengaja tidak diubah bentuknya sesuai brief.
