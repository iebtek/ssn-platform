# QA P8b · Rencana dan Log Produksi

## Yang perlu Owner nilai

| Layar | Tangkapan terang | Yang perlu dinilai |
| --- | --- | --- |
| Rencana Produksi | [360](qa-screenshot/p8b/rencana-daftar-360.png) · [1280](qa-screenshot/p8b/rencana-daftar-1280.png) | Pilih tanggal dan temukan aksi per baris. |
| Form Rencana | [360](qa-screenshot/p8b/rencana-form-360.png) · [1280](qa-screenshot/p8b/rencana-form-1280.png) | Pilih beberapa produk. Cek keterbacaan Batch, PIC, Prioritas, dan kebutuhan bahan. |
| Log hari ini | [360](qa-screenshot/p8b/log-hari-ini-360.png) · [1280](qa-screenshot/p8b/log-hari-ini-1280.png) | Bedakan Catat Hasil, Lanjutkan, dan Ubah Log dari kartu. |
| Form Log | [360](qa-screenshot/p8b/log-form-360.png) · [1280](qa-screenshot/p8b/log-form-1280.png) | Cek Hasil Real dan QC. Selisih Standar dan Waste ada di rincian [360](qa-screenshot/p8b/log-form-rincian-360.png) · [1280](qa-screenshot/p8b/log-form-rincian-1280.png). |
| Lanjutan Packing | [360](qa-screenshot/p8b/log-packing-360.png) · [1280](qa-screenshot/p8b/log-packing-1280.png) | Cek riwayat packing dan Jumlah Tidak Lolos di rincian [360](qa-screenshot/p8b/log-packing-rincian-360.png) · [1280](qa-screenshot/p8b/log-packing-rincian-1280.png). |
| Produk di Luar Rencana | [360](qa-screenshot/p8b/log-urgent-360.png) · [1280](qa-screenshot/p8b/log-urgent-1280.png) | Cek pemilih produk, PIC awal Inventory, dan prioritas awal Urgent. |

## Kriteria dan bukti

| Kriteria | Hasil |
| --- | --- |
| Rencana per tanggal | Tes membuka kalender, memilih beberapa produk Produksi, memeriksa penolakan tanggal lampau dan batch 0, menolak PIC kosong saat simpan aktif, membuka ulang draf dengan PIC kosong, dan memeriksa batas 40 karakter serta penghitung. Rencana aktif menampilkan PIC teks bebas sebelum satu baris dibatalkan lewat konfirmasi. |
| Rencana dan Log terhubung | Tes masuk lewat grup Produksi di sidebar. Draf mempertahankan ID. Final menampilkan pratinjau bahan dan mengunci hanya baris Rencana yang terkait. Kartu Ubah Log tetap membuka ID yang sama. |
| Lanjutan dan di luar rencana | Tes melanjutkan draf packing dari olah Jumat, menolak QC sebagian yang melebihi jumlah packing, menyimpan, dan memeriksa bahwa kartu Selesai keluar dari Lanjutan. Produk Urgent dapat disimpan sebagai draf dan muncul dari hari yang sama. |
| Waste dan stok | Tiga tes unit memeriksa 0, 2, 3, dan 5+ batch serta beda tanda Selisih Standar dan Waste. Tes browser memeriksa bahwa Wonton mengurangi Adonan Wonton dan kekurangan stok tetap menghasilkan log final. |
| Akses, tata letak dan axe | Chromium 360 dan 1280 menjalankan alur dalam tema terang dan gelap. Inventory dapat mengisi Rencana dan Log tanpa HPP/margin, HRD ditolak. Ukuran halaman dan axe diperiksa lewat tes P8b. |

Typecheck, lint, tes unit repo, dan build statis lulus. Tiga tes unit P8b dan enam tes Playwright lulus. Tes browser juga memastikan alur prototipe tidak mengirim permintaan transaksi/data CK. Bukti otomatis ada di [tes alur P8b](../../../tests/p8b-produksi.spec.ts) dan [tes unit P8b](../../../tests/p8b-aturan.test.mjs). Prototipe belum diuji di HP fisik, WebKit, login Google langsung, atau Staging. Pengurangan bahan dan Gagal QC diuji sebagai pratinjau lokal. Validasi transaksi database dan sinkronisasi dengan layar cabang P8a/P8c menunggu integrasi.
