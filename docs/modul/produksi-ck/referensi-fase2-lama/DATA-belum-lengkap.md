# Data belum lengkap di `CK Stock (4).xlsx` (untuk modul Produksi CK)

> Dicek 12 Nov 2026 dari berkas di `data-sumber/CK Stock (4).xlsx`, diperbarui 15 Nov 2026. Produk aktif (`CK-`, bukan Old/Riset): **55**; yang **diimpor 52** karena CK-Makaroni Pedas, CK-Basreng, dan CK-Dimsum MBG dikecualikan (data usang, keputusan owner 15 Nov 2026).
> Tugas owner: lengkapi di Excel (atau bilang kalau dibiarkan kosong). Impor ke sheet baru melaporkan butir yang masih kosong dan tidak menebak nilainya.
> Min/Max Stock sengaja tidak dicatat di sini (nilai di Excel usang; diisi ulang di Tahap 2).

## A. Produk dengan kolom kosong (HPP Database)

| Produk | Yang kosong | Dampak |
|--------|-------------|--------|
| CK-Adonan Wonton | **Hasil Produksi (kolom M)** | **PENGHALANG.** Adonan Wonton harus bisa diproduksi sebagai batch tersendiri lalu stoknya dipakai CK-Wonton; tanpa angka hasil per batch, batch-nya tidak bisa dicatat. **Hasil real sudah ada**: 24.375 g (catatan "Total Produksi", kolom AC baris 75). Kolom M harus diisi **di bawah** angka itu, mengikuti kebiasaan owner membulatkan ke bawah. Kandidat: **24.000 g** (penyangga 1,5%, sama dengan Wonton: 1.600 dari 1.625). Angka finalnya ditentukan owner atau tim CK |

> **Koreksi 15 Nov 2026.** Versi sebelumnya menyarankan mengetik 24.375 ke kolom M. **Itu salah**: 24.375 adalah hasil real (AC), sedangkan M adalah hasil yang dibulatkan ke bawah. Mengetik angka real ke M menghilangkan penyangga.
>
> CK-Makaroni Pedas, CK-Basreng, dan CK-Dimsum MBG **dihapus dari daftar ini**: tidak diimpor karena data usang.

## B. Bahan di resep yang dulu ditulis "tidak ditemukan di Stock Master-CK" — DIKOREKSI 15 Nov 2026

**Label lama keliru.** Owner benar: Air Galon **ada** di Stock Master-CK (baris 19). Dari **99 bahan unik** yang dipakai resep produk aktif:

| Kelompok | Jumlah | Keadaan | Perlu keputusan owner? |
|----------|--------|---------|------------------------|
| Persis sama dan ber-SKU | 63 | beres | Tidak |
| **Ada di Stock Master tetapi kolom SKU kosong** | **23** | daftar di bawah. Sistem memberi `ID_Bahan` sendiri, jadi SKU kosong bukan masalah | Tidak |
| Beda huruf besar atau spasi saja (CK-Cabe rawit, CK-Minyak Wijen, CK-Tepung tapioka) | 3 | cocok otomatis setelah nama dinormalkan | Tidak |
| Baris "Liat Resep X diatas" | 9 | bukan bahan; menjadi baris sub-resep (lihat bagian D) | Tidak |
| **Benar-benar tidak ada** | **1** | "Kulit sisa produksi Minyak Bawang", dipakai CK-Kulit Ayam Krispi. Ini **hasil sampingan** produksi Minyak Bawang, bukan bahan beli | **Ya**: dijadikan bahan baru, atau dicatat sebagai hasil sampingan (fase 2) |

23 + 1 = **24**, jadi angka "24 nama" di versi lama sebenarnya **benar**; yang keliru adalah kalimat "tidak ada di Stock Master".
Penyebabnya: Stock Master punya **163** baris bernama tetapi hanya **110** yang ber-SKU, dan pemeriksaan lama hanya melihat yang ber-SKU.

**Bahan tanpa SKU yang dipakai resep (23).** Tidak wajib diisi. Isi SKU kalau Anda ingin, tetapi sistem tidak memerlukannya.

