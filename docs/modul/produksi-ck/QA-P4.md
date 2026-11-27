# QA P4 · Purchase Order dan Faktur Pembelian

Uji transaksi menggunakan Supabase lokal jalur 2. Setiap skenario membuat bahan dan supplier fiktif sendiri. Dua tema diuji di Chromium 360 px, Chromium 1280 px dan WebKit 360 px.

| Kriteria Pembelian di PRD bagian 7 | Hasil | Bukti |
| --- | --- | --- |
| Simpan Draf langsung, final dengan konfirmasi, nomor pada simpan pertama dan unik saat ditulis serentak | Lolos | PO dibuat sebagai draf, lalu difinalkan. Fokus awal konfirmasi pada Batal. Faktur manual langsung final. Dua permintaan PO paralel pada tanggal dan supplier yang sama menghasilkan dua nomor berbeda. |
| Status PO dari Faktur final dan Void | Lolos | Draf Faktur membiarkan PO Menunggu. Dua penerimaan masing-masing 1 sak mengubah status menjadi Diproses lalu Diterima. Void penerimaan kedua mengembalikan status Diproses. Uji membaca status kembali dari database. |
| Semua baris PO tampil, tanpa Atur Barang, batas penerimaan dan Sisa | Lolos | Baris pesanan 2 sak tampil pada form dari PO. Nilai 0 menonaktifkan Simpan. Nilai 3 memunculkan petunjuk dan Sisa 0. Setelah penerimaan pertama, sisa 1 sak dapat disimpan. |
| Konversi Faktur final, kartu stok, riwayat harga | Lolos | Faktur manual 2 sak menghasilkan satu baris kartu stok +50.000 g. Rekap tanggal itu memberi Masuk 50.000 g. Setelah Void dan Faktur pengganti, dua riwayat harga aktif tersisa. |
| Harga modal tertimbang, Void, tanggal mundur, transaksi selain Faktur | Lolos untuk fungsi fase ini | Penerimaan 25.000 g seharga Rp12/g bersama Faktur mundur 50.000 g seharga Rp6/g menghasilkan Rp8/g. Layar menampilkan peringatan mundur. Uji domain mencakup saldo 0 dan negatif, Void Faktur tengah, serta opname dan terbuang yang mempertahankan modal. Penjualan fase berikutnya belum diuji lewat layar. |
| Harga dan nilai dokumen di respons jaringan | Lolos | Peran HRD mengirim permintaan langsung ke tujuh view berisi PO, Faktur, rincian dan data harga. Seluruh respons berupa daftar kosong meski dokumen milik skenario sudah tersimpan. |
| Cetak PO A4 | Lolos di browser | Dialog Cetak memanggil fungsi cetak setelah konfirmasi. Mode cetak menampilkan nomor dan logo. Chromium laptop menghasilkan PDF dengan ukuran halaman A4 tegak. Tabel cetak hanya memuat SKU, barang, jumlah, satuan, harga dan subtotal sesuai keputusan 119. |

PM mengonfirmasi keputusan 146 menggantikan redaksi bagian 7 yang masih menyebut `Kolom_Daftar = Masuk`. Kategori di baris kartu stok adalah `Faktur`. Total `Masuk` pada rekap mencakup nilai baris itu. Uji memeriksa keduanya.

Void Faktur yang berpotensi membuat stok minus diuji setelah stok terpakai 60.000 g. Layar menyebut bahan terkait dan alasan penolakan dari database. Saldo sesudah penolakan tetap 15.000 g.

Daftar PO diuji dengan filter rentang tanggal, status Draf dan supplier sekaligus. Dari dua hasil, satu draf dibuka dan di-Void dengan alasan wajib. Kembali ke daftar mempertahankan filter dan menyisakan satu hasil.

**Bukti pelaksanaan**

- Enam dari enam kombinasi lulus. Terdapat 24 tangkapan dari empat keadaan layar per kombinasi. Skrip [uji alur P4](../../../tests/p4-pembelian.spec.ts) memeriksa antarmuka, respons jaringan, saldo, harga modal, nomor dokumen, tata letak, dan aksesibilitas dengan axe. [Tangkapan layar](qa-screenshot/p4/)
- `pnpm install --frozen-lockfile`, `pnpm typecheck`, `pnpm lint`, `pnpm test`, dan build dari `pnpm jalur build` lulus. Dua kasus berstatus skip pada paket tes domain bawaan.
- Butir periksa penulisan ke Sheet atau eksekusi Apps Script lama **tidak berlaku di platform baru**. Bukti transaksi P4 dibaca dari Supabase lokal.
- Belum diuji pada iPhone fisik, printer kertas, login Google sungguhan, atau data operasional. Persetujuan tampilan oleh Owner masih menunggu uji pratinjau.

CI pertama berhenti saat menyiapkan supplier fiktif karena kolom telepon wajib pada migrasi P3i. Data uji kini mengikuti pola seed proyek, memakai deretan nol.

## Tambahan 1 · Tautan langsung

