# P12f: Surat Jalan 100 × 150 mm dari menu Penjualan

> Dibuat PM 2 Des 2026 (owner 1 A, 2 B, 3 A). Untuk C#1. Cabang `codex/p12f` dari **`origin/codex/p12e`** (sudah memuat format cetak bersama P12b). Keputusan: PRD 204 (mengubah 185).

## Acuan (wajib dibuka dulu)
- `docs/modul/produksi-ck/referensi-surat-jalan/Surat-Jalan-100x150mm-v3-disetujui.pdf`: tampilan struk yang **disetujui owner**. Ikuti ukuran teks, jarak, dan pembagian halaman.
- `referensi-surat-jalan/contoh-35-barang.json`: data uji fiktif (35 barang → 4 lembar: 01–08, 09–18, 19–28, 29–35).
- `referensi-surat-jalan/logo-snara-struk-v3.png`: logo khusus struk (bingkai SNARA FOOD hitam, kotak ikon sendok utuh). Lebar ±26 mm di lembar 1, ±22 mm di lembar lanjutan.
- `referensi-surat-jalan/mockup/*.dc.html`: dialog Cetak (laptop dan HP), dialog Kirim ke WA, halaman 1 dan halaman terakhir. Mockup memakai `./logo-snara-struk.png` = berkas logo di atas.
- `referensi-surat-jalan/brief-awal-dari-codex.txt`: rincian tata letak dan kriteria uji dari sesi desain owner. Brief ini yang berlaku bila berbeda.

## Lingkup
1. **Dialog Cetak** Penjualan Final (dari daftar dan detail): AlertDialog yang ada diberi dua pilihan radio, **Nota Penjualan** (A4 · dengan harga dan total) dan **Surat Jalan** (struk 100 × 150 mm · tanpa harga). **Nota Penjualan terpilih bawaan** (owner 2 B; mockup menampilkan Surat Jalan terpilih hanya sebagai contoh). Saat Surat Jalan dipilih tampil pengingat printer (Xprinter, kertas 100 × 150 mm, skala 100%, perkiraan jumlah lembar). Tombol tetap "Batal" / "Ya, Lanjutkan".
2. **Kirim ke WA** Penjualan: pilihan **Lampiran: Nota A4 / Surat Jalan** (segmen dua tombol) di atas Penerima. Nama berkas, keterangan PDF ("100 × 150 mm · N halaman · tanpa harga") dan pesan bawaan ikut berganti. PDF Surat Jalan = hasil cetak yang sama. Menu lain yang memakai `TindakanCetak` tidak berubah.
3. **Tampilan cetak Surat Jalan** sesuai PDF v3 dan PRD 204: hitam-putih; `@page` 100 × 150 mm dengan tepi ±5 mm **hanya** untuk pekerjaan cetak Surat Jalan (cetak A4 lain tidak terpengaruh); kop lengkap di lembar 1, kop ringkas di lembar lanjutan; kepala kolom berulang; satu baris barang + variannya tidak terpotong antar lembar; nomor urut lanjut; "Halaman x dari y" dan "Bersambung ke halaman …"; catatan dan tanda tangan di lembar terakhir. **Bidang harga tidak dibentuk sama sekali** (tidak ada angka uang, termasuk teks tersembunyi di PDF).
4. Data dari transaksi tersimpan: nomor PJ, tanggal, pembeli, pencatat (peran), catatan, semua baris (termasuk yang di halaman tabel berikutnya). Dari daftar, rincian dimuat penuh sebelum cetak. Hak dan status sama dengan cetak Nota sekarang.

## Batas
- Tanpa perubahan database. Tanpa mengubah format Nota A4 dan cetak menu lain.
- Pembagian lembar mengikuti tinggi isi; 4 lembar hanya hasil contoh, bukan batas.

## Uji
- Unit: pembagian lembar untuk 35 barang = 8/10/10/7; transaksi pendek (1 lembar, kop + tanda tangan bersama); tepat di batas lembar; nama/varian/catatan panjang; jumlah pecahan; barang tanpa varian; tidak ada lembar kosong atau nomor berulang.
- Playwright terkait (Chromium 360/1280, WebKit 360): pilih Surat Jalan dari daftar dan detail menghasilkan isi dan jumlah lembar yang sama; teks hasil tidak memuat "Rp" atau harga; Pembeli/Dibuat oleh hanya di lembar 1; Kirim ke WA menghasilkan PDF 100 × 150 mm; regresi cetak Nota A4.
- Tangkapan lembar 1 dan terakhir dengan data `contoh-35-barang.json` di `docs/modul/produksi-ck/qa-screenshot/p12f/`, dibandingkan bersebelahan dengan PDF v3.
- Jalankan hanya tes terkait di laptop (laptop berat); suite penuh jalan di CI.

## Kriteria selesai
- Semua uji di atas lulus, `DEV-P12f.md` dan `QA-P12f.md` ditulis. Commit, push `codex/p12f`, lapor singkat, berhenti. Cetak fisik di Xprinter diuji owner di Staging.
