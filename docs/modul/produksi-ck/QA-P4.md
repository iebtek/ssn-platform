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
