# Audit CK Fase 1 terhadap PRD

Audit C#2 di `codex/p7a` dari `c0b7617`, sesudah P6k digabung. Pembacaan mencakup [PRD bagian 7](PRD.md#7-kriteria-selesai-dipakai-qa), bagian 6.3–6.4, skenario bagian 8, dan keputusan 140–158 yang berlaku untuk Fase 1.

**25 butir bagian 7:** 22 **Ada dan berjalan**, 2 **Sebagian**, 0 **Belum ada**, 1 **Sengaja ditunda**. Di luar hitungan itu, telaah keputusan menemukan satu fitur yang **Belum ada**, yaitu peringatan Telat Input sebelum simpan. Tiga baris warisan tentang Sheet dan pintu berkode dinilai melalui penggantinya, sesuai pengantar PRD dan keputusan 152. Tampilan dinilai melalui U1–U28 dan acuan SSN Platform yang memakai 360 dan 1280 px.

## Prioritas sebelum uji tim

| Risiko | Temuan dan dampak | Usulan | Besar |
| --- | --- | --- | --- |
| 1 · Keputusan 145–146 | **Peringatan Telat Input sebelum final belum ada.** Di jalur 2, popup Faktur dan Stok Terbuang bertanggal sebelum opname hanya berisi konfirmasi umum. Inventory bisa mengira stok setelah opname akan ikut berubah. Database tetap menghitung penyesuaian yang benar. | Tampilkan tanggal patokan, jumlah barang terdampak, dan efek pada saldo di popup Faktur dan Terbuang. | Sedang |
| 2 · Keputusan 145–146 | **Pergerakan Stok belum memperlihatkan tanggal dokumen dan tanggal input pemicu.** Baris penyesuaian menampilkan tanggal opname dan tautan Faktur. Saat memeriksa selisih, tim perlu membuka dokumen untuk melihat kronologinya. | Tampilkan tanggal dokumen pemicu dan tanggal saat transaksi final atau Void di baris penyesuaian. | Sedang |
| 3 · Keputusan 146 | **Detail Opname menampilkan nilai Telat Input tanpa jumlah dokumen pemicu.** Tim bisa melihat besar selisih, tetapi perlu menelusuri histori untuk tahu berapa dokumen yang menyusunnya. | Tampilkan jumlah dokumen pemicu per barang dan uji kasus ketika dokumen pemicu di-Void. | Kecil |

## Seluruh kriteria bagian 7

Nomor baris mengacu ke versi PRD yang diaudit. Nama tes dan catatan QA pada kolom bukti dapat dibuka dari akar repo atau melalui tautan di bagian bukti.

