# DEV P12g — Gabungan P12d dan P12f

- Dasar cabang `b2bb105` sudah memuat P12e. P12d `8a7d758` digabung lebih dulu, lalu P12f `12568f2` dengan konfirmasi Nota A4.
- Bentrok P12d ada di `purchase-order/cetak.tsx`, `data.ts`, dan `tests/p4-pembelian.spec.ts`. Template bersama P12b tetap dipakai. PO dan Faktur membaca peran pencatat dari P12d, dengan “—” untuk dokumen lama. Pesan simpan langsung tampil, sementara data pencatat dimuat lewat penyegaran daftar.
- Tes P4 mempertahankan cek warna, kolom, jarak, dan ukuran A4 dari P12b serta memeriksa peran pembuat di kedua cetakan. Tombol detail dan `TindakanCetak` mengikuti cabang sumber.
- Skrip unit `apps/web/package.json` tergabung otomatis. Tes format angka dan Surat Jalan sama-sama terdaftar. Migrasi P12d `20261202000900` tetap setelah migrasi P12a dan P12c.
