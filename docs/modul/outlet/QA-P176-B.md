# QA P176-B · Status sementara

Migrasi sejauh ini berhasil dijalankan dalam transaksi yang dibatalkan di Supabase lokal jalur 1. Sepuluh pemeriksaan singkat dengan data sintetis lulus, meliputi pemilih barang, Draf, ulang simpan dengan kunci sama, pencarian daftar, total detail, Final dengan nomor tetap, izin WhatsApp Finance, penolakan aksi tulis Finance, penolakan detail untuk Crew, dan Void. Pemeriksaan ini belum menggantikan pgTAP dan Playwright yang diminta brief.

| Skenario | Status |
|---|---|
| Outlet dan peran | Pemeriksaan RPC awal lulus untuk Finance dan Crew. Menu, tautan langsung, cakupan semua peran, dan cetak perlu diuji. |
| Validasi dan nomor | Simpan ulang dan nomor yang tetap saat Final lulus. Konkurensi, revisi usang, dan kasus validasi lain perlu diuji. |
| Draf dan penahan hapus | Void sah lulus. Penahan hapus, dialog, dan seluruh penolakan status belum diuji. |
| Pengambilan dan regresi CK | Belum diuji. |
| Stok, uang dan sambungan D | Snapshot dan kontrak D belum diuji. |
| Tampilan, cetak dan WhatsApp | Gerbang WhatsApp Finance lulus. Dialog WhatsApp, larangan cetak Draf, cetak Void, perbandingan 360/1280, tema, dan bukti visual belum diuji. |
