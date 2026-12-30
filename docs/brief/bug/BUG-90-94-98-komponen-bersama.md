# BUG-90, BUG-94, BUG-98 · Komponen bersama dan Faktur CK

**Tujuan:** memperbaiki tiga ketidaksesuaian kecil pada filter, notifikasi, dan Faktur Central Kitchen tanpa mengubah hasil data, hak akses, atau logika penerimaan.

## Lingkup
- **BUG-90:** label jumlah pilihan Periksa Foto mengikuti acuan untuk nol/satu/banyak pilihan, pilih/bersihkan/buka ulang; pengecualian nama status stok dan nama Outlet di Lapor Kerusakan tetap.
- **BUG-94:** penanda notifikasi belum dibaca mudah dibedakan di HP/laptop, berubah setelah dibaca, bertahan setelah muat ulang, dan tidak mengubah cakupan penerima.
- **BUG-98:** Faktur CK hanya memiliki satu label Tanpa Nota dan status sejajar judul sesuai acuan, termasuk HP; keadaan tanpa nota/status lain/peran tetap benar.

## Batas dan bacaan
Baca acuan visual yang sudah disetujui, Design Hub, pemakai komponen filter/lonceng, serta layar Faktur CK dari `origin/main`. Inventarisasi pemakai bersama sebelum mengubah komponen. Jangan mengubah logika hasil filter, penerima notifikasi, hak akses, data, aturan faktur, atau menu sejenis tanpa bukti terpisah.

## Bukti wajib
Gunakan data sintetis. Uji HP 360 px dan laptop 1280 px, terang/gelap bila berlaku, kosong/terisi, nol/satu/banyak pilihan, baca lalu muat ulang, tanpa nota/status lain, dan peran yang berhak. Jalankan regresi seluruh pemakai komponen yang disentuh, tulis DEV/QA, simpan bukti visual aman, commit dan push cabang tugas.