| Nama di Stock Master | Baris di tab `Stock Master-CK` |
|----------------------|--------------------------------|
| Air Galon | 19 |
| CK-Aluminium Foil Tray-Ekonomis | 129 |
| CK-Cheese Quickmelt Balok-Prochiz | 119 |
| CK-Cuka | 122 |
| CK-Kulit Lumpia | 113 |
| CK-M100ft | 75 |
| CK-Mamayo Mentaiku 600g | 69 |
| CK-Plastik Buram 11x23 (1/2kg) | 94 |
| CK-Plastik Buram 14x28 (1kg) | 95 |
| CK-Plastik Buram 18x30 | 96 |
| CK-Plastik PE 15x27 | 88 |
| CK-Plastik PE 6x20 | 86 |
| CK-Plastik Vacum 6x13cm | 90 |
| CK-Rumput Laut Kering | 114 |
| CK-Sereh | 25 |
| CK-Teh Tjap Solo | 136 |
| CK-Tepung Maizena | 121 |
| CK-Tepung Terigu | 47 |
| CK-Tulang Rangu | 43 |
| CK-WBS500 | 76 |
| CK_Cup Sablon16oz | 107 |
| CK_Cup Sablon22oz | 108 |
| Saos Bangkok-Indofood-1kg | 120 |

## C. Harga channel: Marketplace dan Online masih salinan Retail Offline
Owner: ada **5 channel** (Outlet, Retail Online, Retail Offline, Marketplace, **Horeka**) — keputusan owner 12 Nov 2026. Di Excel saat ini:

- **Harga Outlet**: 52 produk, terisi.
- **Harga Retail Offline**: 20 produk (kolom Harga Beli Putus, Harga Titip Jual, Harga ke Customer).
- **Harga Retail Online**: 20 produk (kolom Harga Grosir, Harga Eceran, Harga ke Customer). **Angkanya sama persis dengan Retail Offline** (Grosir = Beli Putus, Eceran = Titip Jual) untuk 20 dari 20 produk.
- **Harga Marketplace (NeedUpdate)**: 20 produk, memakai kolom yang sama dengan Retail Offline dan **angkanya sama persis** untuk 20 dari 20 produk. Nama tabnya sendiri "NeedUpdate".
- Tab **Harga FnB** (13 produk, Harga Grosir dan Eceran) = channel ke-5, **Horeka** (keputusan owner 12 Nov 2026). Dipakai.
- Harga Marketplace sebenarnya ada di file terpisah `Marketplace Stock.xlsx` (53 SKU per varian); lihat usulan di `docs/modul/produksi-ck/PRD.md` bagian 10.

**Keputusan owner 15 Nov 2026: dibiarkan apa adanya.** Harga Retail Online dan Marketplace tetap diimpor persis seperti di Excel (salinan Retail Offline), dan tiap barisnya diberi `Sumber = Salinan Retail Offline, belum diperbarui` supaya tidak disangka harga asli. Pengaturan harga yang menggantikannya menyusul, belum dirinci.

## D. Baris resep turunan ("Liat Resep X diatas"): 14 produk
**Daftar di bawah dikonfirmasi benar oleh owner (15 Nov 2026).** Sembilan penunjuk berbeda ("Liat Resep ADONAN WONTON diatas", "Liat Resep BAKSO AYAM diatas", dan seterusnya) menjadi baris sub-resep. Tetap dicocokkan satu per satu saat impor.

Owner sudah setuju: bila resep utama berubah, HPP resep turunan ikut berubah. Di Excel baris ini merujuk ke sel yang berbeda-beda (sebagian ke total resep utama, sebagian ke satu baris saja), jadi **tiap baris dicocokkan dengan owner** sebelum diimpor:

