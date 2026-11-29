# Audit prototipe CK fase 2 terhadap PRD

Basis audit: commit **56792e3** (termasuk P9a, P9b, P9c, P9e, dan Beranda P9d). Telaah kode, fixture, hasil QA yang sudah tercatat, dan rancangan [skema fase 2](skema-fase2.md). Audit ini tidak membuka data sumber asli, tidak menjalankan ulang browser, dan tidak menyalakan Supabase. Rujukan pengujian berasal dari laporan atau spec yang disebut.

| Bagian | Ada di prototipe | Sebagian | Belum ada | Menunggu database | Sengaja ditunda | Total |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Keputusan 155–202 | 38 | 9 | 0 | 0 | 3 | 50 |
| Daftar penerimaan §7 fase 2 | 29 | 18 | 7 | 5 | 2 | 61 |
| Aturan stok §6.3–6.4 | 6 | 2 | 0 | 5 | 0 | 13 |
| Skenario §8 yang menyentuh fase 2 | 11 | 17 | 8 | 5 | 0 | 41 |
| **Total** | 84 | 46 | 15 | 15 | 5 | **165** |

Hitungan per baris audit, termasuk butir yang berulang antara bagian 7, skenario, dan keputusan. Rentang yang diuji bersama dihitung sekali. **Belum ada** juga mencatat ketentuan lama yang sudah diganti, dengan alasannya pada tiap baris. **Menunggu database** dipakai ketika layar atau alur contoh sudah ada tetapi bukti utamanya berupa mutasi, izin server, atau konsistensi lintas pengguna. **Sengaja ditunda** memerlukan keputusan tertulis.

## Lima celah prioritas sebelum uji Owner

Pembaruan P9i menutup celah 1, 3, dan 4 untuk peragaan prototipe. Cek browser tambahan dan batasnya tercatat di [QA-P9i](QA-P9i.md).

P9m menutup butir 1175 dan 1183 dengan contoh aktivasi Acuan dan filter Void Log. Pengelompokan 48 butir **Sebagian** sebelum perubahan dicatat di [DEV-P9m](DEV-P9m.md). Bukti kedua layar ada di [QA-P9m](QA-P9m.md).

| Risiko | Celah | Usulan perbaikan atau bukti yang perlu disiapkan | Ukuran |
| ---: | --- | --- | --- |
| 1 | **Pembeli Nota dan WA memakai master aktif** (186/192), ditutup di P9i. | Proteksi hapus untuk Pembeli yang sudah punya Nota menunggu integrasi. | Sedang |
| 2 | **Acuan, Rencana, dan Log memakai katalog terpisah** (§7:1142,1156,1159; 162/170). Aktivasi Acuan tidak bisa dibuktikan mengubah pilihan baru atau menjaga versi Log lama. | Pakai satu sumber resep aktif dalam alur contoh, salin identitas versi saat simpan, lalu peragakan versi baru dan Log lama berdampingan. | Besar |
| 3 | **Koreksi masak dan peringatan minus packing** (167/172; §7:1198–1201), ditutup di P9i. | Berat sebelum proses bisa diisi dan masak bisa dikoreksi untuk semua jenis produk. Jejak koreksi di buku stok menunggu integrasi. | Sedang |
| 4 | **Hasil sampingan dan rujukan Gagal QC** (163/171/194), ditutup di P9i. | Rincian contoh bisa dibuka dari Log dan kembali ke Log. Daftar Terbuang riil menunggu integrasi. | Sedang |
| 5 | **Daftar Stok belum punya kelompok induk/varian** (158/189). Owner belum bisa mengikuti hasil produksi dari induk ke saldo varian. | Sediakan peragaan kelompok dan tautan Detail Stok untuk induk/varian, lalu sambungkan mutasi riil saat integrasi. | Besar |

Di luar lima celah tersebut, impor P9c sudah membentuk 28 Draf dan 10 calon varian, tetapi 10 varian belum punya isi/komposisi. QA-P9c juga mencatat 13 hasil real awal dan 96 nama sumber dibanding patokan lama 16 dan 99. Bahan asli dan interpretasi selisih belum diverifikasi ulang pada audit ini.

## Cara membaca bukti

- Sumber aturan utama: [PRD](PRD.md), §7 dan §8 serta keputusan 155–202. Angka Gagal QC, status bertahap, akses harga, dan cetak memakai keputusan terbaru.
- Path layar pendek merujuk ke [folder Central Kitchen](../../../apps/web/app/central-kitchen/). Path Masuk dan gaya berada di `apps/web/app/`. Modul hitung berada di `packages/domain/src/`, spec di `tests/`, laporan QA/DEV di folder modul ini.
- Tampilan dinilai terhadap U1–U32 serta [antrean fase 2](../../brief/antrean-fase2-minor.md). Bukti terdahulu mencakup format angka, penguncian kolom, dialog, paging, identitas detail 16 px, dua kolom responsif, posisi Void/Hapus, dan konversi (lihat QA-P8a, QA-P8b, QA-P8c, QA-P8e2, QA-P8h1, QA-P9d). Cakupan visual seluruh kombinasi tema/peran/ukuran belum dibuktikan ulang. Tombol Buka faktur dan menu profil mengikuti P8c. Menu ⋯ pada dokumen yang punya ≥3 aksi tetap sesuai U17.

## Prioritas aturan saat sumber berbeda

- 163/174 memakai Sub Produk bersaldo sendiri dan memilih jenis secara eksplisit. Mode lama `Disimpan_Sebagai_Stok = Tidak` tidak dimodelkan dalam rancangan fase 2. Pastikan penerapan §6.3 ke produk lama dicatat ketika skema difinalkan.
- 167 mengganti Draf Log, Lanjutan harian, dan Packing dari stok terpisah. 169 mengganti larangan lihat HPP di 160/165 dan daftar uji lama. 171 mengganti median baseline dan QC olah. 170 memisahkan isi varian dari komposisi Acuan Packing. 175/177 memperbarui istilah.
- 182 mengizinkan Penjualan Final minus dengan peringatan. 185 mengganti Surat Jalan. 187 dan 199 memperbarui 183/73. 192 menghadirkan kembali Tindakan untuk cetak/WA setelah 156 menghapus salin teks. 198 mengubah metode WA laptop. 195/196 mengganti struktur cetak lama.
- Rancangan T1/T2 mencatat keputusan Owner untuk impor sebagai Draf dan tidak mengimpor riwayat lama. T3 menjaga prinsip Telat Input §6.4. Artefak Sheet v49 adalah sistem lama menurut stack sekarang.