| Butir PRD | Status | Bukti | Catatan |
| --- | --- | --- | --- |
| 1094 · Perbarui Sheet dua kali, 18 tab Fase 1, tanpa duplikat | Ada dan berjalan | Dua kali `supabase migration up --local`; suite SQL jalur 2; `supabase/migrations/`. | Keputusan 152 mengganti Sheet, tab dan ID file dengan skema Postgres dan riwayat migrasi. Ulang pada jalur yang mutakhir melaporkan skema sudah terbaru. |
| 1095 · Durasi dan pengulangan Perbarui Sheet | Ada dan berjalan | Kedua perintah migrasi lokal selesai; [DEV-P3a](DEV-P3a.md) menjelaskan pembuatan jalur dan pemuatan contoh berulang. | Ambang 60 detik per langkah Sheet milik alur yang diganti oleh 152. Audit menguji ulang pada skema yang sudah terpasang, tanpa mengukur instalasi kosong. |
| 1096 · Impor 122 bahan, 74 SKU asli, 48 kosong, 24 Item Lama dan 17 produk dilewati, Air Galon | Ada dan berjalan | Verifikasi P7v setelah reset jalur 2, dialog Impor sebagai Owner, dan pembandingan baris sumber dengan `ck.bahan` lewat SQL. | Seluruh 122 bahan punya ID. 74 SKU asli dipertahankan dan 48 SKU kosong memakai kode sistem, termasuk Air Galon. Semua 24 baris Item Lama dan 17 baris produk CK dikecualikan dari bahan. |
| 1097 · Impor 52 produk dan stok awal 0 | Ada dan berjalan | [QA-P3](QA-P3.md) dan [QA-P6k](QA-P6k.md), `impor_awal.test.sql`, migrasi fungsi `ck.impor_produk`. | Skema produk menyimpan nama, jenis, kategori, satuan, status dan saldo 0. Data resep dan hasil berada di lingkup Fase 2. |
| 1101 · SKU bahan/satuan unik, nama Supplier unik | Ada dan berjalan | `p3_aturan_induk.test.sql`, `akses-peran-ck.spec.ts` “SKU bahan dan satuan berada dalam satu daftar unik”, `p3-data-induk.spec.ts`. | UI menyebut pemakai SKU. Nama Supplier menggunakan pencocokan tanpa spasi tepi dan tanpa pembedaan huruf besar. |
| 1102 · Satuan dasar terkunci, Min bersatuan dasar, batas Hapus | Ada dan berjalan | `p3_aturan_induk.test.sql`, `undangan.test.sql`, `p3-data-induk.spec.ts`; [QA-P3](QA-P3.md). | Kasus data bebas, dipakai PO, dan penolakan bagi Inventory tercakup. |
| 1106 · Draf langsung, popup Final, nomor saat simpan pertama dan unik | Ada dan berjalan | `p4-pembelian.spec.ts`, SQL hapus draf P4/P5, [QA-P5](QA-P5.md). Dua sesi Inventory dan Manager membuat PO final bersamaan di jalur 2. | Kedua nomor berbeda, kedua PO Menunggu. Nomor draf yang dihapus tidak dipakai ulang pada tes SQL. |
| 1107 · Menunggu → Diproses → Diterima, draf dan Void Faktur | Ada dan berjalan | `p4-pembelian.spec.ts` “P4 · pembelian”. | Tes memeriksa status lewat API sesudah draf, dua penerimaan, dan Void. |
| 1108 · Faktur dari PO, semua barang, Sisa dan batas jumlah | Ada dan berjalan | `p4-pembelian.spec.ts` dan tes domain skenario 62–63. | Form dari PO tanpa Atur Barang; 0 dan kelebihan penerimaan menahan final, Sisa tidak negatif. |
| 1109 · Konversi Faktur ke satuan dasar, kartu stok dan riwayat harga | Ada dan berjalan | `p4-pembelian.spec.ts` dan [QA-P4](QA-P4.md); `20261126000500_ck_dokumen.sql`. | 2 sak masuk sebagai 50.000 g. Keputusan 146 memakai kategori buku `Faktur` yang dijumlahkan ke kolom Masuk. |
| 1110 · Harga modal tertimbang, saldo 0/minus, Void dan tanggal mundur | Ada dan berjalan | `p4_harga_modal.test.sql`, tes domain 64–66, `p4-pembelian.spec.ts`. | Peringatan setelah simpan Faktur mundur dan putar ulang harga tercakup. Opname serta Terbuang tidak mengubah modal. Penjualan ada di Fase 2. |
| 1111 · Harga dan nilai tersembunyi di respons server untuk peran tanpa izin | Ada dan berjalan | `akses-peran-ck.spec.ts`, `p4-pembelian.spec.ts`, `undangan.test.sql`, `20261126000300_ck_akses.sql`. | Uji jaringan dan akses langsung, termasuk HRD menerima daftar kosong dari view yang dilindungi. |
| 1112 · Cetak PO A4 berlogo, tanpa diskon, pajak, sisa tagihan atau tanda kosong | Ada dan berjalan | `purchase-order/cetak.tsx`, `cetak.css`, `p4-pembelian.spec.ts`; [QA-P4](QA-P4.md). | Cetak menjadi tombol sendiri sesuai 156. PDF A4 diuji di Chromium 1280. Printer fisik belum diuji. |
| 1116 · Rekap periode, rincian tersembunyi, judul bertingkat, Void Terbuang | Ada dan berjalan | `p5-ui.spec.ts`, tes domain skenario 70 dan keputusan 146, [QA-P5](QA-P5.md). | Cek tiga grup, sakelar rincian, serta Void yang mengurangi Keluar dengan Masuk tetap. |
| 1117 · Patokan fisik, Selisih Hitung, Telat Input dan total | Sebagian | Tes domain 6.4 dan [QA-P5](QA-P5.md). Jalur 2: Awal 100 g, Opname 90 g, Faktur mundur +20 g → Telat Input −20 g, saldo 90 g. | Tiga angka utama ada dan kasus +5 −3 menghasilkan +2. Jumlah dokumen per barang yang dicontohkan keputusan 146 belum tampil. |
| 1118 · Saldo sama dengan jumlah perubahan buku untuk 10 barang | Ada dan berjalan | Uji REST jalur 2 atas 10 bahan fiktif setelah Opname, Faktur dan Terbuang. `p5_buku_stok.test.sql` dijalankan lagi sesudah transaksi audit. | 10 dari 10 cocok. Pemeriksaan seluruh saldo di jalur 2 juga lulus. |
| 1119 · Detail Stok, harga modal per satuan, pergerakan dan rujukan | Sebagian | `p5-ui.spec.ts`, [QA-P5](QA-P5.md), `daftar-stok/page.tsx`. Uji langsung mengonfirmasi tautan penyesuaian mengarah ke Faktur yang benar. | Stok Sekarang, harga semua satuan, dan Stok Setelah ada. Untuk penyesuaian Telat Input, baris hanya menampilkan tanggal patokan. Tanggal dokumen dan tanggal input pemicu belum ditampilkan, sesuai temuan perluasan keputusan 145–146. |
| 1120 · Opname 1 sak + 2 kg + 3 g, 27.003 g, rincian tersimpan, kosong = belum hitung | Ada dan berjalan | `p5-stok.spec.ts` dan hasil jalur 3 sebelumnya di [QA-P5](QA-P5.md); tes domain keputusan 133, tampilan draf/detail di `p5-ui.spec.ts`. | Audit jalur 2 menyimpan draf 1 sak + 2 kg + 3 g, membuka ulang dan memeriksa ketiga isian, lalu final. Saldo API 27.003 g. Baris kosong tercakup di QA P5. |
| 1121 · Terbuang minus ditolak per baris, draf boleh, Void Faktur minus ditolak | Ada dan berjalan | Tes domain skenario 67–69, `p4-pembelian.spec.ts`, [QA-P5](QA-P5.md). Uji langsung API jalur 2 mendapat `STOK_MINUS` dengan satu rincian barang dan saldo tetap 10 g. | Uji jalur 2 menyimpan pembuangan 80 g tanggal 23 Nov, lalu menolak pembuangan mundur 30 g tanggal 22 Nov walau saat itu tersedia 90 g. Foto 157 berlaku saat final dan draf boleh tanpa foto. |
| 1122 · Stok Terbuang mengurangi saldo dan bisa di-Void | Ada dan berjalan | Uji Terbuang lewat UI jalur 2, tes domain 70, `p5_foto_terbuang.test.sql`, [QA-P5](QA-P5.md). | Terbuang bertanggal sebelum patokan mendapat penyesuaian +5 g. Terbuang 80 g setelah patokan mengurangi saldo dari 90 menjadi 10 g. |
| 1123 · Peringatan Min dan pengiriman email stok | Sengaja ditunda | Keputusan 153 menunda email sampai setelah live. Uji langsung jalur 2 memperlihatkan Menipis saat saldo 90 g, Min 110 g, Monitor aktif. | Status dan filter ada. Email harian, interval 12 jam, alamat DEV dan syarat tanpa kirim saat normal mengikuti penundaan yang sama. |
| 1124 · Bidang Supplier terbatas, tanpa rekening | Ada dan berjalan | Skema `ck.supplier` di `20261126000200_ck_tabel.sql`, form Supplier, tampilan cetak PO, `_galat/sentry.ts`. | Skema dan form hanya memakai bidang Supplier yang ditentukan dan metadata internal. Konfigurasi galat membatasi bidang yang dikirim. Audit tidak memeriksa log penyedia jarak jauh. |
| 1128 · Pintu kode, peramban terkunci, Owner/Manager masuk | Ada dan berjalan | Keputusan 152, `undangan.test.sql`, `akses-peran-ck.spec.ts`, `masuk/akses.tsx`. | Penggantinya adalah sesi Google/undangan/peran. Sesi uji Owner dan Manager bisa membuka CK, non-CK ditolak. Login Google langsung belum diuji pada audit ini. |
| 1129 · HP dan tablet tanpa luapan halaman, ukuran tombol | Ada dan berjalan | `akses-peran-ck.spec.ts` mengukur daftar, form, dan detail pada 360, 768, dan 1280 px. | Tombol utama diuji ≥44 px pada 360 px. Tabel lebar punya area gulir tersendiri. Komponen sekunder mengikuti ukuran desain baru. |
| 1130 · Aturan UI, format angka, Kembali, pesan, kolom beku dan paging | Ada dan berjalan | `p3-data-induk.spec.ts`, `p4-pembelian.spec.ts`, `p5-ui.spec.ts`, [QA-P3](QA-P3.md), [QA-P5](QA-P5.md). | Dinilai dengan U1–U28, termasuk layar 360/768/1280, kolom beku, perataan harga, paging dan kembali dari detail. Ukuran lama 1364 px tidak menjadi matriks platform sekarang. |

