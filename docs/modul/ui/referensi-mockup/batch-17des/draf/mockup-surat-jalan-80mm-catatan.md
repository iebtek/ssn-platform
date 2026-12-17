# Surat Jalan 80 mm

Draf untuk review Owner, Central Kitchen › Penjualan. Acuan visual `541-dialog-cetak`, `542-kertas-80x80`, dan `543-hasil-cetak-terpotong`. Acuan komponen dan alur aplikasi dari salinan `ref-main`.

## Perubahan tampilan

- Dialog **Cetak** mempertahankan pilihan awal Nota Penjualan A4. Saat **Surat Jalan** dipilih, dialog menampilkan Xprinter XP-D4601B, kertas menerus lebar 80 mm, skala 100%, dan **Perkiraan panjang … mm**. Catatan di HP menunjukkan jalur Bagikan PDF ke aplikasi printer.
- Kop Surat Jalan memakai [aset asli aplikasi 720 × 268](aset/logo-snara-struk.png) yang disalin tanpa perubahan. Logo **SNARA FOOD FACTORY** berlebar 22 mm dan tinggi sekitar 8,2 mm dengan rasio asli di kiri dan **CENTRAL KITCHEN** di kanan, mengikuti susunan cetak yang berjalan. Owner menerima tulisan kecil **FOOD FACTORY** pada hasil thermal dengan logo 22 mm. Struk juga memuat nomor, tanggal, pembeli, pembuat, catatan, tanda tangan Diserahkan dan Diterima, serta garis potong. Tabel dua kolom **Barang | Jumlah** menampilkan satuan. Nama barang dan satuan dapat lanjut ke baris berikut. Harga dan total hanya ada pada Nota Penjualan A4.
- **PDF untuk WA** memakai tata letak surat yang sama dalam satu halaman sempit sepanjang isi. Dialog **Kirim Nota ke WhatsApp** tetap membuka dengan Nota A4. Saat pengguna memilih Surat Jalan, lampiran diberi keterangan `80 mm · 1 halaman · tanpa harga`.

## Acuan Hub dan perbedaan

- Dipakai dari Hub dan komponen aktif: pola `AlertDialog` dan pilihan radio `PilihCetakan`, pola popup `DialogWA` dengan tombol hijau dan lembar dari bawah di HP, tema terang/gelap, bayangan aplikasi, serta tombol 36 px, radius 8 px, font 13 px dan ikon 14 px. Panel pemilih contoh dan pratinjau adalah wadah review. Panduan kartu ringkasan telah dicek, dan layar ini tidak memakai kartu ringkasan.
- **Usulan untuk Hub — Surat Jalan/Cetak thermal 80 mm.** Hub mencatat Surat Jalan/Cetak sebagai komponen yang belum tersedia. Kertas tetap monokrom di kedua tema, dengan tabel rapat tanpa garis vertikal, tanpa pagination, dan isi membungkus di lebar tetap. Aturan tabel layar berandaftar seperti geser horizontal dan satu baris per sel tidak diterapkan pada dokumen cetak.
- Tombol dialog pada HP mengikuti ukuran 36 px di brief. Pemanggil yang berjalan saat ini memberi pengecualian minimum 44 px pada footer Cetak dan WA dengan pilihan lampiran. Pemilih contoh, saklar tema dan tab pratinjau dipakai untuk review draf.

## Spesifikasi cetak untuk implementasi

- **Lebar dan margin.** Gulungan `80 × 80 mm` berarti lebar 80 mm dan diameter gulungan 80 mm. Panjang kertas menerus mengikuti isi. Lebar 80 mm ≈ 302,36 CSS px pada 96 dpi. Isi final **78 mm**, dengan ruang 1 mm di kiri dan kanan. Margin halaman PDF `0`; jarak 1 mm diterapkan sekali di dalam struk. Owner menerima risiko teks terpotong bila kertas bergeser. Pastikan pemandu kertas lurus.
- **Ukuran halaman.** Target `@page { size: 80mm auto; margin: 0; }` menyatakan lebar tetap dan panjang mengikuti isi, tetapi Chrome mengabaikan deklarasi `size: 80mm auto`. Untuk cetak browser, ukur tinggi isi lalu tetapkan `@page` bernama dengan `size: 80mm <tinggi-terukur>mm; margin: 0`. Uji dengan CSS cetak aktif dan sisakan toleransi pembulatan. Uji draf memakai tinggi dibulatkan ke atas ditambah 1 mm. Untuk PDF, pakai lebar `80 × 72 / 25.4 ≈ 226,77 pt` dan tinggi dari pengukuran tata letak yang sama. Gunakan skala 100%, kosongkan header/footer browser, dan hindari opsi sesuaikan ke halaman.
- **Tipografi thermal.** Huruf dan tabel diperbesar sebanding dari isi 72 ke 78 mm (sekitar 8,3%); isi sekitar 10,8 pt dan judul sekitar 18,4 pt tebal. Kolom Barang sekitar 53 mm, Jumlah sekitar 25 mm. Angka rata kanan. Teks hitam di kertas putih, bungkus pada kata atau satuan, lalu pecah kata tanpa spasi bila perlu. Logo PNG asli tetap 22 mm. Panjang kertas mengikuti isi dan garis potong menandai titik sobek.
- **Xprinter XP-D4601B.** Satu-satunya printer yang dipakai untuk alur ini; printer label thermal USB/Bluetooth, diuji Owner dalam mode media menerus di Windows. Pilih lebar media 80 mm dan Ukuran asli / 100%, tanpa **Fit to page**. Mode label dengan sensor celah dapat menambah tarikan kertas atau gagal menemukan batas media.