## Keputusan 155–202

| Butir PRD | Layar | Status | Bukti | Catatan |
| --- | --- | --- | --- | --- |
| 155 · Nama baru/diubah ≤30, pengecualian impor awal | Acuan, Bahan Baku | Sebagian | acuan-produksi/page.tsx:64; QA-P9c; p3-data-induk.spec.ts | Form punya batas; penegakan nama produk fase 2 di database belum terbukti. |
| 156 · Salin teks PO dihapus | PO | Ada di prototipe | QA-P8h2; purchase-order/pembelian.tsx | Menu Tindakan kembali khusus cetak/WA lewat 192; salin teks tetap hilang. |
| 157 · Satu foto per barang Terbuang manual | Stok Terbuang | Ada di prototipe | QA-P5; p5-stok.spec.ts | Pengecualian dokumen sistem; foto QC Log diatur 194. |
| 158 · Rincian Daftar Stok per grup | Daftar Stok | Sebagian | daftar-stok/page.tsx:45,254,367; tampilan.tsx:226 | Sakelar dan kolom ada. Mutasi fase 2 belum memasok nilai nyata. |
| 159 · Beranda CK sesudah login | Masuk | Ada di prototipe | masuk/akses.tsx; akses.spec.ts | Tujuan awal pemegang akses CK; tautan langsung sah tetap dihormati. |
| 160 · Inventory, Owner, Manager mengisi Rencana dan Log | Produksi | Ada di prototipe | gaya/workspaces.ts; p8b-produksi.spec.ts | Batas HPP lama diganti 169. |
| 161 · PIC bebas ≤40; pencatat pengguna login | Rencana, Log | Ada di prototipe | rencana-produksi/form-rencana.tsx; log-produksi/page.tsx:26; QA-P9a3 | PIC berbeda dari pencatat. |
| 162 · Sumber Bahan/Produk; Acuan Baru membuat Produk + Draf | Acuan Produksi | Ada di prototipe | acuan-produksi/page.tsx:69–98; QA-P8a | Alur contoh lokal; hubungan katalog dengan Rencana/Log belum ada (lihat §7:1159). |
| 163 · Sub Produk punya stok; hasil sampingan opsional Rp0 | Acuan, Log | Ada di prototipe | QA-P9i; log-produksi/form-log.tsx; produksi/log.ts | Contoh Minyak Bawang menerima jumlah hasil sampingan, bermodal Rp0 di proyeksi stok. Label otomatis diganti 174. |
| 164 · Dagang = Bahan Baku bertanda jual, satu stok | Bahan Baku, Nota | Sebagian | penjualan-ke-outlet/contoh.ts:10–11; QA-P9c | Contoh layak jual ada; form Bahan Baku belum punya sakelar dan katalog Nota masih contoh. Belum ada bukti penonaktifan master duplikat. |
| 165 · Masak dan multi-packing, modal isi + bahan kemasan | Log | Sebagian | form-log.tsx:78,238; QA-P9a2 | Alur dan rumus terlihat; modal kemasan cetak mengambil modal Log, snapshot rata-rata stok saat packing belum dipakai. Packing dari stok terpisah dibatalkan 167. |
| 166 · Acuan Packing tersendiri; kebutuhan × batch; kartu resep | Acuan, Rencana, Log | Ada di prototipe | QA-P9a1; QA-P8h1; QA-P8g2 | Relasi packing per produk dipindah ke Acuan Produksi oleh 170. |
| 167 · Dimasak → Dipacking → Selesai; koreksi selisih | Log | Ada di prototipe | QA-P9i; QA-P9a2 | Koreksi masak untuk Produk dan Sub Produk sebelum Selesai, serta koreksi packing. Buku stok persisten menyusul. |
| 168 · Satu daftar Log, Hari ini dari Rencana | Log | Ada di prototipe | log-produksi/page.tsx:37–70; QA-P8b | Penjualan dipisah ke grupnya oleh 183/187. |
| 169 · Semua peran CK boleh lihat harga; Aktifkan/Acuan Baru terbatas | Acuan, Log | Ada di prototipe | acuan-produksi/page.tsx:31,171–183; QA-P8a | Hak lihat mengganti 160 dan 165; server baru belum diaudit. |
| 170 · Packing tanpa produk; komposisi per kemasan; nama varian | Acuan | Ada di prototipe | QA-P9a1; QA-P8e1 | Varian dibentuk pada contoh Acuan; katalog menu lain masih terpisah. |
| 171 · Waste standar + QC, toleransi/catatan, Terbuang, skala modal | Log | Ada di prototipe | QA-P9i; QA-P9a2; log-produksi/detail-qc.tsx | Rumus, status dan rincian dokumen otomatis dari Log tersedia. Rincian balik ke Log. Daftar Terbuang nyata menunggu integrasi. |
| 172 · Sesudah proses hanya bahan menyusut; stok ambil sebelum | Log | Ada di prototipe | QA-P9i; QA-P9a2 | Berat sebelum bisa dikoreksi dan memengaruhi stok/modal. Berat sesudah hanya untuk bahan menyusut. |
| 173 · Atur kategori; tolak hapus yang dipakai | Bahan Baku, Acuan | Ada di prototipe | QA-P8a; p3-data-induk.spec.ts | Alur kategori produk dan bahan tersedia; acuan memakai data contoh. |
| 174 · Jenis Produk/Sub Produk dan aturan kemasan | Acuan, Log | Ada di prototipe | QA-P9a1; QA-P8b | Sub Produk menyelesaikan Log tanpa packing. |
| 175 · Istilah belum dikemas | Log, Rencana, cetak | Ada di prototipe | QA-P8e2; QA-P8g2 | Label yang dipakai mengikuti keputusan 175. |
| 176 · Isian Terbuang karena gagal QC dan catatan | Log | Ada di prototipe | p8b-produksi.spec.ts:512–526; QA-P8g2 | Satuan mengikuti satuan dasar, termasuk pcs pada Wonton. |
| 177 · Label berat sebelum/sesudah diproses | Log, cetak | Ada di prototipe | log-produksi/form-log.tsx:231–239,290–307; QA-P8e2 | Koreksi berat sebelum ditangani di 172. |
| 178 · Hapus aman Acuan dan buang Draf | Acuan | Sebagian | acuan-produksi/page.tsx:123,218; QA-P8e1 | Contoh ada; lintas Rencana/Log/stok/jual perlu sumber penggunaan bersama. Inventarisasi peran §Skema. |
| 179 · Atur satuan kemasan; hapus hanya jika bebas | Acuan Packing | Ada di prototipe | QA-P8e1; acuan-packing/page.tsx | Popup dan validasi pemakaian contoh tersedia. |
| 180 · Hanya varian jual dan Bahan Baku layak jual | Atur Barang | Ada di prototipe | penjualan-ke-outlet/contoh.ts:21–26; QA-P9a3 | Kelayakan domain dan contoh ada. Sakelar master dicatat pada 164. |
| 181 · Draf → Final → Void, stok contoh kembali | Penjualan | Ada di prototipe | penjualan-ke-outlet/contoh.ts:89–103; p8c-prototipe.spec.ts | Buku stok riil menunggu integrasi; Dikirim/Diterima terpisah di bawah. |
| 181b · Dikirim/Diterima Outlet setelah modul Outlet | Penjualan | Sengaja ditunda | PRD 181 | Owner menunda sampai inventory Outlet. |
| 182 · Final saat minus dengan peringatan | Penjualan | Ada di prototipe | QA-P9a3; p8f-penjualan.spec.ts | Final −5 diuji; mengganti larangan lama. |
| 183 · Grup Penjualan dan menu Harga Produk | Navigasi, Harga Produk | Ada di prototipe | gaya/workspaces.ts; QA-P8h4 | Nama submenu disesuaikan 187, hak ubah disesuaikan 199. |
| 184 · Pembayaran belum dicatat | Penjualan | Sengaja ditunda | PRD 184; penjualan-ke-outlet/page.tsx | Owner menunda sampai ada kebutuhan. |
| 185 · Satu Nota berharganya, tanpa Surat Jalan | Cetak Penjualan | Ada di prototipe | penjualan-ke-outlet/cetak.tsx; p8f-penjualan.spec.ts | A4 dan harga terlihat. |
| 186 · Pembeli dari master aktif; blokir hapus jika dipakai | Pembeli, Nota | Sebagian | QA-P9i; data-pembeli/data.ts; penjualan-ke-outlet/page.tsx | Nota dan filter memakai master aktif. Nota lama tetap tampil. Proteksi penghapusan Pembeli yang dirujuk menunggu database Penjualan. |
| 187 · Nama Penjualan dan satu Harga Jual | Harga Produk, Nota | Ada di prototipe | harga-produk/page.tsx; QA-P8h4 | Perubahan per baris tunduk pada 199. |
| 188 · Kop Snara Food dan tanda tangan Nota | Cetak | Ada di prototipe | QA-P8h1; QA-P8h2; penjualan-ke-outlet/cetak.tsx | PO, Nota, Log, resep, Rencana, dan Acuan Packing memakai kop. |
| 189 · Kelompok varian di Harga, Atur Barang, Daftar Stok | Penjualan, Daftar Stok | Sebagian | QA-P8g3; daftar-stok/page.tsx:254–392 | Dua layar penjualan berkelompok; Daftar Stok belum punya kelompok baris dan tautan induk. |
| 190 · Filter Status ikon, hitungan, hapus | Daftar fase 1/2 | Sebagian | QA-P8h1; log-produksi/page.tsx:66; rencana-produksi/page.tsx | Menu utama memakai pola bersama; matriks semua menu dan keadaan filter belum diaudit visual. |
| 191 · Rencana packing, kebutuhan dan cetak | Rencana, Log | Ada di prototipe | QA-P8g2; QA-P9a3; p8b-produksi.spec.ts | Batas, bawaan ke Log, dan cetak per varian tersedia. |
| 192 · WA PO/Nota/Rencana, PDF, penerima | Dialog WA | Ada di prototipe | QA-P9i; QA-P8h2 | WA Nota memakai telepon master. Rencana kosong sesuai PRD dan 198 mengatur laptop. |
| 192b · WA Log dan kartu resep menyusul | Cetak | Sengaja ditunda | PRD 192 | Penundaan tertulis. |
| 193 · Daftar per item, tanpa gabung koma | Tabel/cetak | Sebagian | QA-P8g2; QA-P8h1; QA-P8g3 | Telaah membuktikan layar contoh terkait; cakupan setiap susunan tabel CK belum terverifikasi. Pengecualian kartu resep mengikuti 196. |
| 194 · 1–3 foto QC; kompres, tampil dan cetak jumlah | Log | Ada di prototipe | log-produksi/foto-qc.tsx; p8b-produksi.spec.ts:477–489,567 | Memori sesuai tahap prototipe; bucket privat menunggu integrasi. |
| 195 · Cetak resep cukup 1 batch | Acuan Produksi | Ada di prototipe | QA-P8h1; acuan-produksi/cetak.tsx | Contoh cetak teruji. |
| 196 · Cetak resep: satu varian per baris | Acuan Produksi | Ada di prototipe | QA-P8h1 | Rincian bahan packing berada di Acuan Packing. |
| 197 · Hapus di mode Ubah, cetak A4 tanpa harga | Acuan Packing | Ada di prototipe | QA-P8h1; acuan-packing/page.tsx:125,163 | Hapus dengan konfirmasi dan aturan pakai. |
| 198 · Laptop unduh + WA Web; HP menu bagikan | Dialog WA | Ada di prototipe | QA-P8h2; _bersama/dialog-kirim-wa.tsx | Tes simulasi tautan, unduh, nomor kosong/valid/tidak valid; aplikasi WA fisik belum diuji. |
| 199 · Harga master Owner; harga baris Owner/Manager | Harga Produk, Nota | Ada di prototipe | QA-P8h4; QA-P9a3 | Inventory melihat saja. Uji database fase 2 masih diperlukan. |
| 200 · Logout setelah 24 jam tidak aktif | Semua workspace | Ada di prototipe | QA-P9b; masuk/aktivitas-sesi.ts | Uji jam palsu dan antartab. |
| 201 · Target dan terlewat opname dari jadwal | Beranda | Ada di prototipe | central-kitchen/page.tsx:46–77; DEV-P9d; QA-P9d | Jadwal dan opname final berasal dari database. Riwayat untuk audit dihitung dari jadwal dan opname. |
| 202 · Papan tugas pagi dan ringkasan CK | Beranda | Ada di prototipe | central-kitchen/page.tsx:35–100; beranda/ringkasan.tsx; QA-P9d | P9d sudah di main. Produksi, penjualan, dan waste berlabel contoh; format kartu dan rentang grafik teruji. Tempat kartu audit tersedia. |