Lolos pada Chromium 360 px, Chromium 1280 px dan WebKit 360 px di Supabase lokal jalur 2. Untuk kedua rute, tes membuat dokumen fiktif dan membuka URL berisi ID. Nomor di detail sesuai dokumen, muat ulang tetap di detail, dan kembali membuka daftar yang dapat digunakan. ID acak yang tidak terdaftar dan ID salah format menampilkan pesan serta tautan ke daftar masing-masing. Untuk peran HRD, kedua URL menampilkan penolakan, menyembunyikan nomor dokumen, dan tautan kembali berhasil membuka Head Office.

## Tambahan 2 · Perbandingan dengan gaya B

Tes [p4-ui.spec.ts](../../../tests/p4-ui.spec.ts) membuka halaman acuan dan halaman CK pada browser yang sama dengan sesi terpisah dan tema yang sama. Daftar dibandingkan dengan Daftar Stok. Form dan detail dibandingkan dengan Faktur. Pengujian membandingkan nilai CSS yang benar-benar dihitung browser, termasuk tinggi dan sudut kontrol, tipografi judul, jarak toolbar, tinggi kepala dan baris tabel, warna badge tiap status, kartu informasi dan barang, serta Ringkasan. Koordinat, lebar dan tinggi kartu informasi juga diperiksa. Label, data dokumen dan tindakan yang tersedia mengikuti fungsi pembelian.

| Layar | HP 360 terang | HP 360 gelap | Laptop 1280 terang | Laptop 1280 gelap |
| --- | --- | --- | --- | --- |
| Purchase Order · daftar | [Bandingkan](qa-screenshot/p4/banding-PO-daftar-360-terang.png) | [Bandingkan](qa-screenshot/p4/banding-PO-daftar-360-gelap.png) | [Bandingkan](qa-screenshot/p4/banding-PO-daftar-1280-terang.png) | [Bandingkan](qa-screenshot/p4/banding-PO-daftar-1280-gelap.png) |
| Purchase Order · form | [Bandingkan](qa-screenshot/p4/banding-PO-form-360-terang.png) | [Bandingkan](qa-screenshot/p4/banding-PO-form-360-gelap.png) | [Bandingkan](qa-screenshot/p4/banding-PO-form-1280-terang.png) | [Bandingkan](qa-screenshot/p4/banding-PO-form-1280-gelap.png) |
| Purchase Order · detail | [Bandingkan](qa-screenshot/p4/banding-PO-detail-360-terang.png) | [Bandingkan](qa-screenshot/p4/banding-PO-detail-360-gelap.png) | [Bandingkan](qa-screenshot/p4/banding-PO-detail-1280-terang.png) | [Bandingkan](qa-screenshot/p4/banding-PO-detail-1280-gelap.png) |
| Faktur · daftar | [Bandingkan](qa-screenshot/p4/banding-FP-daftar-360-terang.png) | [Bandingkan](qa-screenshot/p4/banding-FP-daftar-360-gelap.png) | [Bandingkan](qa-screenshot/p4/banding-FP-daftar-1280-terang.png) | [Bandingkan](qa-screenshot/p4/banding-FP-daftar-1280-gelap.png) |
| Faktur · form | [Bandingkan](qa-screenshot/p4/banding-FP-form-360-terang.png) | [Bandingkan](qa-screenshot/p4/banding-FP-form-360-gelap.png) | [Bandingkan](qa-screenshot/p4/banding-FP-form-1280-terang.png) | [Bandingkan](qa-screenshot/p4/banding-FP-form-1280-gelap.png) |
| Faktur · detail | [Bandingkan](qa-screenshot/p4/banding-FP-detail-360-terang.png) | [Bandingkan](qa-screenshot/p4/banding-FP-detail-360-gelap.png) | [Bandingkan](qa-screenshot/p4/banding-FP-detail-1280-terang.png) | [Bandingkan](qa-screenshot/p4/banding-FP-detail-1280-gelap.png) |

Setiap gambar menempatkan prototipe di kiri dan layar P4 di kanan. Gambar memakai Chromium. Pengukuran CSS juga dijalankan di WebKit 360 px. Uji browser memakai data tetap untuk bukti visual, sedangkan uji alur pembelian, akses dan tautan langsung memakai Supabase lokal. Penilaian akhir tampilan di perangkat Owner menunggu uji pratinjau.

Hasil lokal Tambahan 2: enam skenario perbandingan CSS lulus, enam alur transaksi dengan axe lulus, dan tiga skenario tautan langsung lulus. Pemeriksaan tipe, lint, tes unit dan build juga lulus.

### Enam catatan tinjauan PM

Pemeriksaan posisi membandingkan koordinat vertikal pemilih jumlah baris dan tombol halaman berikutnya pada daftar acuan serta kedua daftar pembelian (toleransi 1 px). Filter Tanggal diuji terhadap ukuran, sudut dan jenis garis filter Kategori pada acuan. Tes juga memeriksa tanggal tabel berbentuk 27/11/2026, teks Kembali pada form dan detail, serta tombol Simpan Final pada form.

Untuk detail, tes memastikan Hapus dan Atur Barang tersembunyi serta setiap isian kartu yang terlihat memiliki properti baca-saja, aktif, dan opasitas penuh. Bukti pada tabel perbandingan di atas diperbarui untuk keenam layar.