## Penelusuran bagian 6.3–6.4 dan keputusan owner

Temuan di bawah menjelaskan hubungan lintas bagian dan tidak dihitung lagi sebagai butir bagian 7.

| Rujukan PRD | Status | Bukti dan catatan |
| --- | --- | --- |
| 1040–1046, 1053–1056 · Satuan dasar, konversi, saldo, batas minus, harga, riwayat dan status | Ada dan berjalan | `packages/domain/src/stock.ts`, `20261126000500_ck_dokumen.sql`, P3/P4/P5. Keputusan 66 dan 143 mengizinkan tiga satuan. Keputusan 89 menghapus Max. Aturan produksi, sub-resep, tanggal mulai produksi, BOM dan koreksi log ada di Fase 2. |
| 1065–1070 · Telat Input untuk Faktur, Terbuang, dan Void | Ada dan berjalan | Tes domain 6.4 mencakup keenam baris, termasuk Void atas dokumen yang semula tepat waktu atau telat dan pemindahan patokan. Uji langsung membuktikan Faktur −20 g dan Terbuang +5 g pada jalur 2. |
| 1071–1072 · Telat Input Penjualan dan Log Produksi | Sengaja ditunda | PRD menandai kedua skenario sebagai Fase 2. Tes domain menyatakan dua skenario dilewati sesuai fase. |
| 1078–1084 · Pengecualian Telat Input dan tanggal sama | Ada dan berjalan | Tes domain 6.4 menguji tanggal setelah patokan, dokumen sudah masuk sebelum opname, tanpa patokan, hari stok awal, draf dan tanggal sama. Tempat penelusuran di UI tercakup pada 1116, 1117 dan 1119. |
| 140–141 (1505–1506) · Kolom beku dan acuan desain | Ada dan berjalan | Cek tabel di P3/P4/P5 mengikuti ukuran SSN Platform. Acuan prototipe warisan diganti aturan tampilan platform dan U1–U28. |
| 142–143 (1507–1508) · Seleksi bahan dan satuan, SKU, Monitor | Ada dan berjalan | [QA-P3i](QA-P3i.md), [QA-P3](QA-P3.md), `impor_awal.test.sql`, dan pembandingan SQL P7v di 1096. Air Galon tersimpan dengan SKU yang sama dengan kode sistem. |
| 144–146 (1509–1511) · Patokan fisik, grup, jejak dan ringkasan | Sebagian | Hitungan dan rincian rekap ada. Bukti uji di 1117 dan 1119 mencatat ketidaklengkapan tanggal pemicu dan jumlah dokumen. |
| 145–146 (1510–1511) · Info Telat Input di popup Simpan Final | Belum ada | Uji langsung dua dokumen bertanggal 20 Nov terhadap opname 21 Nov. Kedua popup hanya menampilkan konfirmasi umum. `purchase-order/pembelian.tsx` dan `stok-opname/layar.tsx` berisi teks popup itu. Peringatan harga modal Faktur mundur setelah simpan tetap tersedia untuk skenario 66. |
| 147, 150, 152 (1512, 1515, 1517) · Pintu dan alur masuk | Ada dan berjalan | Cakupan audit memakai login Google/undangan serta menu CK pada platform baru. Aturan kode, Parameter, dan pengalihan setelah kode lama diganti. Pengujian akun uji mencakup pintu dan halaman langsung. |
| 148–149 (1513–1514) · Awal dari Opname, 28 Supplier impor, impor ulang | Ada dan berjalan | Uji langsung mencatat 100 g pertama sebagai Awal, lalu Opname berikutnya sebagai Selisih Hitung. [QA-P6k](QA-P6k.md) membuktikan 28 Supplier, `impor_awal.test.sql` membuktikan impor ulang, data telepon kosong hasil impor, dan kewajiban saat edit. |
| 151–152 (1516–1517) · Pindah menu dan pemuatan data di stack baru | Sebagian | [QA-P6k](QA-P6k.md) mengukur kunjungan ulang 101–124 ms. Enam layar masih 562–664 ms pada kunjungan pertama saat pengukuran P6k. PM menerima sementara untuk dinilai di HP asli pada langkah 17. Audit ini memakai bukti P6k dan tidak mengulang pengukuran. |
| 153 (1518) · Tunda email stok | Sengaja ditunda | Owner menulis penundaan sampai setelah live Fase 1. Peringatan Menipis tersedia di Daftar Stok. |
| 154–156 (1519–1521) · Aksi per status, batas 30 karakter, hapus Salin teks | Ada dan berjalan | SQL `p4_pembelian`, `p5_hapus_draf`, `p3_batas_nama` serta tes browser P3/P4/P5. Draft-only Hapus, final-only Void, cetak berdiri sendiri dan pengecualian panjang nama lama tercakup. |
| 157 (1522) · Satu foto per barang Terbuang | Ada dan berjalan | `p5_foto_terbuang.test.sql`, `p6k_terbuang.test.sql`, [QA-P5](QA-P5.md). Audit menyimpan final Terbuang dengan foto. Bucket privat, akses, foto yang dipertahankan di draf, dan pengecualian sistem diuji SQL. Kamera HP asli belum diuji. |
| 158 (1523) · Rincian per grup dan judul tabel | Ada dan berjalan | `p5-ui.spec.ts`, `daftar-stok/kolom.tsx`, [QA-P5](QA-P5.md). Sakelar menu, tanda di judul dan status kedua kontrol konsisten. |

