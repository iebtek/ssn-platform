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

Eksperimen memindahkan catatan ke baris bawah seperti P22c menambah tinggi kartu dan menggeser awal tabel **49,125 px di 360** dan **30,5625 px di 1280**. Posisi di samping angka tidak menggeser tabel untuk fixture yang sama. Owner kemudian memilih posisi di samping angka pada 9 Des.

Pada Pengganti 360 px, legenda outlet aktual menambah 22 px setelah data tiba. Tes mengukur kontribusi legenda secara terpisah dan memastikan sisa perubahan tinggi serta posisi tetap dalam 1 px. Pada Opname, tes pembanding menyembunyikan sementara slot aksi kerangka untuk mengukur tinggi alami, lalu memeriksa bahwa hasil tanpa aksi cocok dalam 1 px. Empat tangkapan awal Faktur/Opname berisi data masih identik piksel dengan pembanding main.

Hasil revisi di jalur 3: 53 skenario lulus pada putaran penuh Chromium 360/1280. Satu skenario Pengganti 360 yang semula gagal karena tinggi legenda lulus pada uji ulang bersama tiga skenario Data Karyawan lainnya. Typecheck, lint, unit, dan build lulus. CI, WebKit lokal, dan perangkat fisik belum diverifikasi untuk revisi ini.

## CI 48129918901 percobaan 1

Empat kasus gagal secara konsisten. P13e di 1280 masih mengharapkan catatan PO lama di baris bawah. Di 360, dua skenario Log Produksi bergeser 18,56 px, sedangkan bilah dua tab HRD berbeda posisi vertikal 16,56 px. Log CI lainnya tidak menunjukkan kegagalan tambahan.

Putaran pembanding lokal mengulang kegagalan P13e. Eksperimen jarak huruf 0,2 px mengulang lonjakan Log yang sama persis, dari tinggi 150 ke 168,56 px. Regresi Chromium 360 mempertahankan toleransi 1 px dengan variasi jarak huruf tersebut. Pada Data Karyawan, tes juga membandingkan posisi bilah antar-tab. Tes P13e memeriksa posisi di samping angka di kedua ukuran dan tema, sesuai keputusan Owner.

| Log Produksi dengan 12 log di luar rencana | Memuat | Berisi |
| --- | --- | --- |
| HP 360 px, variasi jarak huruf 0,2 px | [Tangkapan](referensi-bug11/log-produksi-360-memuat.png) | [Tangkapan](referensi-bug11/log-produksi-360-berisi.png) |
| Laptop 1280 px | [Tangkapan](referensi-bug11/log-produksi-1280-memuat.png) | [Tangkapan](referensi-bug11/log-produksi-1280-berisi.png) |

Peninjau kedua tidak menemukan penghalang dan meminta variasi jarak huruf pada bukti HP dicatat.

Build akhir di jalur 3 lulus typecheck, lint, unit, dan build. Chromium 360/1280 menjalankan tujuh spes terkait, dengan 75 lulus dan 3 lewati bawaan spes P13c (dua tangkapan opsional dan satu pemeriksaan khusus laptop pada profil HP). Semua kasus yang gagal pada CI di atas lulus. WebKit, Staging, dan CI setelah push belum diverifikasi.

## CI 48138587934 percobaan 1

Ringkasan CI mencatat delapan gagal setelah retry dan empat lulus saat diulang, semuanya di WebKit 360. Delapan kegagalan akhir terjadi saat menunggu dialog PDF P12h, bilah form data induk P12h, form Batal P14z2, bilah Faktur P4, hasil pemilih barang P6k, tombol Ubah PO P8g3, form fallback P9z, dan isian satuan P3. Gagalnya aturan posisi kartu, catatan PO, atau tab Onboarding dari run sebelumnya tidak tercatat pada run ini.

Delapan kasus tersebut berhenti pada batas asersi 5 detik saat menunggu kontrol atau isi tampil. Ini juga mengenai form Bahan Baku dan Satuan yang tidak memakai kartu ringkasan. CI memakai tiga worker dengan load 1 menit 6,12 saat mulai. Log mencatat peringatan durasi dan penghentian dini pada pekerja Edge, tetapi tidak menyediakan trace yang mengaitkannya dengan kasus browser. Kondisi runner patut diperiksa. Penyebab tepat keterlambatan masih belum terbukti.

Uji terarah pada build `9230d18` di Supabase jalur 3, WebKit 360, satu worker dan tanpa retry, menghasilkan **26 lulus**. Cakupannya semua delapan kegagalan akhir, empat kasus yang lulus saat retry di CI, dan 14 tes kartu BUG-11. Karena kegagalan tidak berulang dan jalur yang gagal juga mencakup layar tanpa kartu, pembaruan kali ini hanya mencatat diagnosis dan bukti uji. Timeout serta semua asersi tetap sama. CI penuh dijalankan PM.

Cek akhir lulus typecheck, lint, unit, build, dan **18 tes Chromium 360** pada spes BUG-11, P13e, dan P22 Onboarding.