| Produk turunan | Merujuk ke resep utama |
|----------------|-----------------------|
| CK-Minyak Bawang 150ml, 250ml | Minyak Bawang |
| CK-Chili Oil Dimsum 10ml, 250ml, 300ml | Chili Oil |
| CK-Wonton | Adonan Wonton |
| CK-Wonton 10pcs | Wonton |
| CK-Dimsum 10pcs | Dimsum |
| CK-Dimsum Goreng Keju | Adonan Wonton (tanpa daun Pre) |
| CK-Dimsum Goreng Keju 4pcs | Dimsum Goreng Keju |
| CK-Bakso Keju, CK-Tahu Bakso | Bakso Ayam |
| CK-Saos Mentai 70g, 250g | Saos Mentai |

## E. Riwayat tab "Produksi Harian" (bukan data kosong, untuk keputusan)
Tab ini sudah dipakai sebagai laporan produksi harian manual: 114 baris, 69 di antaranya sudah punya Hasil Aktual, tanggal 26 Sep sampai 7 Nov 2026 (sebagian tanggal berupa teks, mis. "01-okt-2026"). Keputusan owner 12 Nov 2026: **diimpor** sebagai riwayat Log_Produksi. Baris tanpa Hasil Aktual (45 baris) dilewati dan dilaporkan.

## F. `Marketplace Stock.xlsx` (tab List Item, 53 SKU): data kosong
Dilewati dulu oleh owner (12 Nov 2026). Impor melewati SKU berikut dan melaporkannya; lengkapi bila nanti dibutuhkan.

| SKU | Produk / varian | Yang kosong |
|-----|-----------------|-------------|
| SN-0029 | CK-Wonton | Harga After Diskon, Min Pembelian, Jenis Packing |
| SN-0047 | Mie Ayam 1kg | Min Pembelian |
| SN-0048 | Mie Ayam 500g | Min Pembelian |

## G. Data yang dibutuhkan fase 2 (stok CK, pengganti Majoo)

Ditambahkan 13 Nov 2026 setelah owner memutuskan SSN menggantikan fungsi stok Majoo untuk CK.
Semua ini **belum ada** dan harus disiapkan owner sebelum fase 2 bisa dipakai.

| Yang dibutuhkan | Keadaan sekarang | Catatan |
|-----------------|------------------|---------|
| **Stok awal tiap bahan** | belum ada | Diambil dari hasil Stok Opname terakhir di Majoo, diekspor sekali sebelum langganan dimatikan |
| **Daftar pemasok** | hanya kolom `Supplier` berupa teks di `Stock Master-CK` | Diekspor dari Daftar Pemasok Majoo (kode, nama, kontak, kota) |
| **Satuan beli dan isi per satuan beli** | `Satuan #1`/`#2`/`#3` terisi di 107 dari 163 bahan untuk tingkat kedua, 19 untuk tingkat ketiga; `Isi per Pack` ada di tab `Price List` | Perlu dipastikan satu angka konversi per bahan: 1 sak = berapa gram |
| **`Min_Stock`** | terisi di **25 dari 163** bahan, dan nilainya usang | Owner mengisi ulang. Tanpa ini peringatan stok menipis tidak jalan |
| **`Max_Stock`** | hampir semua kosong | Boleh dikosongkan; hanya dipakai untuk menandai stok berlebih |
| **`Frekuensi_Opname`** | terisi di **3 dari 163** bahan ("Setiap Hari", "Selasa, Sabtu", "Rabu, Minggu") | Tanpa ini opname harus menghitung 110 bahan tiap kali |

## H. Catatan koreksi angka (13 Nov 2026, dikoreksi lagi 15 Nov 2026)

Berkas `CK Stock (4).xlsx` dibuka langsung dan dihitung ulang. Catatan 13 Nov mengatakan dua angka lama
"tidak bisa direproduksi". **Itu ikut keliru**: angka lama dan angka baru memakai **penyebut berbeda**.