## Skenario uji bagian 8 dan batas bukti

| Skenario | Hasil audit |
| --- | --- |
| 1, 4, 41 | Diganti mengikuti 152. Pengulangan migrasi serta akses Owner, Manager dan peran lain lulus lokal. |
| 3, 32 (1233, 1262) | **Sebagian.** Impor master lulus pada P7v, termasuk Air Galon dan pengecualian Makaroni Pedas, Basreng, dan Dimsum MBG. Pemeriksaan sumber menemukan satu bahan resep tak cocok, tetapi Catatan pemeriksaan dialog Fase 1 belum melaporkannya. Skenario 32 juga mencakup 16 nilai hasil awal produksi untuk Fase 2, yang belum diuji pada P7v. |
| 14, 74 | Lulus uji ukuran dan alur melalui tes yang dirujuk pada 1129 dan 1130. Ukuran diuji lewat emulasi browser. |
| 15, 61–66, 69, 72–73 | Lulus tes Pembelian, akses peran, SQL harga dan tes domain. Audit juga menyimpan Faktur langsung dari UI, menguji dua PO serentak dengan sesi berbeda dan menguji PDF A4. |
| 18–19, 67–68, 70–71 | Lulus menurut bukti P5, domain, dan uji audit jalur 2 pada 1117–1122. |
| 20, 25–26, 28 | Peringatan Menipis muncul di jalur 2. Pengiriman, alamat tujuan, dan uji konfigurasi email mengikuti penundaan 153. |