## Daftar penerimaan §7 fase 2

| Butir PRD | Layar | Status | Bukti | Catatan |
| --- | --- | --- | --- | --- |
| 1136 · Sheet v49, 10 tab, waktu dan pengulangan | Impor | Belum ada | CLAUDE.md; skema-fase2.md §2–4 | Artefak stack lama. Tidak relevan sebagai syarat prototipe Supabase. |
| 1137 · Impor 61 → 55 → 52 dan daftar pengecualian | Impor | Sebagian | QA-P9c §hasil | Laporan lokal sesuai hitungan antara, lalu 14 Dagang dilewati (164). Belum dimuat sebagai katalog UI. |
| 1138 · Bumbu Kuah Creamy Kerry tercatat | Impor | Sebagian | QA-P9c §keputusan | Ada di laporan parser untuk klasifikasi Owner. |
| 1139 · Pencocokan bahan, tanpa SKU, padanan, sub-resep | Impor | Sebagian | QA-P9c §hasil | 96 nama vs patokan 99; 0 bahan tak cocok, kulit sisa jadi usulan sampingan. Sebagian penunjuk jadi varian. |
| 1140 · Standar M dan hasil awal 16 produk | Impor | Sebagian | QA-P9c §hasil | 13 hasil real awal pada 28 Draf tersaring; data kosong dan selisih perlu ditinjau. |
| 1141 · Adonan 24.000 g dan 24.375 g; Excel menang bila terisi | Impor | Sebagian | QA-P9c; impor/resep.test.mjs | Parser dan koreksi ada; belum tampil di Acuan sebagai hasil impor. |
| 1142 · Versi 1 dan pilihan produksi layak | Acuan, Rencana, Log | Sebagian | skema-fase2.md T1; rencana-produksi/form-rencana.tsx:165; log-produksi/contoh.ts | Impor awal menjadi Draf sesuai keputusan T1; pemilih baru memakai katalog contoh. |
| 1143 · Harga Retail Online/Marketplace salinan offline | Impor | Belum ada | impor/resep.ts; harga-produk/page.tsx | Satu Harga Jual Outlet di 187; tidak ada alur retail/marketplace di prototipe. |
| 1144 · Impor 69 riwayat, lewati 45, baca tanggal teks | Impor | Sengaja ditunda | skema-fase2.md T2; keputusan 171 | Owner memutuskan riwayat lama tidak diimpor. |
| 1145 · Padanan riwayat, produk kosong dan Catatan | Impor | Sengaja ditunda | skema-fase2.md T2 | Ikut keputusan jangan impor riwayat lama. |
| 1146 · Impor dua kali hasil sama | Impor | Sebagian | QA-P9c §hasil | Ringkasan parser identik; transaksi impor database belum ada. |
| 1147 · Laporkan dua produk dalam satu baris | Impor | Sebagian | QA-P9c; impor/resep.test.mjs | Parser melaporkan; belum ada layar laporan impor resep. |
| 1148 · Produk dipilih dari daftar | Produksi, Nota | Ada di prototipe | log-produksi/form-log.tsx; rencana-produksi/form-rencana.tsx:165; penjualan-ke-outlet/page.tsx | Acuan Baru menjadi pengecualian tambah master menurut 162. |
| 1149 · Tab resep bebas dan salinan tidak diimpor | Impor | Sebagian | DEV-P9c; impor/resep.ts | Parser memakai lembar master yang dipilih; tidak ada alur browser. |
| 1150 · Modal standar cocok 3 hitungan Excel | Acuan | Sebagian | QA-P9a1; QA-P9c | Domain persis untuk fixture contoh. Rp0 dibanding tiga contoh Excel asli belum dibuktikan; satuan tampilan memakai 171. |
| 1151 · Modal aktual bergantung hasil real | Log | Ada di prototipe | log-produksi/form-log.tsx:78–80; QA-P9a2 | Modal turun bila hasil naik dengan biaya sama. |
| 1152 · Fungsi hitung tanpa Sheet | Domain | Ada di prototipe | QA-P9a1; QA-P9a2; QA-P9a3 | Fixture dan TypeScript murni tersedia. |
| 1153 · Baseline Real_Awal/Standar/Tren | Log | Belum ada | produksi/log.ts; keputusan 171 | Formula baseline diganti waste berdasarkan standar versi dan gagal QC. |
| 1154 · Selisih hasil positif | Log | Sebagian | log-produksi/form-log.tsx:100–103,374–385 | Hasil vs Standar dan kurang nol tersedia; tidak ada kolom selisih positif tersendiri. |
| 1155 · Label Waste dan Selisih Standar | Log | Sebagian | log-produksi/form-log.tsx:212–217,374–385 | Waste dan komponen kurang dipisah; selisih bertanda bukan metrik layar saat ini. |
| 1156 · Validasi tanggal/batch dan snapshot harga | Rencana | Sebagian | rencana-produksi/form-rencana.tsx:77–100; QA-P9a3 | Validasi ada; snapshot versi/harga lintas menu belum ada. |
| 1157 · Kartu Rencana, catatan wajib, standar nol | Log | Ada di prototipe | log-produksi/page.tsx; QA-P9a2; QA-P8b | Catatan mengikuti toleransi/QC 171/194; persentase standar nol kosong. |
| 1158 · Satu hasil real; timbang bahan menyusut | Log | Ada di prototipe | QA-P9i; QA-P8b | Satu hasil utama dan hasil sampingan opsional sesuai 163. Berat sebelum bisa dikoreksi. Berat sesudah hanya untuk bahan menyusut. |
| 1159 · Log/Rencana tetap pada versi resep awal | Acuan, Rencana, Log | Belum ada | log-produksi/sesi.ts:14–23; log-produksi/input-log.ts | Nomor versi contoh di katalog, tidak ada rekaman versi per transaksi atau hubungan ke aktivasi Acuan. |
| 1160 · Packing bertanggal sendiri, masak tetap | Log | Ada di prototipe | QA-P8b; QA-P9a2 | Model satu Log bertahap mengganti Lanjutan harian (167). |
| 1161 · Packing lintas Jumat–Senin | Log | Ada di prototipe | log-produksi/form-log.tsx:138–156; QA-P9a2 | Tanggal ≥ masak di Log yang sama; tidak ada daftar Lanjutan. |
| 1162 · Sub-resep ≤3 tingkat, siklus ditolak | Acuan | Ada di prototipe | QA-P9a1; produksi/acuan.ts | Validasi saat Aktifkan. |
| 1163 · HPP/margin tersembunyi; hasil hitung disimpan | Rencana, Log | Sebagian | QA-P9a2; PRD 169 | Larangan lihat telah diganti 169. Modal aktual terlihat; arsip modal/margin final belum dibuktikan. |
| 1167 · Inventory Draf; HPP tidak bocor | Acuan | Ada di prototipe | acuan-produksi/page.tsx:75,174; PRD 169 | Draf contoh tersedia. HPP boleh terlihat; aturan respons lama gugur. |
| 1168 · Modal standar per batch, satuan dan kemasan | Acuan | Ada di prototipe | QA-P9a1 | Skala per 100 g/ml atau pcs mengganti patokan per porsi. |
| 1169 · Aktifkan hanya Owner/Manager, uji server | Acuan | Menunggu database | acuan-produksi/page.tsx:31,75,176; skema-fase2.md §1,4 | Tombol dan penjaga peran ada; RPC belum tersedia di basis. |
| 1170 · Versi aktif tunggal, lama Diganti, berlaku sampai | Acuan | Ada di prototipe | QA-P9a1; acuan-produksi/page.tsx:85–98 | Perubahan versi lokal; constraint database menyusul. |
| 1171 · Aktif/Diganti baca saja; edit via Draf | Acuan | Ada di prototipe | QA-P8a; acuan-produksi/page.tsx:49–61 | Alur salin Draf ada. |
| 1172 · Alasan wajib saat Aktifkan | Acuan | Ada di prototipe | QA-P9a1; acuan-produksi/page.tsx | Contoh validasi ada. |
| 1173 · Harga versi dibekukan saat Aktifkan | Acuan | Sebagian | QA-P9a1 §Harga versi | Diganti memakai snapshot; versi yang masih Aktif mengikuti harga kini. Tafsir dengan skema perlu diluruskan. |
| 1174 · Tolak siklus/kedalaman >3 | Acuan | Ada di prototipe | QA-P9a1 | Domain dan alur Aktifkan. |
| 1175 · Peringatan hasil standar > real awal | Acuan | Ada di prototipe | QA-P9m; p9m-acuan-produksi.spec.ts | Contoh Bumbu Kencur memunculkan peringatan dan versi tetap berhasil diaktifkan. |
| 1176 · Susut informatif tanpa efek modal/stok | Log | Ada di prototipe | QA-P9a2; log-produksi/form-log.tsx:236,303 | Persentase susut = 100% dikurangi faktor bersih lama. |
| 1177 · Cari Acuan menurut bahan dan ringkasan | Acuan | Sebagian | acuan-produksi/page.tsx:25,141–142,189 | Cari ada; tabel memakai Nama/Jenis/Versi/Hasil/Draf. Ringkasan bahan lama perlu diputuskan bersama 193. |
| 1178 · Acuan Baru + master, unik, penjaga server | Acuan | Sebagian | acuan-produksi/page.tsx:64–98 | Alur tampak; constraint dan pengujian panggilan paksa belum tersedia. |
| 1179 · Pensil pakai satu Draf | Acuan | Ada di prototipe | QA-P9a1; acuan-produksi/page.tsx:55 | Contoh satu Draf; paralel di database tidak diuji. |
| 1183 · Daftar Log, filter, paging, Void tersembunyi | Log | Ada di prototipe | QA-P9m; p9m-log-produksi.spec.ts; QA-P8b | Void hanya tampil saat dipilih di filter Status, dengan aksi Lihat baca saja. Log yang masih berjalan mengikuti alur bertahap 167. |
| 1184 · Respons daftar tanpa biaya; tanpa Ekspor | Log | Ada di prototipe | log-produksi/page.tsx:56–71; PRD 169 | Tidak ada Ekspor pada daftar. Larangan HPP untuk peran CK diganti. |
| 1185 · Draf tanpa mutasi sampai Simpan | Log | Ada di prototipe | log-produksi/form-log.tsx:156–171; PRD 167 | Model Draf lama diganti simpan Dimasak; mutasi riil menunggu buku stok. |
| 1186 · Catatan divalidasi saat Simpan | Log | Ada di prototipe | log-produksi/form-log.tsx:129–155; QA-P9a2 | Validasi masak dan packing. |
| 1187 · Kartu hari ini masuk ke Log yang sama | Log | Ada di prototipe | log-produksi/page.tsx:37–49; QA-P8b | Label/status Draf diganti 167. |
| 1188 · Rencana banyak produk, batch PIC prioritas | Rencana | Ada di prototipe | rencana-produksi/form-rencana.tsx:125–171; QA-P8b | Simpan satu tanggal dengan banyak baris. |
| 1189 · Kunci hanya setelah Log tersimpan | Rencana, Log | Ada di prototipe | rencana-produksi/form-rencana.tsx:29; log-produksi/sesi.ts:81 | Dimasak sudah tersimpan; Void dikecualikan. |
| 1190 · Draf Log dengan isian minimum | Log | Belum ada | PRD 167; log-produksi/form-log.tsx:398–419 | Draf dihapus dari alur; packing masuk Log sama. |
| 1191 · Bahan tanpa harga ditolak; kemasan kosong | Acuan | Ada di prototipe | QA-P9a1; keputusan 174 | Nama bahan muncul; Produk wajib kemasan, hanya Sub Produk tanpa kemasan. |
| 1195 · Mulai stok dan batas tanggal mutasi | Log, kartu stok | Menunggu database | produksi/log.ts; QA-P9a2 | Fixture batas tanggal ada; prototipe saldo belum memakai setting cut-off. |
| 1196 · Catat pemakaian BOM × batch dengan ID Log | Log, kartu stok | Menunggu database | log-produksi/sesi.ts:86; QA-P9a2 | Saldo contoh dan mutasi domain ada; rujukan buku stok belum persisten. |
| 1197 · Void menambah baris kebalikan | Log, kartu stok | Menunggu database | QA-P9a2; log-produksi/sesi.ts:86–109 | Saldo contoh pulih; bukti baris historis memerlukan buku stok. |
| 1198 · Log stok kurang tetap simpan dan tampilkan angka | Log | Ada di prototipe | QA-P9i; QA-P9a2 | Masak dan packing boleh disimpan saat bahan kurang. Jumlah minus tampil sebelum konfirmasi packing. |
| 1199 · Induk memakai stok Sub Produk tanpa dobel bahan | Log | Ada di prototipe | log-produksi/contoh.ts; log-produksi/sesi.ts:86–109; QA-P9a2 | Contoh dan proyeksi satu tingkat. |
| 1200 · Mode tanpa stok sub-resep menelusuri bahan | Log | Belum ada | PRD 163,174; skema-fase2.md §2 | Skema menghapus sakelar; pastikan tafsir final §6.3 dicatat. |
| 1201 · Koreksi batch menambah selisih | Log | Sebagian | QA-P9i; QA-P9a2 | Masak Produk dan Sub Produk dapat dikoreksi. Mutasi selisih diuji sebagai fungsi domain dan diterapkan pada saldo contoh. Buku stok append-only menunggu database. |
| 1202 · Saldo sama dengan jumlah buku stok | Daftar Stok | Menunggu database | daftar-stok/page.tsx; skema-fase2.md §4 | Tampilan saldo ada; rekonsiliasi gabungan fase 2 perlu integrasi. |
| 1203 · Kolom Disimpan_Sebagai_Stok dan pembalikan Ya/Tidak | Impor, Log | Belum ada | skema-fase2.md §2; PRD 163/174 | Mode lama tidak dimodelkan sebagai sakelar. |
| 1207 · Final Terjual, Void berlawanan | Penjualan | Ada di prototipe | QA-P9a3; p8f-penjualan.spec.ts | Larangan minus diganti 182. Buku stok riil dicatat terpisah. |
| 1208 · QC otomatis Terbuang dan Void | Log | Ada di prototipe | QA-P9i; QA-P9a2 | Rincian Gagal QC tersedia di Log dan menautkan balik. Void ditunjukkan pada detail. Penyimpanan dokumen dan daftar Terbuang riil menunggu database. |