| Hal | Angka lama | Hitungan | Penjelasan |
|-----|-----------|----------|------------|
| Bahan resep tak ditemukan (bagian B) | 24 | **24** (23 + 1) bila dihitung untuk resep produk aktif | Benar. Yang keliru hanya labelnya: 23 di antaranya ada di master tanpa SKU |
| Dibanding semua nama termasuk Old/Riset | — | 17 | Penyebut berbeda (semua baris resep) |
| Dibanding yang ber-SKU saja termasuk Old/Riset | — | 42 | Penyebut berbeda |
| Bahan berharga HPP, **hanya ber-SKU** | 92 | **91** (lebih dari 0) | Hampir sama; selisih 1 kemungkinan satu sel berisi nol |
| Bahan berharga HPP, **semua 163 baris** | — | **140** (lebih dari 0); 142 bila sel berisi nol ikut dihitung | Penyebut berbeda |

Akar semuanya sama: **53 dari 163 baris Stock Master tidak punya SKU**. Karena itu sistem baru memberi
`ID_Bahan` sendiri dan menjadikan SKU atribut opsional. Impor tetap **melaporkan daftarnya**, dan angka
di atas **tidak dipakai sebagai kriteria uji**.

Satu temuan baru: produk **"Bumbu Kuah Creamy Kerry"** di `HPP Database` **tidak** berawalan `CK-`.
Kalau impor menyaring dengan awalan `CK-`, produk ini hilang tanpa suara. Owner perlu memastikan
apakah ini produk aktif.

## I. Tabel padanan nama riwayat (tugas owner, ±25 baris)

Ditambahkan 14 Nov 2026. Tab `Produksi Harian` dibuka langsung: kolom "Nama Produk" ternyata **teks
bebas**, bukan nama produk. Dari 114 baris, hanya **3** memakai nama resmi (CK-Bumbu Kencur dan dua
Premix). Owner mengakui ini kelemahan Sheet — tim CK menulis tanpa aturan baku.

Keputusan owner: **opsi A**. Owner mengisi tabel padanan sekali, lalu impor memakainya. Impor
mengupas awalan "bikin"/"packing" dan akhiran "<N> resep" dulu, jadi yang perlu dipadankan hanya
nama intinya — sekitar 25, bukan 114.

Isi kolom kanan dengan `ID_Produk` resmi. Daftar di bawah diambil dari teks yang sungguh dipakai
tim CK, diurutkan dari yang paling sering:

| Teks yang dipakai tim | Berapa kali | ID_Produk resmi (diisi owner) |
|-----------------------|-------------|-------------------------------|
| premix favorit | 8 | |
| dimsum | 12 | |
| bumbu otentik sunda | 11 | |
| premix otentik sunda | 10 | |
| bakso | 8 | |
| jamur salju | 5 | |
| sambal | 5 | |
| minyak bawang | 5 | |
| cilok | 7 | |
| bakso keju | 4 | |
| chili oil dimsum | 5 | |
| wonton | 5 | |
| bumbu seblak | 3 | |
| bumbu | 4 | |
| tulang | 2 | |
| bakso ayam | 2 | |
| chili oil mie | 2 | |
| chili mie | 1 | |
| dimsum goreng | 2 | |
| bumbu kuning | 1 | |
| ayam tabur | 1 | |
| mentai | 1 | |

Catatan penanganan:

- **"bikin bakso ayam dan keju"** memuat **dua produk dalam satu baris**. Tidak dipecah otomatis;
  dilaporkan untuk dipisah manual atau dibiarkan tanpa `ID_Produk`.
- **"bikin dimsu 10 resep"** salah ketik. Masukkan sebagai padanan terpisah bila ingin ikut terbaca.
- Teks yang tidak ada padanannya **tetap diimpor** dengan `ID_Produk` kosong dan teks aslinya
  tersimpan di kolom `Catatan`, lalu dilaporkan. Jadi mengisi tabel ini bisa dicicil.
- Angka "<N> resep" di dalam teks **tidak dipakai**; jumlah batch diambil dari kolom `Jumlah_Batch`.
  Bila keduanya pernah berbeda, impor melaporkannya.

## J. Hasil produksi per produk (15 Nov 2026)