### Bukti pelaksanaan

- `pnpm typecheck`, `pnpm lint`, `pnpm test`, dan `SSN_JALUR=2 pnpm jalur build` lulus.
- `pnpm exec supabase test db` pada konfigurasi jalur 2 lulus 332 tes sebelum dan sesudah transaksi audit.
- `SSN_JALUR=2 pnpm test:e2e:cepat tests/p3-data-induk.spec.ts tests/p4-pembelian.spec.ts tests/p5-ui.spec.ts tests/akses-peran-ck.spec.ts` lulus 20 tes Chromium 360, termasuk variasi viewport 768 dan 1280 di tes akses.
- Dua tes P4 di Chromium 1280 lulus, termasuk ukuran PDF A4. [Tes pembelian](../../../tests/p4-pembelian.spec.ts)
- Uji langsung tambahan menggunakan browser Chromium 360 dan API Supabase jalur 2 dengan data fiktif berawalan `[C#2]`. Bukti rinci dicatat pada baris terkait. Tes P5 penuh memakai daftar port lama tanpa 60201. Audit memakai bukti terdahulu dan uji langsung sebagai pelengkap. [Tes UI P5](../../../tests/p5-ui.spec.ts) · [Tes alur P5](../../../tests/p5-stok.spec.ts)
- Audit tidak mengukur HP fisik, login Google langsung, pencetakan kertas, log penyedia jarak jauh atau kinerja di Staging. Impor sumber asli diuji ulang pada P7v di bawah. CI terbaru belum diperiksa.

