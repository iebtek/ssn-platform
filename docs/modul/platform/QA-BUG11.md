# QA BUG-11 — Kartu ringkasan stabil saat memuat

Reproduksi sebelum perubahan: pada Opname 360 px, kartu dan posisi tabel di bawahnya bergeser 60 px ketika permintaan jadwal menghasilkan data kosong. Tes menahan respons RPC, mencatat posisi, membuka respons, lalu memeriksa posisi aktual tanpa jeda tetap.

## Bukti visual terang

| Kartu | HP 360 | Laptop 1280 |
| --- | --- | --- |
| Faktur Pembelian, bertab | [Memuat](referensi-bug11/faktur-pembelian-360-memuat.png) · [Berisi](referensi-bug11/faktur-pembelian-360-berisi.png) | [Memuat](referensi-bug11/faktur-pembelian-1280-memuat.png) · [Berisi](referensi-bug11/faktur-pembelian-1280-berisi.png) |
| Stok Opname, tanpa tab | [Memuat](referensi-bug11/stok-opname-360-memuat.png) · [Berisi](referensi-bug11/stok-opname-360-berisi.png) | [Memuat](referensi-bug11/stok-opname-1280-memuat.png) · [Berisi](referensi-bug11/stok-opname-1280-berisi.png) |

## Hasil uji

- 52 tes lulus di Chromium 360 dan 1280. Tes penjaga mengukur kiri, atas, dan tinggi kartu tertutup, serta posisi awal daftar, dengan toleransi 1 px. Cakupan mencakup dua tab Faktur, PO lama dengan tautan Lihat, Stok Opname, Log Produksi kosong dan dengan 12 log di luar rencana, Data Karyawan, Pembayaran Supplier, serta Laporan Pembayaran. Pada Pembayaran Supplier, posisi daftar diukur lewat bilah filter yang sama untuk tampilan kartu HP dan tabel laptop.
- P13f, P22 Onboarding, P22b, dan P22c lulus untuk regresi rincian dan aksi. Typecheck, lint, unit, dan build lulus.
- Keempat tangkapan **berisi data** di atas identik piksel dengan fixture yang sama pada build sebelum perubahan. Peninjau kedua meminta cakupan tambahan pada tab Perlu cek harga, kartu Dibayar, serta legenda Log Produksi. Ketiganya sudah diuji.
- CI, WebKit, dan perangkat fisik belum diverifikasi untuk perubahan ini. Supabase lokal memakai jalur 3.

## Revisi peninjau kedua

- **Opname semua selesai.** Build awal masih merender baris aksi kosong, terbukti dari tes regresi. Versi revisi menghapus slot setelah data kosong atau semua opname selesai. Rincian Bawang Uji tetap bisa dibuka dan ringkasan menampilkan 100%. Saat hasil akhir tanpa aksi, kartu HP kembali ke tinggi alami seperti main meski kerangka sempat menyediakan tempat aksi. Tes menjaga tinggi dan posisi dalam batas 1 px untuk hasil dengan susunan kontrol yang sama, serta mengukur bahwa gerak daftar pada hasil tanpa aksi mengikuti tinggi kartu.
- **Data Karyawan.** Selama respons tertahan, indikator angka Onboarding dan Perlu pengganti berbentuk bayang. Tes mengukur panel kedua tab saat memuat dan setelah hasil kosong maupun berisi, lalu memeriksa jumlah sebenarnya.

| Bukti | 360 px | 1280 px |
| --- | --- | --- |
| Opname semua selesai | [HP](referensi-bug11/stok-opname-360-selesai.png) | [Laptop](referensi-bug11/stok-opname-1280-selesai.png) |
| Tab Data Karyawan | [Memuat](referensi-bug11/data-karyawan-360-tab-memuat.png) · [Berisi](referensi-bug11/data-karyawan-360-tab-berisi.png) | [Memuat](referensi-bug11/data-karyawan-1280-tab-memuat.png) · [Berisi](referensi-bug11/data-karyawan-1280-tab-berisi.png) |
| PO lama saat ini | [HP](referensi-bug11/faktur-pembelian-360-po-lama.png) | [Laptop](referensi-bug11/faktur-pembelian-1280-po-lama.png) |
| PO lama, simulasi baris bawah P22c | [HP](referensi-bug11/faktur-pembelian-360-po-lama-bawah-p22c.png) | [Laptop](referensi-bug11/faktur-pembelian-1280-po-lama-bawah-p22c.png) |

Eksperimen memindahkan catatan ke baris bawah seperti P22c menambah tinggi kartu dan menggeser awal tabel **49,125 px di 360** dan **30,5625 px di 1280**. Posisi di samping angka tidak menggeser tabel untuk fixture yang sama. Kode posisi catatan mengikuti versi sebelum revisi sambil menunggu pilihan Owner.

Pada Pengganti 360 px, legenda outlet aktual menambah 22 px setelah data tiba. Tes mengukur kontribusi legenda secara terpisah dan memastikan sisa perubahan tinggi serta posisi tetap dalam 1 px. Pada Opname, tes pembanding menyembunyikan sementara slot aksi kerangka untuk mengukur tinggi alami, lalu memeriksa bahwa hasil tanpa aksi cocok dalam 1 px. Empat tangkapan awal Faktur/Opname berisi data masih identik piksel dengan pembanding main.

Hasil revisi di jalur 3: 53 skenario lulus pada putaran penuh Chromium 360/1280. Satu skenario Pengganti 360 yang semula gagal karena tinggi legenda lulus pada uji ulang bersama tiga skenario Data Karyawan lainnya. Typecheck, lint, unit, dan build lulus. CI, WebKit lokal, dan perangkat fisik belum diverifikasi untuk revisi ini.
