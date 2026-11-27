# QA P5 · Stok CK

Data transaksi fiktif diuji di Supabase lokal jalur 3. Bukti otomatis ada di `tests/p5-stok.spec.ts`. Berkas PNG di `qa-screenshot/p5/` memakai nama browser, lebar, tema, dan layar.

| Kriteria fase 1 · Stok | Hasil dan bukti |
| --- | --- |
| Daftar per periode, rincian dua tingkat, Min sesudah Satuan, dan pembatalan Terbuang | Lolos. Oktober menunjukkan Awal 27.003, Masuk 20, Keluar 0, Selisih Opname −30 dan Akhir 26.993. Tes membuka panel Kolom. Void mengubah Keluar 120 menjadi 0 dan Masuk tetap 0. |
| Telat Input dan dua opname dalam periode | Lolos. Detail opname menampilkan −10 g saat hitung, −20 g Telat Input dan −30 g total. Dua opname selanjutnya memberi +5 dan −3 dengan total periode +2. |
| Saldo sesuai jumlah perubahan untuk 10 barang | Lolos di lokal. Tes membandingkan setiap saldo dengan jumlah kartu, termasuk hitungan nol dan satu baris belum dihitung. Rekonsiliasi setelah seluruh modul fase 1 digabung menunggu uji integrasi PM. |
| Detail Stok, harga semua satuan, Stok Setelah, dokumen rujukan | Lolos. Harga dan riwayat tampil bagi Manager. Tes memeriksa alamat Faktur dan Opname. Peran HRD menerima respons kosong dari daftar stok, baris faktur, dan riwayat harga. Membuka detail Faktur lintas cabang menunggu P4 sesuai Tambahan 1. |
| Opname awal, rincian satuan dan draf | Lolos. 1 sak, 2 kg, dan 3 g disimpan sebagai draf, dibuka ulang, difinalkan menjadi Awal 27.003 g. Baris semua kosong tidak menulis gerakan. Hitungan nol menulis gerakan. |
| Penolakan stok minus | Lolos. Final 30.000 g ditolak dan draf diterima. Uji terpisah menolak pengeluaran mundur yang membuat tanggal berikutnya minus dan menolak Void Opname yang membuat minus. Kasus Void Faktur diuji aturan domain dengan fixture “Void faktur akan minus pada tanggal berikut”. Layar Faktur merupakan bagian P4. |
| Terbuang mengurangi saldo dan bisa di-Void | Lolos. Saldo 26.995 → 26.875 → 26.995. Alasan Void wajib dan masuk riwayat. |
| Peringatan stok menipis dan email | Lolos untuk filter Menipis pada bahan yang dipantau. Email ditunda, keputusan 153. |
| Data Supplier dalam dokumen, log, atau Sheet | Pemeriksaan kode P5 lulus. Layar stok tidak meminta data Supplier. Sheet dan rute pengiriman Apps Script tidak berlaku di platform baru. Log layanan di luar P5 belum diperiksa. |

## Pemeriksaan teknis

Instalasi dengan lockfile tetap, pemeriksaan tipe, lint, tes unit, dan build lulus. Tes unit bawaan mencatat dua kasus dilewati. Playwright memakai Chromium 360 dan 1280 serta WebKit 360, tema terang dan gelap. Pemeriksaan axe dan lebar halaman dijalankan pada alur stok. Pengujian memakai sesi QA lokal. iPhone fisik, login Google sungguhan, dan data Staging belum diuji.

Hasil akhir jalur 3 adalah 12 dari 12 pengujian Playwright lulus dan 48 tangkapan layar tersimpan. Axe sempat menemukan kontras tulisan Void dan tabel gulir yang belum menerima fokus. Keduanya sudah diperbaiki dan diuji ulang pada versi akhir.
