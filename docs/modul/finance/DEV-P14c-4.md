# DEV P14c-4 — Revisi pembayaran

- Termin Supplier memakai token `bg-foreground` dan `text-background` saat terpilih, mengikuti tombol Metode bayar. Gaya dipasang pada pilihan Termin.
- Dialog Bayar dari Pembayaran Supplier dan detail Faktur memakai kepala dan bilah yang tetap terlihat serta badan gulir abu dengan lima kartu `bg-card` bergaris.
- Laporan Pembayaran dan Faktur Lunas memakai dialog bukti yang sama. Dialog membuka URL sementara dari Storage saat dibutuhkan, menampilkan nomor pembayaran, supplier, dan total, serta kembali ke layar asal saat ditutup.
- Pesan Finance memakai daftar pesan aturan yang dikenal dari RPC dan pesan singkat per operasi untuk galat teknis. Log mencatat operasi dan kode saja agar nilai isian, rekening, dan token tidak muncul.
- Penampil bawaan browser gagal menampilkan kedua halaman di lebar 360 px. Aplikasi memakai PDF.js versi 6.5.438 dengan modul dan worker legacy. Skrip `siapkan-pdf.mjs` menyalin byte asli beserta font, CMap, profil warna, WASM, dan lisensi ke jalur aplikasi yang mengandung versi. Next menyalin aset itu ke hasil ekspor statis. Dialog mengimpor modul secara dinamis hanya setelah URL PDF tersedia. Foto memakai elemen gambar.
