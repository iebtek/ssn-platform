# QA BUG-6 — Tombol Cek harga

Uji Supabase jalur 1, data fiktif, dan Edge Function mode Contoh. Owner memulai dari menu aksi di daftar Purchase Order, mengisi penerimaan, mengunggah foto, dan menekan Simpan Final.

| Skenario | Sebelum perbaikan | Bukti |
| --- | --- | --- |
| Daftar normal | Lulus Chromium 360 | Status berubah di detail, Cek harga membuka Faktur yang benar. |
| Daftar tertinggal | Gagal Chromium 360 | RPC sudah mengembalikan `perlu_cek` dan mode Contoh. Detail masih **Dibaca AI…** dan tombol tidak ditemukan. |
| Detail dibuka ulang dan disegarkan | Lulus Chromium 360, termasuk saat skenario daftar tertinggal gagal | Tautan langsung ke Faktur yang tersimpan menampilkan status **Perlu cek harga** dan tombol **Cek harga**. |

Tes menyimpan respons daftar sebelum Final dan memainkannya saat pembaruan daftar. Permintaan status per Faktur, unggah foto, penyimpanan, dan pembacaan nota tetap memakai server lokal.

Sesudah perbaikan, dua skenario BUG-6 lulus di Chromium 360, Chromium 1280, dan WebKit 360. Regresi BUG-6 dan P14b mencatat 21 lulus. Tiga eksekusi tes P14b tanpa penyedia dilewati karena putaran ini memakai mode Contoh. Typecheck, lint, tes unit, dan build statis Webpack lulus. Turbopack gagal membuka port internal di lingkungan lokal.

[Tangkapan detail 360](qa-screenshot/bug-6/cek-harga-360.png) dan [1280](qa-screenshot/bug-6/cek-harga-1280.png) memperlihatkan status dan tombol yang sudah diperbarui saat masih di detail dari PO. Staging dan AI sungguhan belum diuji.
