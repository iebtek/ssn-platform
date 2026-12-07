# QA P14c-5 — Label metode bayar Wallet

| Kriteria | Bukti |
| --- | --- |
| QRIS, Transfer, Tunai dikirim sebagai Pengeluaran | Tes HTTP Wallet tiruan memeriksa nominal IDR negatif, satu `labelIds` sesuai metode, dan payload lengkap tanpa `transfer` atau penerima. |
| Label hilang atau ambigu | Ketiga metode menghasilkan Gagal sebelum POST. pgTAP memeriksa pesan sesuai metode. |
| Coba lagi dan pencocokan | Tes tiruan mengganti ID label setelah gagal dan memeriksa urutan GET records → GET labels → POST records. Uji regresi membuktikan record yang tersimpan sebelum respons putus masih dikenali meskipun label telah dihapus. |
| Dialog Bayar | Playwright memeriksa posisi Label setelah Kategori dan perubahan nilainya ketika metode QRIS, Transfer, atau Tunai dipilih. |
| Database dan antrean | 1.693 pgTAP dan `uji-bersamaan.mjs` lulus di jalur 3. Reset menerapkan migrasi sampai selesai. Seed CK opsional sesudah reset masih berhenti karena fixture PO lama memakai Inventory. Tes Finance memakai fixture sendiri. |

Pengujian hanya menggunakan Wallet tiruan. CI cabang, Staging, dan transaksi Wallet asli belum diverifikasi.

Typecheck, lint, unit, dan build lulus. Playwright mencatat 21 lulus, 0 gagal, dan 12 pengulangan tes HTTP yang dilewati karena cukup dijalankan sekali. Dialog diperiksa di Chromium 360, Chromium 1280, dan WebKit 360.

Tangkapan kotak Akan dicatat dengan label Tunai tersedia di [360 px](qa-screenshot/p14c-5/label-dialog-360.png) dan [1280 px](qa-screenshot/p14c-5/label-dialog-1280.png).

## Tindak lanjut CI 47779046619

Ketiga kegagalan Chromium 1280 terjadi sebelum pemeriksaan bisnis berjalan. Matriks aksi Faktur belum menemukan aksi, form dari PO belum menampilkan Harga Beli, dan skenario stok minus belum menemukan bilah Void. Harapan tes tetap sesuai alur yang disetujui.

Sesudah menggabungkan `origin/main` di `bf62477`, build sebelum perbaikan lulus 9/9 pada tiga pengulangan di jalur 3 dengan satu worker. Saat permintaan daftar Faktur tanpa filter ID sengaja diberi respons 503, build yang sama gagal pada ketiga tes. Ini membuktikan detail dan form dari PO sebelumnya ikut gagal bila daftar Faktur tidak tersedia. Log CI tidak memberi bukti bahwa permintaan itu yang tersendat pada run asli.

Detail PO dan Faktur kini membaca satu dokumen, termasuk saat menyegarkan detail. Form dari PO memuat data pembelian dan PO secara paralel tanpa meminta daftar Faktur. Cache daftar tetap diisi dari kueri daftar lengkap. Pemeriksaan BUG-6 tetap menguji Cek harga setelah pembacaan ulang belum melihat Faktur yang baru dibuat.

Build perbaikan lulus 9/9 di Chromium 1280 (`--repeat-each=3 --workers=1`), dengan respons 503 tetap aktif pada ketiga tes. Pemeriksaan peran, urutan aksi, harga tanpa nota, dan galat stok minus tetap utuh. Batas waktu tes tetap sama.

Tujuh spec terkait lulus dengan satu worker di jalur 3: 20 tes pada 360 px dan 18 tes pada 1280 px. Dua tes HTTP Wallet tiruan dijalankan sekali pada proyek 360 px. Cakupannya meliputi alur pembelian, BUG-6, aksi daftar PO/Faktur, pembayaran, cek harga, galat stok, dan label Wallet. Typecheck, lint, unit, dan build lulus.

Run CI tersebut memakai dua worker dengan load awal 9,02. Empat kasus lain lulus saat retry, yaitu `alur-pembelian`, `alur-stok`, `p14z2-cek-harga`, dan `p4-pembelian`. Penyebab spesifik keempat kasus itu belum terbukti.
