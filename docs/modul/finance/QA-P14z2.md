# QA P14z2 — Cek harga revisi 6 Des

| Kriteria | Bukti lokal |
| --- | --- |
| Istilah, ikon, Alasan, dan pilihan Nota supplier | Playwright memeriksa ikon tindakan, isian tiga baris, radio bawaan, dan panel tanpa nota. |
| Progres AI dan pengulangan | Tes browser membaca Faktur melalui mode Contoh, lalu melihat tabel muncul tanpa muat ulang manual. Tes dengan waktu tiruan memeriksa Baca ulang. SQL memeriksa estimasi dan penolakan upaya lama. |
| Perbedaan nota terhadap PO | Domain menguji adanya barang, satuan beda dan gabungan berbobot. Browser memeriksa penanda, jumlah Diterima, Total nota, serta kebutuhan Alasan. |
| Pencocokan AI bagian 9 | Tes domain mencocokkan Telur Ayam dengan CK-Telur Ayam lewat ID dan mempertahankan kg meski Faktur memakai pcs. Dari 11 tes Edge dengan fetch tiruan, salah satunya memastikan payload mengirim baris Faktur dan respons ber-ID asing dibersihkan. SQL menolak hasil dengan ID palsu. Browser memeriksa pesan baca berhasil saat ada barang yang belum cocok. |
| Barang di luar PO | SQL menguji izin, PO supplier lain yang masih terbuka, harga tersimpan sebelum konfirmasi, dan stok serta modal sesudah konfirmasi. Browser menguji tambah melalui RPC nyata, harga tersimpan saat masih menunggu, dan perpindahan ke Siap dibayar setelah Inventory mengonfirmasi. Hasil baca untuk skenario ini dibuat dari fixture lokal. |
| Batal dan /gaya | Dialog dan ikon diuji di peraga dan Cek harga. Regresi bilah layar Acuan dan HRD dijalankan terpisah. |
| Tangkapan banding | 16 tangkapan di `qa-screenshot/p14z2/`. Layar 1–9 di 1280 px dan empat layar yang diminta di 360 px, termasuk contoh baca lambat. Layar mockup yang hanya mempunyai versi HP atau desktop tetap dipakai sebagai pembanding di kedua lebar. Bingkai aplikasi, nomor dokumen, dan isi fixture berbeda dari acuan. |

Staging, penyedia AI sungguhan, login Google asli, dan iPhone fisik belum diuji.

Seluruh 1.520 asersi SQL lulus. Regresi Finance lulus 30 skenario Chromium dan 15 skenario WebKit. Tiga skenario tanpa penyedia dilewati di mode Contoh. Seluruh 48 pemeriksaan penjaga bilah lulus di Chromium 360/1280. Regresi P12h dan P14t lulus 27 skenario, serta tiga cek peta ikon lulus setelah pola kunci ikon menerima nama bertanda hubung. Sembilan skenario Acuan yang terdampak lulus.

Keputusan akhir PM diuji ulang di ketiga proyek browser. Bilah mempertahankan Rp436.000 dan menampilkan catatan “Jahe dihitung setelah dikonfirmasi Inventory”. Tangkapan banding layar 3 diperbarui. Typecheck, lint, unit, build Webpack, dan seluruh 1.520 asersi SQL lulus ulang.
