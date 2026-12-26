# DEV-P169-B

## Hasil

- Koreksi unggah menjaga perilaku yang ada pada Bahan Baku, Acuan Produksi, Broadcast, Omzet, Bayar Supplier, Foto Nota, Foto QC, Foto Stok Terbuang, foto Produk, Maintenance, Data Karyawan, CheckPoint, dan Absen. Tombol hapus pada proses Periksa dibuat `disabled` pada pemakai impor dan unggah yang disentuh.
- Data Karyawan memberi tombol pilih foto nama aksesibel per isian, menghubungkan `aria-invalid` dan `aria-describedby` ke pesan, serta mengeluarkan input file tersembunyi dari pencarian fokus. CheckPoint mendapat cincin fokus. Label Stok Terbuang mengikuti teks tombol. Tombol hapus Konfirmasi Impor berada di luar `summary`.
- Galat telepon Supplier dan Data Pembeli tampil satu kali di bawah isian. Sumber bahan Outlet dan angka Acuan Produksi menghubungkan galat ke isian. `Textarea` bersama tidak lagi memasang contoh generik. Pemakai yang disentuh memakai contoh kontekstual untuk alamat, pesan WhatsApp, alasan, catatan, deskripsi, QC, waste, dan pengumuman.

## Pola yang ditiru

- Fokus dan hubungan galat mengikuti `IsianHrd` dan pola galat Data Pembeli.
- Tombol pilih/hapus mengikuti pemilih berkas yang sudah ada di Acuan Produksi dan Pengajuan. Cincin fokus mengikuti kontrol fokus komponen bersama.
- Dialog yang diberi `rows` tetap mengikuti jumlah baris pemanggil. Yang diperiksa antara lain alasan Void, penolakan, WhatsApp, alasan koreksi, serta alamat dan catatan pengambilan.

## Berkas yang disentuh

- Komponen dan layar unggah atau galat di `apps/web/app/central-kitchen/**`, `apps/web/app/head-office/**`, dan `apps/web/app/outlet/**` sesuai diff koreksi ini, termasuk `textarea.tsx`, Supplier, Data Pembeli, Bahan Baku, Acuan Produksi, Broadcast, CheckPoint, Stok Terbuang, Data Karyawan, dan Konfirmasi Impor.
- Tes `tests/p15a-hrd.spec.ts`, `tests/p3-data-induk.spec.ts`, `tests/p11c-acuan.spec.ts`, serta `tests/p169-b-guards.spec.ts`.

## Sisa untuk PM

- Foto Nota, Foto QC, Foto Produk, Omzet, Bayar Supplier, Absen, dan sebagian alur Maintenance belum memiliki pengukuran browser baru khusus koreksi ini. Perilaku unggahnya tidak diubah. Screenshot koreksi unggah dan galat baru juga belum dibuat.