### Verifikasi impor P7v

- Reset `ssn-ck-jalur-2` menghasilkan 0 bahan, 0 produk, dan 0 supplier. Dialog Impor sebagai Owner memeriksa kedua berkas sumber dalam 2.579 ms, lalu menyimpan dalam 923 ms. Dialog mencatat 202 dibuat, 0 diperbarui, dan 0 dilewati saat simpan. Angka tersebut hanya menghitung entri yang sudah lolos pemeriksaan sumber. Bahan Baku, Supplier, dan Daftar Stok terbuka sesudah simpan.
- SQL mencatat 122 bahan, 52 produk, dan 28 supplier. Pembandingan dengan sumber memastikan seluruh bahan punya ID, 74 SKU asli sesuai, dan 48 SKU kosong sama dengan kode bahan yang dibuat sistem. Air Galon punya satu baris dengan SKU sama dengan kode sistem berawalan `BHN-`.
- Pemeriksaan sumber mencatat 24 baris Item Lama dan 17 baris produk CK dilewati dari master bahan. SQL hanya berisi baris yang lolos. Satu nama Item Lama sama persis dengan nama aktif. SKU tersimpan cocok dengan baris aktif 65, sementara SKU baris lama 149 berbeda. Makaroni Pedas, Basreng, dan Dimsum MBG tidak ada di tabel produk. Ketiganya mewakili 19 baris produk usang di sumber.
- Bahan resep tak cocok adalah **Kulit sisa produksi Minyak Bawang**, ditemukan sekali pada `HPP Database!D173` dan tidak ada di master hasil impor. Temuan ini dicatat di audit sesuai PRD 289 dan keputusan 45. Catatan pemeriksaan dialog memakai parser yang memuat data induk dan mengecualikan rincian resep. Parser tidak menghasilkan catatan pencocokan bahan resep. Karena itu skenario 32 tetap **Sebagian**, sementara butir 1096 ditutup.
- Verifikasi dilakukan di lokal. Berkas mentah dan hasil kueri berisi data sumber tidak masuk commit.
