# QA P7t · Telat Input

| Butir | Bukti pengujian |
| --- | --- |
| Popup Faktur dan Terbuang | Draft dan opname nyata di Supabase jalur 1. Faktur di hari stok Awal tidak diberi pesan. Faktur di tanggal yang sama dengan opname dan draf Terbuang bertanggal lebih awal diberi pesan. Tes memeriksa daftar ID yang dikirim untuk pratinjau. |
| Pergerakan Stok | Tes memeriksa label penyesuaian, tanggal dokumen, tanggal input dari buku stok, tautan Faktur, dan caption satu baris tanpa limpahan halaman. |
| Detail Opname dan Void | Setelah Faktur final, tes membaca −10 g, −20 g, −30 g dan 1 dokumen. Setelah Void Faktur, tes memeriksa tanggal input pada baris Void dan 0 dokumen di Detail Opname. |
| SQL | 339 cek lulus dari 10 berkas, termasuk delapan cek baru untuk tanggal sama, stok Awal, pilihan tanggal lintas barang, draf, Void, duplikasi ID, dan pembatasan akses. |
| Pemeriksaan kode | Typecheck, lint, unit dan build lokal lulus. |

Playwright lulus sekali di Chromium 360, lalu lulus di ketiga proyek (Chromium 360, Chromium 1280, WebKit 360) tanpa percobaan ulang. Kedua tanggal muat pada caption meski kolom setelah Gerakan dapat digeser di HP. Empat bukti HP terang ada di `qa-screenshot/p7t/`. Perangkat fisik, Staging, dan CI cabang belum diuji.

### Opname final dengan selisih nol

Tiga cek tambahan membuktikan opname fisik 90 g saat saldo 90 g tetap menulis baris Selisih Hitung bernilai nol. Pratinjau menampilkan tanggal opname dan satu barang terdampak untuk dokumen pada hari yang sama. Dokumen sehari sesudahnya tidak memicu peringatan. Total 342 cek SQL lulus. Fungsi pratinjau tetap memakai sumber kartu stok. Chromium 360 lulus ulang untuk label, tanggal pemicu, dan perubahan jumlah dokumen setelah Void.
