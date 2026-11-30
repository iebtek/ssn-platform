# QA P11l — Alur satu hari CK

Supabase lokal jalur 1, Chromium 360 dan 1280, tema terang. Setiap pengulangan membuat barang, pemasok, pembeli, dan transaksi dengan kode tersendiri.

| Alur | Cek |
| --- | --- |
| PO → Faktur | PO Menunggu tidak menambah stok. Faktur Diterima bernilai Rp1.040 dan mengubah PO menjadi Diterima. Persediaan bertambah 100 g tepung dan 20 wadah. Detail Stok tepung memuat pergerakan Faktur. |
| Rencana → Log → packing | Log terhubung ke baris Rencana dan berstatus Selesai. Empat kemasan 10 g dan tiga kemasan 20 g dipacking. |
| Inventori Stok dan Gagal QC | Saldo kedua varian 3 dan 3. Detail Stok Terbuang menunjukkan satu kemasan 10 g dengan alasan Gagal QC dan tautan ke Log. |
| Nota Final | Dua kemasan 10 g terjual seharga Rp250 dan menyisakan satu. Pergerakan Terjual −2 membuka kembali Nota yang benar. |
| Beranda | Produksi uji muncul dengan status Selesai. Selisih penjualan harian +Rp250. Selisih nilai stok +Rp1.040 setelah Faktur, −Rp82 setelah Gagal QC, dan −Rp164 setelah penjualan. |
| Harga Produk | Modal kedua kemasan tampil Rp82 dan Rp162, sesuai harga tepung dan wadah pada Faktur. |

Playwright lulus 6/6 dalam 1 menit. Chromium 360 dan 1280 masing-masing lulus 3/3 dengan `--repeat-each=3 --workers=3`.

Typecheck, lint, unit, dan build lulus. Lint melaporkan peringatan lama di `tests/p8g3-kelompok-wa.spec.ts`.

Tes ini mencakup alur dengan akun Owner. Staging, WebKit, perangkat fisik, dan peran lain di luar cakupan pengujian P11l.