## Aturan stok §6.3–6.4

| Butir PRD | Layar | Status | Bukti | Catatan |
| --- | --- | --- | --- | --- |
| 1040 · Satuan simpan dasar | Stok dan Produksi | Ada di prototipe | AUDIT-FASE1 §6.3; QA-P9a2; QA-P9a3 | Data contoh dalam satuan dasar; varian punya satuan kemasan. |
| 1041–1043 · Konversi pemasok dan tingkatan | Pembelian, Stok | Ada di prototipe | QA-P4; QA-P5; p5-stok.spec.ts | Stok di satuan pakai. Preseden lama dua tingkat tidak membatasi isian satuan tambahan yang kini sudah diuji pada fase 1. |
| 1044 · Σ kartu dan patokan fisik | Daftar Stok | Menunggu database | AUDIT-FASE1:34; skema-fase2.md §4 | Buku fase 1 bekerja; mutasi Log/Penjualan belum terhubung. |
| 1045–1047 · Potong BOM saat Simpan, bisa koreksi, minus diizinkan, satu tingkat | Log | Ada di prototipe | QA-P9i; QA-P9a2 | Koreksi berat sebelum dan peringatan packing tersedia. Jalur Sub Produk satu tingkat. Pilihan lama Tidak ditinjau di 1200. |
| 1048–1049 · Log Sub Produk sendiri, baru dipakai induk | Rencana, Log | Ada di prototipe | log-produksi/contoh.ts; QA-P9a2 | Data contoh menghindari pemotongan ganda. |
| 1050–1052 · Cut-off, tanpa reservasi, koreksi append-only | Rencana, Log, Stok | Menunggu database | QA-P9a2; skema-fase2.md §4 | Sisa dan koreksi contoh ada. Pemutaran riwayat bukan bagian saldo contoh. |
| 1053–1055 · Modal bahan tertimbang, riwayat, sumber harga | Faktur, Acuan, Log | Sebagian | QA-P4; QA-P9a1; QA-P9a2 | Fase 1 nyata, fase 2 memisah dataset contoh. Modal stok hasil produksi mengikuti keputusan PM P9a. |
| 1056 · Status stok berdasar Min/Max | Daftar Stok | Sebagian | AUDIT-FASE1 §6.3; daftar-stok/page.tsx | Analisis fase 1 tersedia; aplikasi ke varian belum diuji. |
| 1057 · Waste produksi vs Terbuang | Log, Terbuang | Ada di prototipe | QA-P9i; QA-P9a2 | Domain dan layar membedakan kekurangan hasil dari Gagal QC. Rincian Terbuang sistem dapat dibuka dari Log. |
| 1065–1070 · Telat Input Faktur/Terbuang, Void, pindah patokan | Stok, Opname | Ada di prototipe | AUDIT-FASE1 §6.4 | Bukti fase 1. Tidak dihitung sebagai dukungan mutasi produksi. |
| 1071 · Penjualan mundur +10 pada tanggal opname | Stok, Penjualan | Menunggu database | daftar-stok/page.tsx:53,136; skema-fase2.md T3 | Kolom Telat Input sudah ada; skenario perlu buku stok fase 2. |
| 1072 · Log mundur bahan +300 dan produk −50 | Stok, Log | Menunggu database | daftar-stok/page.tsx:53,136; skema-fase2.md T3 | Per tahap Log, termasuk hasil dan QC, perlu uji setelah integrasi. |
| 1078–1084 · Pengecualian patokan dan tanggal sama | Stok, Opname | Menunggu database | AUDIT-FASE1 §6.4; skema-fase2.md T3 | Domain lama membuktikan pengecualian fase 1; perlu uji ulang dengan mutasi fase 2. |

