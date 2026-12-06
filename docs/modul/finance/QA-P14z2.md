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

## Regresi CI 47557452365

- Typecheck, lint, unit, dan build Webpack lulus. Reset Supabase jalur 1 menerapkan migrasi `20261206000300` dan seluruh 1.522 asersi SQL lulus. Dua asersi baru memeriksa kondisi sebelum dan sesudah upaya baca aktif.
- Kelima spec dari CI lulus 60/60. P4 lulus pemeriksaan axe pada ketiga proyek. Tes bilah PO/Faktur serta Void Faktur/Opname tetap memakai asersi lama.
- Regresi tambahan bilah, tombol, dan dialog CK lulus 292 skenario di Chromium 360/1280 dan WebKit 360. Dari 35 lewati sesuai konfigurasi, tiga skenario P14b tanpa penyedia AI dijalankan terpisah dan lulus di ketiga proyek. Sisa 32 skenario dibatasi proyek oleh tes yang sudah ada.
- Tangkapan terang detail Faktur 360 dan 1280 px ada di `qa-screenshot/p14z2/detail-faktur-regresi-*.png`. Pemeriksaan kontras tema gelap memakai axe pada spec P4 asli.

## Revisi setelah simpan

| Kriteria | Pemeriksaan di aplikasi lokal |
| --- | --- |
| Simpan dan lihat Faktur | Setelah simpan pertama, satu pesan sukses, status Siap dibayar, tombol Lihat Faktur, dan Total bayar Rp226.800. Lihat Faktur membuka URL detail dengan ID yang sama dan nomor dokumen yang benar. |
| Ubah, batal, dan simpan ulang | Ubah Alasan saja langsung menampilkan Batal dan Simpan perubahan serta menghapus pesan lama. Lanjut mengubah mempertahankan isian. Buang mengembalikan harga dan Alasan tersimpan. Simpan ulang menampilkan satu pesan baru dan Total bayar Rp229.500. Harga tersimpan tetap terlihat setelah membuka ulang Cek harga dari detail. |
| Menunggu konfirmasi Inventory | Harga tersimpan dengan satu pesan menunggu. Faktur tetap Perlu cek harga dan total belum memasukkan barang tambahan. Setelah Inventory mengonfirmasi di detail, status menjadi Siap dibayar. |

Tangkapan banding mockup PM dan aplikasi lokal dalam tema terang:

- Setelah simpan, [HP 360](qa-screenshot/p14z2/banding-setelah-simpan-360.png) dan [laptop 1280](qa-screenshot/p14z2/banding-setelah-simpan-1280.png).
- Saat diubah, [HP 360](qa-screenshot/p14z2/banding-setelah-ubah-360.png) dan [laptop 1280](qa-screenshot/p14z2/banding-setelah-ubah-1280.png).

Data uji bersifat fiktif. Bingkai halaman dan nomor Faktur berasal dari aplikasi lokal. Penyedia AI sungguhan, perangkat fisik, dan Staging berada di luar pengujian revisi ini.

Typecheck, lint, unit, dan build jalur 3 lulus. Paket regresi P14b, P14z, dan P14z2 mencatat 28 lulus dan dua lewati sesuai mode Contoh. Dua kegagalan awal berasal dari pembacaan properti respons pada fixture baru. Setelah fixture diperbaiki, enam uji terarah lulus di Chromium 360, Chromium 1280, dan WebKit 360, masing-masing dengan satu worker. Reset database lokal selesai menerapkan migrasi. Seed tambahan CK terhenti di pemeriksaan izin pembelian, sehingga tes memakai fixture sendiri.

## Regresi WebKit 360 — CI 47620859311

- Cabang revisi dipadukan dengan main `f223068` melalui fast-forward. Log CI percobaan 1 dan 3 menunjukkan **Lihat Faktur** sudah mencapai URL ber-ID benar sebelum nomor dokumen dicari. Pada percobaan 3, kartu **Konfirmasi barang tambahan** belum terlihat pada percobaan awal maupun retry pertama. Batas asersi keduanya 5 detik. GitHub Actions mencatat beban awal 39,83 dan 15,14 pada mesin 8 CPU. Run tidak menyediakan artefak trace atau snapshot, sehingga durasi permintaan dan pemicu keterlambatan di runner belum terbukti.
- Reproduksi lokal WebKit jalur 3 menahan respons asli selama 6,2 detik dalam salinan tes sementara dan merekam trace. Saat respons `ck_faktur_baris` masih tertahan, snapshot menunjukkan **Memuat dokumen…** pada detail. Saat hanya `ck_barang_luar_po` tertahan, snapshot sudah menampilkan detail dan **Perlu cek harga · Menunggu konfirmasi Inventory**, sementara kartu belum dirender. Kedua permintaan lokal berhasil dengan HTTP 200 dan membawa baris yang diharapkan. Kedua asersi lama gagal dengan gejala sama seperti CI.
- Perbaikan mendaftarkan penantian respons sebelum navigasi. Tes **Lihat Faktur** menunggu baris untuk ID yang dipilih dan tetap memeriksa URL serta nomor yang tampil. Tes Inventory memeriksa respons peran, barang yang berstatus menunggu, URL dan nomor dokumen, kemudian tetap menguji kartu dan konfirmasi. Batas waktu, retry bawaan, aplikasi, dan mockup tetap mengikuti versi sebelumnya.
- Sesudah perbaikan, kedua tes lokal lulus dengan penundaan respons yang sama (2/2, retry 0). Tanpa penundaan buatan, WebKit 360 lulus 10/10 dengan `--repeat-each=5 --retries=1 --workers=1`, tanpa memakai retry. Chromium 360/1280 lulus 4/4 dengan retry 0 dan satu worker. Typecheck, lint, unit, dan build jalur 3 lulus. CI dan Staging belum diuji ulang.