Kolom **M** = hasil standar (dibulatkan ke bawah). Catatan di kolom **AB sampai AD** = hasil real
("Total Produksi" untuk produk gram/ml, "Hasil Total" untuk produk pcs). Dibandingkan dalam
**satuan yang sama**. Dari **52 produk yang diimpor**:

| Kelompok | Jumlah | Tindakan owner |
|----------|--------|----------------|
| M dan hasil real lengkap | 16 | Tidak ada |
| **M kosong** | 1 | **Isi M untuk CK-Adonan Wonton** (bagian A). Penghalang |
| Diproduksi, M ada, **hasil real belum ada** | 6 | Tidak wajib. Sistem memakai M sebagai pembanding sampai ada 3 batch |
| **Kemasan ulang** (meminjam M dari induk) | 10 | Tidak ada; dikonfirmasi sebagai turunan (bagian D) |
| **Perlu klasifikasi `Jenis_Produk`** | 19 | **Isi kolom kanan di bawah** |

### J1. Lengkap (16)

| Produk | M (standar) | Hasil real | Satuan | Penyangga |
|--------|-------------|------------|--------|-----------|
| CK-Cilok | 280 | 312,5 | pcs | 10,4% |
| CK-Sambal Seblak | 40.000 | 44.500 | gram | 10,1% |
| CK-Premix Seblak Favorit Ngambek | 4.500 | 4.750 | gram | 5,3% |
| CK-Dimsum | 1.025 | 1.075 | pcs | 4,7% |
| CK-Bumbu Kencur | 25.000 | 25.875 | gram | 3,4% |
| CK-Chili Oil Dimsum | 3.500 | 3.600 | gram | 2,8% |
| CK-Tahu Cirawang | 280 | 287,5 | pcs | 2,6% |
| CK-Wonton | 1.600 | 1.625 | pcs | 1,5% |
| CK-Dimsum Goreng Keju | 800 | 812,5 | pcs | 1,5% |
| CK-Saos Mentai | 800 | 811 | gram | 1,4% |
| CK-Bakso Keju | 460 | 466,7 | pcs | 1,4% |
| CK-Premix Seblak Otentik Sunda | 4.250 | 4.250 | gram | 0% |
| CK-Minyak Bawang | 4.500 | 4.500 | gram | 0% |
| CK-Bakso Ayam | 2.000 | 2.000 | pcs | 0% |
| CK-Tahu Bakso | 1.750 | 1.750 | pcs | 0% |
| CK-Kulit Ayam Krispi | 60 | 60 | pcs | 0% |

Dari 16 produk ini, **11** punya M di bawah hasil real, **5** sama, dan **tidak ada** yang M-nya
melebihi hasil real. Itu sesuai penjelasan owner bahwa M sengaja dibulatkan ke bawah.

### J2. Diproduksi, hasil real belum ada (6)