## Skenario §8 yang menyentuh fase 2

| Butir PRD | Layar | Status | Bukti | Catatan |
| --- | --- | --- | --- | --- |
| 2 (1232) · Hitungan mandiri seperti Excel | Domain | Sebagian | QA-P9a1; QA-P9a2; QA-P9a3 | Formula berlaku teruji dengan fixture, angka workbook lama tidak diuji ulang. |
| 3 (1233) · Impor dan laporan dari berkas asli | Impor | Sebagian | QA-P9c; AUDIT-FASE1 §Gladi | Parser sudah diuji dengan sumber oleh P9c; sambungan Acuan masih belum ada. |
| 5 (1235) · Rencana 3 produk, batch, ID dan snapshot | Rencana | Sebagian | QA-P8b; QA-P9a3 | Baris dan kebutuhan ada. Snapshot dan identitas lintas pengguna belum diuji. |
| 6 (1236) · Waste kurang dan catatan wajib | Log | Ada di prototipe | QA-P9a2; p8b-produksi.spec.ts | Mengikuti 171/194, tanpa pilihan Sesuai resep lama. |
| 7 (1237) · Standar kosong tanpa galat | Log | Sebagian | QA-P9a2; log-produksi/form-log.tsx | Domain untuk standar 0; katalognya tetap memakai produk contoh berstandar. |
| 8 (1238) · Hasil di atas standar | Log | Ada di prototipe | QA-P9a2; form-log.tsx | Kekurangan nol; chip lama diganti penanda toleransi 171. |
| 9–10 (1239–1240) · Packing di hari lain, Jumat–Senin | Log | Ada di prototipe | QA-P8b; QA-P9a2 | Packing bertanggal dalam Log sama, sesuai 167. |
| 11 (1241) · Produk di luar rencana | Log | Ada di prototipe | log-produksi/page.tsx; p8b-produksi.spec.ts | Masuk Log langsung. Otomatis membuat Rencana Urgent tidak ditetapkan dalam alur baru. |
| 12 (1242) · Perubahan harga tidak mengubah Log lama | Log | Belum ada | log-produksi/input-log.ts; DEV-P9a2 | Snapshot historis aplikasi belum ada. |
| 13 (1243) · Dua pengguna simpan bersamaan, ID unik | Rencana | Menunggu database | log-produksi/sesi.ts:27–31; skema-fase2.md §3 | ID di contoh lokal. Uji paralel tunggu transaksi bersama database. |
| 14 (1244) · Responsif dan hak HPP | Produksi CK | Sebagian | QA-P8a; QA-P8b; QA-P8e2 | 360/1280 teruji per brief; ukuran 768 dan kepatuhan U1–U32 menyeluruh tidak diuji ulang. Visibilitas ikut 169. |
| 16–17 (1246–1247) · Buku stok dan pembalikan Void | Log | Menunggu database | QA-P9a2; skema-fase2.md §4 | Mutasi domain ada, buku stok persisten belum. |
| 21 (1251) · Minus bahan masak diizinkan | Log | Ada di prototipe | log-produksi/form-log.tsx:81–82,169–170; QA-P9a2 | Peringatan masak contoh; packing lihat §7:1198. |
| 22–23 (1252–1253) · Adonan lalu Wonton tanpa dobel potong | Log, Stok | Menunggu database | log-produksi/contoh.ts; QA-P9a2 | Pemakaian Sub Produk di contoh; pembandingan kartu stok menunggu integrasi. |
| 24 (1254) · Koreksi batch 2 → 3 | Log | Sebagian | QA-P9i; QA-P9a2 | Koreksi masak semua jenis sebelum Selesai. Fungsi selisih diuji, jejak buku stok persisten menyusul. |
| 27 (1257) · Balik sakelar Disimpan_Sebagai_Stok | Log | Belum ada | PRD 163/174; skema-fase2.md §2 | Sakelar tidak lagi ada menurut skema, lihat 1200. |
| 29 (1259) · Modal Bumbu Kencur dan selisih +875 | Acuan, Log | Sebagian | QA-P9a1; QA-P9a2 | Rumus baru teruji; angka persis Excel dan label +875 belum dibuktikan. |
| 30–31 (1260–1261) · Median baseline dan tanda waste lama | Log | Belum ada | PRD 171; produksi/log.ts | Baseline tidak dipakai. Waste contoh terbaru memakai standar dan QC. |
| 32 (1262) · Seleksi impor bahan/produk, jumlah, hasil real awal | Impor | Sebagian | AUDIT-FASE1 skenario 32; QA-P9c | Bahan fase 1 sudah diaudit; lihat 1139–1140 untuk selisih fase 2. |
| 33 (1263) · Pemilih Rencana/Log hanya produk layak | Rencana, Log | Ada di prototipe | rencana-produksi/form-rencana.tsx:165; log-produksi/contoh.ts | Contoh menyertakan Sub Produk sesuai 174; Dagang dan varian tidak tampil. |
| 34–35 (1264–1265) · Inventory Draf; Owner/Manager Aktifkan | Acuan | Sebagian | QA-P8a; QA-P9a1; PRD 169 | Alur peran ada. Uji RPC paksa belum bisa. HPP boleh terlihat. |
| 36 (1266) · Log lama tetap versi lama | Acuan, Log | Belum ada | log-produksi/sesi.ts:14–23 | Tidak ada ID versi tersimpan pada Log contoh. |
| 37 (1267) · Harga beku versi Aktif | Acuan | Sebagian | QA-P9a1 §Harga versi | Diganti memakai snapshot; Aktif memakai harga kini. |
| 38 (1268) · Siklus resep ditolak | Acuan | Ada di prototipe | QA-P9a1 | Teruji pada Aktifkan. |
| 39–40 (1269–1270) · Susut, hasil real, versi dan baseline | Log | Sebagian | QA-P9a2; form-log.tsx:194–206,294–307 | Susut 15% untuk faktor bersih 85%; baseline gugur, snapshot versi belum ada. |
| 42 (1272) · Perbarui Sheet v49 | Impor | Belum ada | CLAUDE.md; skema-fase2.md | Artefak stack lama, bukan syarat prototipe Supabase. |
| 43–44 (1273–1274) · Cut-off stok saat simpan/koreksi/Void | Log | Menunggu database | QA-P9a2; produksi/log.ts | Fungsi batas dan pembalikan diuji terpisah. Cek buku stok riil menunggu database. |
| 45 (1275) · Koreksi M Adonan, Excel menang | Impor | Sebagian | QA-P9c; impor/resep.test.mjs | Parser diuji; belum terhubung ke Acuan prototipe. |
| 46–47 (1276–1277) · Acuan Baru peran/unik dan aktivasi | Acuan | Sebagian | acuan-produksi/page.tsx:31,64–98; QA-P8a | Peran, unik dan versi terlihat; server belum diuji. |
| 48 (1278) · Pensil dua kali dan Log masih versi semula | Acuan, Log | Sebagian | QA-P9a1; log-produksi/sesi.ts | Satu Draf contoh; integrasi pemakaian versi belum ada. |
| 49 (1279) · Cari nama bahan dan ringkasan | Acuan | Sebagian | acuan-produksi/page.tsx:183–203 | Cari ada; ringkasan lama tidak tampil. Lihat 1177 dan 193. |
| 50–51 (1280–1281) · Draf Log dan median | Log | Belum ada | PRD 167,171 | Ketentuan lama diganti; Dimasak adalah simpan pertama. |
| 52 (1282) · Rentang tanggal, cari dan detail | Log | Ada di prototipe | log-produksi/page.tsx:43–71; QA-P8b | Detail aktif menampilkan tahap dan biaya sesuai 167/169; status selesai baca saja. |
| 53 (1283) · Mutasi sekali saat simpan | Log | Menunggu database | QA-P9a2; skema-fase2.md §4 | Draf lama gugur; idempotensi buku stok fase 2 perlu uji. |
| 54–56 (1284–1286) · Tiga kartu, Log sama per item Rencana | Rencana, Log | Sebagian | QA-P8b; log-produksi/page.tsx:37–49 | UI contoh dan pembaruan ID ada; constraint/idempotensi simpan bersama belum diuji. |
| 57–58 (1287–1288) · Aktifkan: harga dan kelengkapan resep | Acuan | Ada di prototipe | QA-P9a1; PRD 174 | Produk harus punya kemasan, pengecualian hanya Sub Produk. |
| 59 (1289) · Rencana terkunci setelah Log disimpan | Rencana | Ada di prototipe | QA-P8b; QA-P9a3 | Status Dimasak mengganti Tersimpan lama. |
| 60 (1290) · Simpan Draf Log isi minimal | Log | Belum ada | PRD 167 | Draf lama tidak ada. |
| 75 (1305) · Penjualan melebihi stok | Penjualan | Ada di prototipe | p8f-penjualan.spec.ts; PRD 182 | Final boleh setelah konfirmasi stok kurang. |
| 76–77 (1306–1307) · QC otomatis dan Void setelah koreksi | Log, Terbuang | Sebagian | QA-P9i; QA-P9a2 | Rincian dokumen QC bisa ditelusuri dua arah dari Log. Void dokumen saat koreksi diuji di domain. Daftar Terbuang dan stok riil belum terintegrasi. |
| 78 (1308) · QC olah lama membuang semua packing | Log | Belum ada | PRD 171; produksi/log.ts | QC pindah ke packing dan dicatat per jumlah gagal. |

