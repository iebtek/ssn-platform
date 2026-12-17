# Pembayaran Supplier · Draf untuk review

Acuan draf 17 Desember 2026 memakai salinan bersih `origin/main` dan gambar Staging **537** untuk banner Wallet serta **533** untuk form supplier. Acuan gaya sebelumnya adalah P102 `wallet-finance.html`, P103 `laporan-pembayaran.html`, dan `mockup-pembayaran-v5.html`. Seluruh isi draf memakai data sintetis.

## Perubahan dari acuan

- Urutan sidebar Finance adalah **Pembayaran Supplier**, **Pembayaran karyawan**, lalu **Pengaturan Wallet** untuk Owner. Pembayaran Supplier punya tab **Siap dibayar** dan **Laporan**. Siap dibayar menampilkan kartu **Jatuh tempo** dan daftar Faktur per supplier. Laporan menampilkan kartu **Dibayar**, total biaya admin, dan riwayat dengan Status Wallet. Keduanya memakai satu tempat untuk pencarian, filter dan Kolom di atas tab. Filter periode, Metode, dan Wallet muncul saat Laporan aktif.
- Sesuai keputusan Owner, tautan teks pada gambar 537 diganti satu tombol ikon **tanda tanya (?)** dengan label aksesibel dan tooltip “Cara menyambungkan”. Popover memuat langkah melalui Pengaturan Wallet → Sambungan dan tautan simulasi ke pengaturannya. Banner, ikon bantuan, dan Pengaturan Wallet hanya muncul bagi Owner.
- Pada gambar 533, setiap jenis yang sudah dimiliki supplier tampil nonaktif dengan keterangan **Sudah ada** dalam dialog Tambah metode. Saat ketiganya sudah ada, **Terapkan** ikut nonaktif. Contoh historis memuat dua Transfer, dua Tunai, dan satu QRIS. Empat baris ganda diberi label **Ganda, hapus salah satu**. Penghapusan dilakukan manual. Setelah satu baris dari pasangan dihapus, penanda jenis tersebut hilang dan jenisnya masih tercatat. Teks bantu berbunyi “Urutan otomatis saat bayar: QRIS, Transfer, lalu Tunai.”

## Komponen dan keputusan desain

- Acuan Hub yang ditiru dalam HTML adalah `KartuRingkasHariIni`, `TabelCK`, `Status`, `ProductFilter`, `RentangTanggal`, menu Kolom, tab garis bawah, `AksiBaris`, `Popover`, dan dialog formulir. Kartu Finance mengikuti pemanggil aktif dengan gradasi merah 7% serta tanpa panah karena kedua ringkasan dirender tanpa rincian. Tabel utama memiliki garis antarbaris. Di HP, kolom pertama tetap di kiri, Status menjadi kolom kedua dan Aksi tetap di kanan. Contoh pendek berada di bawah ambang pagination.
- Perubahan dari Hub sesuai keputusan Owner adalah satu ikon tanda tanya pada banner yang membuka popover. Tombol mengikuti peta Hub dengan outline 36 × 36 px, radius 8 px, font 13 px, ikon 14 px dan tooltip merah 12 px.
- Draf menampilkan banner Wallet bagi Owner di tab Laporan agar konteks sambungan terlihat saat memeriksa Status Wallet. Tabel Siap dibayar menambahkan Status jatuh tempo dan memindahkan akses rincian dari teks nomor Faktur ke ikon Lihat di kolom Aksi. Form Tambah metode menunjukkan tiga jenis dengan kotak geser formulir. Opsi terpilih memakai latar hitam dan teks putih di tema terang, lalu warna dibalik di tema gelap. Kondisi nonaktif berlabel “Sudah ada” dan penanda data ganda merupakan tambahan yang diminta pada form supplier.
- Tombol Form supplier, pilihan peran Owner/Finance, dan tab skenario **Satu per jenis** serta **Data ganda lama** dipakai untuk navigasi draf. Acuan hak akses saat implementasi tetap mengikuti sumber aktif. Siap dibayar tersedia bagi Owner, Manager, dan Finance. Laporan juga tersedia bagi Purchasing. Pengaturan metode supplier tersedia bagi Owner, Manager, dan Purchasing.

## Tautan lama yang perlu dialihkan saat implementasi

- `/head-office/laporan-pembayaran/` → usulan `/head-office/pembayaran-supplier/?tab=laporan`. Teruskan kueri yang sudah didukung Laporan, yaitu `nomor`, `mulai`, `sampai`, `halaman`, `supplier`, `metode`, dan `wallet`. Pertahankan parameter berulang seperti beberapa `supplier` atau `wallet`.
- Ubah tujuan **Laporan Pembayaran** dari kartu Faktur lunas di `apps/web/app/head-office/pembayaran-supplier/kartu-lunas.tsx` dan tujuan **Kembali** dari rincian Faktur di `apps/web/app/central-kitchen/purchase-order/pembelian.tsx`. Alur Laporan → Faktur memakai `/central-kitchen/faktur-pembelian/?asal=bayar&id=…&laporan=…`. Kembali membawa hasil pencarian, rentang tanggal, filter, dan halaman asal ke tab Laporan. Tautan dari Siap dibayar tetap kembali ke `/head-office/pembayaran-supplier/`.
- Perbarui entri sidebar dan pencarian menu Finance dari `apps/web/app/gaya/workspaces.ts`. Tautan sambungan Owner tetap mengarah ke `/head-office/pengaturan-wallet/#sambungan`. Perubahan ikon pada draf ini ditunjukkan di Pembayaran Supplier. Hub juga mencatat pemakai banner di Pembayaran karyawan, sehingga cakupan penerapan ke layar itu perlu dinyatakan di brief implementasi.

## Bukti render

PNG tersedia di `bukti/` dengan awalan `finance-supplier-`. Chrome headless merender 1280 × 720. Playwright memakai emulasi HP 360 × 800 untuk tema terang dan gelap. Dialog Tambah metode juga diuji pada 360 × 520.

| Bukti | Berkas contoh |
| --- | --- |
| Siap dibayar dan sidebar Finance | Laptop (arsip lokal) · HP (arsip lokal) · Laci HP (arsip lokal) |
| Laporan dan keadaan kosong | [Laptop](bukti/finance-supplier-laporan-1280-terang.png) · HP gelap (arsip lokal) · Kartu dan hasil kosong (arsip lokal) |
| Popover bantuan | Laptop (arsip lokal) · HP gelap (arsip lokal) |
| Metode normal, ganda dan dua keadaan dialog | Normal (arsip lokal) · Ganda di HP (arsip lokal) · Semua nonaktif (arsip lokal) · QRIS terpilih, terang (arsip lokal) · QRIS terpilih, gelap (arsip lokal) |
| Kartu dalam draf dan contoh Hub | Laptop (arsip lokal) · HP (arsip lokal) |

Pemeriksaan mencakup peralihan tab dengan tombol panah, pencarian, filter Wallet dan periode, teks supplier panjang saat diketuk, gulir horizontal HP, fokus dan Escape pada bantuan, visibilitas banner dan bantuan untuk Owner/Finance, dialog menahan fokus, serta perubahan penanda ganda setelah satu metode dihapus secara manual. Pengujian dilakukan di peramban lokal. Bukti HP fisik, pengalihan rute aplikasi, dan penyimpanan pembayaran, metode, serta token memerlukan implementasi dan uji terpisah.