CK-Bumbu Kuning (blok catatan ada tetapi kosong dan menampilkan `#DIV/0!`; catatan: "sebagian ada
yang diambil untuk masak tulang ayam") · CK-Chili Oil Mie · CK-Ayam Tabur · CK-Tulangan Ayam ·
CK-Saus Bangkok · CK-Jamur Salju.

Sebagian mungkin bisa diisi dari riwayat `Produksi Harian` setelah tabel padanan (bagian I) terisi
(jamur salju tercatat 5 kali, chili oil mie dan ayam tabur masing-masing sekali). Tidak wajib.

### J3. Kemasan ulang (10), meminjam M dari induk

| Produk | Induk |
|--------|-------|
| CK-Minyak Bawang 150ml, 250ml | CK-Minyak Bawang |
| CK-Chili Oil Dimsum 10ml, 250ml, 300ml | CK-Chili Oil Dimsum |
| CK-Wonton 10pcs | CK-Wonton |
| CK-Dimsum 10pcs | CK-Dimsum |
| CK-Dimsum Goreng Keju 4pcs | CK-Dimsum Goreng Keju |
| CK-Saos Mentai 70g, 250g | CK-Saos Mentai |

### J4. Perlu klasifikasi `Jenis_Produk` (19) — tugas owner

Isi dengan **Produksi** (CK mengolahnya), **Dagang** (dibeli lalu dijual atau dipakai apa adanya), atau
**Kemasan_Ulang**. Selama kosong, produk **tidak muncul** di pilihan Rencana dan Log.

16 produk ber-M = 1 (pola satu unit, kemungkinan barang dagang; ini **tebakan dari polanya**):

| Produk | Jenis_Produk (diisi owner) |
|--------|----------------------------|
| CK-Ceker | |
| CK-Mie keriting-Lombok Merah | |
| CK-Mie Telur-3 Ayam | |
| CK-Bubuk Macha-Zenlatte-22g | |
| CK-Bubuk Thai Tea-Zenlatte-22g | |
| CK-Aluminium Foil Tray Super | |
| CK-Aluminium Foil Tray Ekonomis | |
| CK-MSG-Sasa | |
| CK-Squash Melon | |
| CK-Squash Cocopandan | |
| CK-Squash Orange | |
| CK-Sirup Lemon-Marjan | |
| CK-Teh Tarik-Bonteh-25g | |
| CK-Cup Sablon 22oz | |
| CK-Cup Sablon 16oz | |
| CK-Bubuk Teh *(punya resep: memakai CK-Teh Tjap Solo, mungkin diproduksi)* | |

3 produk lain yang belum jelas:

| Produk | Catatan | Jenis_Produk (diisi owner) |
|--------|---------|----------------------------|
| CK-Minyak Goreng | M = 1.000 ml, porsi 800 ml | |
| CK-Bubuk Chocholate | M = 1.000 g, porsi 30 g, dikemas 25 pcs | |
| CK-Bubuk Strawberry | M = 1.000 g, porsi 30 g, dikemas 25 pcs | |

## K. Faktor susut: bahan yang ditimbang sebelum dan sesudah proses (tugas owner)

Ditambahkan 15 Nov 2026 (keputusan 43). Untuk bahan yang berat atau jumlahnya berubah saat diproses
(dibersihkan, dikupas, dimasak), timbang **sebelum** dan **sesudah** proses lalu catat dua angkanya.
Sistem menghitung faktor susutnya (contoh: sebelum 7.200 g, sesudah 6.120 g → 85%).

- **Bahan mana yang ditimbang ditentukan owner**, dengan menandainya di menu Acuan Produksi.
  Bahan yang tidak menyusut (garam, kaldu bubuk, kemasan) tidak perlu ditimbang.
- Tidak wajib selesai sekarang. Fitur tetap jalan walau baru sebagian bahan yang terisi.
- Diukur ulang berkala (misalnya tiap beberapa bulan atau saat ganti pemasok), bukan tiap batch.
- Faktor susut **tidak** mengubah HPP maupun potongan stok. Ia dipakai menampilkan berat bersih dan
  sebagai pembanding bila hasil jadi menyimpang.

> **Dijawab owner 20 Nov 2026: `Takaran` = berat SESUDAH proses** (lihat `CHECKLIST-OWNER-SEBELUM-IMPOR.md` butir 4 untuk pertanyaan lanjutan soal HPP Satuan).

**Satu hal yang harus dipastikan owner sebelum impor (sudah dijawab, lihat di atas):** angka `Takaran` di resep Excel itu berat bahan
**sebelum** diproses (berat beli), atau **sesudah**? Contoh: "Fillet dada/paha ayam 7.200 g" di resep
Adonan Wonton, apakah itu berat dari pemasok atau berat setelah dibersihkan? Jawabannya menentukan
apakah HPP yang sekarang sudah memuat susut.

Contoh bahan yang **mungkin** menyusut (tebakan dari namanya, **bukan data**; owner yang menentukan):
Fillet dada/paha ayam, Kulit Ayam-Pabrik, Bawang Putih, Kencur, Cabe rawit, Tulang.

| Bahan | Ditimbang proses? (Ya/Tidak) | Berat sebelum | Berat sesudah |
|-------|------------------------------|---------------|---------------|
| | | | |