## Masukan untuk skema database fase 2

| # | Dasar dan celah draf | Usulan untuk PM |
| --- | --- | --- |
| 1 | **Rencana per tanggal** (§3, keputusan 161/191). Draf menyatakan satu nomor per produk “mengikuti prototipe”, padahal daftar dan cetak memakai satu dokumen per tanggal berisi beberapa produk. | Definisikan kepala per tanggal dan baris produk atau view pengelompokan atomik, nomor cetak bersama, serta kunci unik tanggal dan produk/baris. Log merujuk baris. Tegaskan Void sebagian hanya membatalkan baris yang belum dimasak. |
| 2 | **Tahap packing** (§3, keputusan 167/171/176/194). Tanggal/PIC bercampur dengan varian. Berat terbuang dan catatan QC ditaruh pada Log, foto juga hanya menunjuk Log. | Pakai identitas kejadian packing yang stabil, walau tanggal berulang. Simpan tanggal, PIC, jumlah terbuang, catatan dan 1–3 foto per kejadian. Baris varian, dokumen QC, dan mutasi merujuk kejadian yang sama. |
| 3 | **Dokumen Gagal QC lintas barang** (§2–4, keputusan 157/171/194). Log bisa membuang varian dan hasil belum dikemas, sedangkan pola Terbuang manual memakai bukti per barang. | Tegaskan jenis barang, pengecualian validator foto manual untuk dokumen otomatis dengan foto QC tervalidasi, hak lihat foto privat, rujukan tahap, serta koreksi tanggal/jumlah dan Void atomik. |
| 4 | **Harga Acuan dan snapshot packing** (§3–4, §7:1173 dan P9a2). Draf mencatat harga beku versi. Predikat pembacaan Aktif vs Diganti belum jelas. Snapshot packing hanya mencatat modal per kemasan. | Putuskan kapan Aktif mengikuti harga kini dan kapan snapshot aktivasi dipakai. Rekam harga rata-rata stok belum dikemas, komposisi, dan harga bahan packing tiap tahap agar koreksi bisa membalik nilai lama. |
| 5 | **Sumber hasil sampingan** (§3, keputusan 163/174). Hasil sampingan tanpa resep jelas di kepala, tetapi aturan baris mengharuskan semua sumber produk punya versi Aktif. | Tambah pengecualian sumber hasil sampingan yang valid dengan modal Rp0. Simpan identitas dan kuantitas sampingan yang dipakai Log serta larang masuk pemilih Rencana. |
| 6 | **Simpanan impor resep** (T1, §7:1137–1149 dan keputusan 155/162/174). T1 memilih Draf, sementara RPC impor, bidang kosong, identitas pengulangan dan hasil real awal belum dirinci. | Tambah hasil real awal, validasi bidang opsional, dan RPC impor dengan pencocokan SKU/padanan serta kunci upsert. Tetapkan laporan baris dilewati, Draf perlu tinjau, dan data antara untuk varian tanpa isi/komposisi. |
| 7 | **Pembeli, histori, dan WA** (§3–4, keputusan 186/192/198). Draf punya ID Pembeli, tetapi filter Aktif dan proteksi hapus belum ditulis. | Jabarkan FK pembatas hapus, aturan pilihan Aktif pada Nota baru, perilaku Nota lama saat Pembeli nonaktif, dan sumber/snapshot nama serta telepon untuk cetak dan WA. |
| 8 | **Hak Inventory dan snapshot Nota** (§1 dan §3, keputusan 199). §1 membandingkan harga terhadap master, §3 memakai snapshot. Draf juga mengizinkan Inventory ubah Packing, sedangkan prototipe membatasi Owner/Manager. | Tegaskan harga acuan server saat Simpan/Final, penanganan pembaruan master dan override sah dari Manager, serta integritas metadata audit. Selaraskan matriks Packing sebelum membuka RPC. |
| 9 | **Cut-off dan Telat Input** (T3/T5, §6.3–6.4). T3 menyebut perluasan fungsi, tetapi belum menyatakan kontrak cut-off dan urutan replay untuk koreksi/Void per tahap. | Tetapkan sumber Tanggal_Mulai_Stok, waktu simpan per mutasi, patokan opname bagi Log/packing/QC/Penjualan, dan pembalikan patokan saat Void. Tambah uji tanggal sama dan dokumen sebelum cut-off. |
| 10 | **View fase 2 dan Beranda** (§5, keputusan 158/189/201/202). Draf menyebut kelompok stok, belum menyebut kontrak pembacaan per tahap dan penggantian metrik contoh Beranda P9d. | Pastikan induk punya kunci Detail Stok, varian punya saldo, kolom fase 2 dan histori. Perluas `ck_beranda()` dengan ID master, produksi, penjualan, waste, dan kebutuhan aktual sambil memakai jadwal/opname yang sudah ada. |

Integrasi, penegakan hak server, rekonsiliasi, dan migrasi tidak dijalankan pada audit ini.