### Berkas dan tes yang harus diperbarui saat implementasi

| Lokasi acuan | Perubahan |
| --- | --- |
| `apps/web/app/central-kitchen/penjualan-ke-outlet/pilih-cetakan.tsx` baris 5 dan 24–25 | Ubah kedua teks `100 × 150 mm` dan perkiraan lembar. Pakai perkiraan panjang mm dari tata letak dokumen. |
| `apps/web/app/central-kitchen/penjualan-ke-outlet/page.tsx` baris 468 | Ubah label format lampiran WA `100 × 150 mm`. Pemanggil dialog, Cetak, Bagikan PDF di HP, dan WA mengambil ukuran model surat yang sama. |
| `apps/web/app/central-kitchen/penjualan-ke-outlet/surat-jalan.ts`, `surat-jalan.css`, `cetak-surat-jalan.tsx`, `pdf-surat-jalan.ts` | Ganti lebar dan tinggi tetap, pemenggalan lembar, penanda halaman, serta pengecilan huruf. Berbagi ukuran, pembungkusan teks dan posisi garis potong antara cetak dan PDF. |
| `tests/p12f-surat-jalan.spec.ts` baris 119, 146, 169, 183, 201 | Ganti ekspektasi `Perkiraan 4 lembar`, `100 × 150 mm · 4 halaman · tanpa harga`, pengelompokan baris per lembar dan ukuran PDF tetap. Pastikan satu dokumen 80 mm dengan tinggi berubah, semua barang berurutan dan utuh, catatan serta tanda tangan muncul sekali, dan hasil Cetak sama dengan PDF dari HP serta WA. |
| `tests/p12h-tombol-aksi.spec.ts` baris 151 | Ganti matcher `100 × 150 mm` dengan `80 mm`, halaman tunggal, dan `tanpa harga`. Pertahankan pemeriksaan pilihan Nota A4 dan aksi WA. |
| `docs/modul/produksi-ck/PRD.md`, `docs/modul/produksi-ck/PANDUAN-UJI-TIM-CK.md` | Selaraskan spesifikasi dan petunjuk uji aktif saat format baru diimplementasikan. |

## Hasil uji fisik Owner

Pada skala 100%, kalibrasi **0–80 mm** terbaca di seluruh lebar kertas pada XP-D4601B (foto 565). Isi 76 mm dan 78 mm sama-sama muat tanpa terpotong (foto 566–567). Owner memilih **78 mm** dan menerima logo asli **22 mm** meski tulisan kecil logo tidak setajam di layar. Margin 1 mm berisiko jika kertas bergeser; risiko ini diterima Owner. Hasil ini berlaku untuk mode media menerus di Windows, tanpa **Fit to page**.

## Bukti render

Chrome headless 1280 × 720 dan Playwright emulasi HP 360 × 800, tema terang/gelap. Cek juga kedua dialog pada 360 × 520. Tombol dapat dijangkau, fokus awal di Batal, Escape menutup dialog, dan fokus kembali ke pemicu. Pilihan Nota A4 tetap awal sebelum Surat Jalan dipilih. Contoh kosong menonaktifkan Cetak dan WA di draf.

| Contoh | Panjang perkiraan | Bukti |
| --- | --- | --- |
| 1 barang | 118 mm | Laptop terang (arsip lokal) |
| 12 barang | 216 mm | PDF di HP terang (arsip lokal) |
| Nama sangat panjang dengan dan tanpa spasi | 161 mm | PDF di HP gelap (arsip lokal) |
| Kosong | — | HP terang (arsip lokal) |
| Dialog Cetak | — | [Laptop terang](bukti/surat-jalan-80mm-laptop-dialog-cetak-terang.png) · Laptop gelap (arsip lokal) · HP terang (arsip lokal) · HP gelap (arsip lokal) |
| Dialog WA | — | Laptop terang (arsip lokal) · Laptop gelap (arsip lokal) · HP terang (arsip lokal) · HP gelap (arsip lokal) |

Ketiga contoh terisi diperiksa di batas isi 78 mm pada kedua tampilan. Semua baris teks muat dan halaman web tidak bergeser horizontal.

## PDF uji fisik

Chrome menghasilkan PDF dengan lebar 80 mm, tinggi isi ditambah pembulatan dan cadangan 1 mm, margin 0, dan skala 100%. Batas halaman PDF disetel ke ukuran eksak tanpa mengubah skala isi untuk mengatasi pembulatan Chrome. PDFKit macOS membaca satu halaman dengan lebar **226,77165354 pt = 80,000000 mm** untuk tiap berkas. Pemeriksaan teks dan gambar hasil render PDF menunjukkan teks serta satuan utuh, isi minimal 10 pt, kertas putih, dan logo asli tampil lengkap. Logo tetap 22 mm dan tampil utuh; ukurannya diterima Owner pada uji thermal.

| PDF uji | Halaman | Ukuran |
| --- | --- | --- |
| [1 barang](pdf-uji/surat-jalan-80mm-78-1-barang.pdf) | 1 | 80 × 118 mm |
| [12 barang](pdf-uji/surat-jalan-80mm-78-12-barang.pdf) | 1 | 80 × 216 mm |
| [Nama panjang](pdf-uji/surat-jalan-80mm-78-nama-panjang.pdf) | 1 | 80 × 161 mm |

Ikuti [panduan cetak](pdf-uji/PANDUAN-UJI-CETAK.md). File uji isi 72 dan 76 mm dipertahankan sebagai arsip usang. Contoh nama panjang versi 78 mm telah diverifikasi secara digital; cetak fisik contoh itu, PDF keluaran aplikasi, dan alur kirim WA masih perlu diuji.
