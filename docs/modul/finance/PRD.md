# PRD — Modul Finance: Purchasing, cek harga nota, pembayaran supplier, Wallet

- **Status**: **DRAF, menunggu ACC owner.** Implementasi baru mulai setelah owner menyetujui PRD, alur, dan mockup.
- **Versi target**: **v1.2** (setelah v1.0 CK live). v1.0 tidak berubah.
- **Dasar**: sesi tanya jawab owner 3 Des 2026, Q1–Q30 (bagian 9).
- **Hubungan dengan modul lain**: memakai PO, Faktur Pembelian, Supplier, Bahan Baku, dan harga modal dari `docs/modul/produksi-ck/PRD.md`. PRD CK bagian 2 baris 657–662 ("pembayaran faktur tidak dibangun") **digantikan** oleh PRD ini untuk pembayaran ke supplier.

## 0. Ringkasan
Harga di PO sering beda dengan harga yang ditagih supplier (contoh: kencur PO Rp40.000/kg, nota Rp45.000/kg). Inventory CK hanya mengecek jumlah barang, bukan harga, dan memang bukan tugasnya. Akibatnya harga modal dan HPP bisa salah, dan pembayaran supplier tidak tercatat rapi.

Modul ini memisahkan tiga tugas seperti praktik pembelian umum (*purchase-to-pay*, pencocokan 3 arah):

| Tugas | Peran | Lokasi |
|---|---|---|
| Memesan barang (PO) dan memastikan harga sesuai nota | **Purchasing** (baru) | HO |
| Menerima barang dan mengecek jumlah | **Inventory** | CK |
| Membayar supplier dan mencatat ke Wallet | **Finance** (baru) | HO |

Ketiga peran dipegang orang berbeda supaya tidak ada satu orang yang bisa memesan, "menerima", dan membayar sendiri.

## 1. Peran dan hak akses

| Menu / aksi | Owner | Manager | Purchasing | Inventory | Finance |
|---|---|---|---|---|---|
| Lihat semua menu CK (stok, produksi, penjualan, PO, Faktur), hanya baca | ✓ | ✓ | ✓ | ✓ | ✓ (keputusan Owner 7 Des) |
| **Buat, ubah, kirim PO** | ✓ | ✓ | ✓ | – (lihat saja) | – |
| Buat Faktur saat barang datang, isi jumlah diterima, foto nota | ✓ | ✓ | ✓ | ✓ | – |
| Lihat harga beli, nilai PO/Faktur | ✓ | ✓ | ✓ | ✓ (tetap) | ✓ |
| **Cek harga Faktur** (Setujui / Ubah harga) | ✓ | ✓ | ✓ | – | – |
| Ubah harga beli di Bahan Baku | ✓ | ✓ | ✓ | – | – |
| Void PO / Faktur | ✓ | ✓ | ✓ | – | – |
| **Bayar Faktur**, unggah bukti, pilih akun Wallet | ✓ | ✓ | – | – | ✓ |
| Lihat Supplier dan laporan pembayaran | ✓ | ✓ | ✓ | – | ✓ |
| Pengaturan Wallet (kategori, label, sambungan) | ✓ | – | – | – | – |

Catatan:
- Hak Purchasing = semua hak Inventory + hak harga (Q12 A).
- PPIC tetap memakai akun Inventory (tidak berubah).
- Manager ikut berwenang membayar bersama Finance dan Owner (7 Des).

## 2. Alur utama

```
Purchasing            Inventory CK            AI (server)          Purchasing            Finance               Wallet
    |                      |                       |                    |                     |                    |
 Buat PO, kirim WA         |                       |                    |                     |                    |
    |---- PO Menunggu ---->|                       |                    |                     |                    |
    |                Barang datang:                |                    |                     |                    |
    |                Faktur dari PO,               |                    |                     |                    |
    |                isi jumlah diterima,          |                    |                     |                    |
    |                FOTO NOTA (wajib), Final      |                    |                     |                    |
    |                (harga = harga PO,            |                    |                     |                    |
    |                 stok masuk)                  |                    |                     |                    |
    |                      |--- foto nota -------->|                    |                     |                    |
    |                      |               Baca harga & jumlah          |                     |                    |
    |                      |               per baris, cocokkan          |                     |                    |
    |                      |                       |-- ada beda? ------>|                     |                    |
    |                      |                       |   tidak: lolos     |                     |                    |
    |                      |                       |   otomatis         |                     |                    |
    |                      |                       |             Kartu "Perlu cek harga":     |                    |
    |                      |                       |             Setujui / Ubah harga         |                    |
    |                      |                       |             (harga modal dihitung ulang) |                    |
    |                      |                       |                    |--- Siap dibayar --->|                    |
    |                      |                       |                    |          Kartu "Jatuh tempo",          |
    |                      |                       |                    |          pilih Faktur (1 supplier),    |
    |                      |                       |                    |          akun Wallet, bukti transfer   |
    |                      |                       |                    |                     |--- 1 transaksi --->|
    |                      |                       |                    |                Lunas                     |
```

Faktur **tanpa PO** (belanja pasar): Inventory memotret nota di form, AI langsung mengisi kolom harga (Q16 A), Inventory menyimpan Final. Setelah itu sama: masuk cek harga bila ada baris tidak terbaca, lalu Siap dibayar.

## 3. Status Faktur

| Status | Arti | Pindah ke | Oleh |
|---|---|---|---|
| Draf | Belum disimpan Final (sudah ada) | Final | Inventory/Purchasing |
| **Menunggu baca nota** | Final, AI belum selesai membaca | Perlu cek harga / Siap dibayar | sistem |
| **Perlu cek harga** | Ada beda harga, beda jumlah, atau baris tidak terbaca | Siap dibayar | Purchasing (Setujui / Ubah harga) |
| **Siap dibayar** | Harga sudah benar | Lunas | Finance, Manager, Owner |
| **Lunas** | Sudah dibayar, tercatat di Wallet | – | – |
| Void | Dibatalkan (sudah ada) | – | – |

- Status stok tetap seperti sekarang: stok masuk saat Final. Status pembayaran berjalan terpisah dari status stok.
- Faktur Lunas **tidak bisa di-Void** (owner, T5); koreksi lewat Faktur baru + catatan.

## 4. Layar (untuk mockup)

| # | Layar | Peran | Isi utama |
|---|---|---|---|
| M1 | Form Faktur + **Foto nota** | Inventory | Tempat foto nota (kamera HP / pilih berkas), wajib sebelum Final. Faktur tanpa PO: setelah foto, kolom harga terisi AI dengan tanda "dari nota" |
| M2 | **Satu kartu dua tab** di Faktur Pembelian (owner 3 Des: opsi C, mockup layar 3d) | Owner, Manager, Purchasing | Tab 1 **PO belum difakturkan** (sudah ada, v1.0), tab 2 **Perlu cek harga** (urutan alur, owner). Tiap tab: angka besar + segmen seperti kartu ringkas; cek harga: N Faktur, segmen Lama > 2 hari merah, Harga beda, Tidak terbaca; lencana jumlah di tiap tab; tab terakhir dan buka/tutup diingat per perangkat. Inventory hanya punya tab 1 → tampil sebagai kartu biasa tanpa tab |
| M3 | Layar **Cek harga** satu Faktur | Purchasing | Foto nota bisa diperbesar di samping tabel: Barang · Harga PO · Harga nota (AI) · Harga dipakai · Selisih (Rp) · Jumlah diterima · Jumlah nota; tombol **Setujui** / **Ubah harga** |
| M4 | Kartu **Jatuh tempo** + daftar Siap dibayar | Finance, Manager, Owner | Segmen Lewat jatuh tempo (merah), Hari ini, Besok; dikelompokkan per supplier |
| M5 | Dialog **Bayar** | Finance, Manager, Owner | Pilih Faktur supplier yang sama (centang), total, tanggal bayar, akun Wallet (daftar dari Wallet, termasuk Kartu Kredit), bukti transfer wajib |
| M6 | **Laporan pembayaran** | Finance, Owner | Daftar pembayaran per tanggal/supplier, status kirim ke Wallet (Tercatat / Gagal, coba lagi) |
| M7 | Supplier: kolom **Termin** | Purchasing, Owner | Tunai, 1, 2, 3 hari (bawaan 1 hari) |
| M8 | **Pengaturan Wallet** | Owner | Status sambungan, token, akun Wallet yang boleh dipakai |

Semua layar meniru komponen yang sudah ada (kartu ringkas, tabel daftar, bilah bawah, dialog), HP dan laptop sama penting.

## 5. Aturan bisnis

### 5.1 Baca nota oleh AI
- Model: **Claude Haiku** (Q8 A) lewat fungsi server Supabase. Kunci API dibuat Owner dan disimpan sebagai rahasia server, tidak pernah tampil di aplikasi.
- Faktur dari PO: dibaca **setelah Final**, di belakang layar (Q6 B). Faktur tanpa PO: dibaca **saat foto diunggah di form** (Q16 A).
- Yang dibaca per baris: nama barang, jumlah, satuan, harga satuan, subtotal; plus total nota. AI mencocokkan baris nota ke baris Faktur berdasarkan nama barang dan satuan.
- Masuk **Perlu cek harga** bila: harga nota ≠ harga Faktur (selisih berapa pun), jumlah nota ≠ jumlah diterima (Q9), **total nota ≠ total Faktur walau harga dan jumlah per baris sudah sama** (Owner 7 Des), atau ada baris yang tidak bisa dicocokkan / tidak terbaca (Q10). Selain itu otomatis **Siap dibayar**.
- Jumlah nota hanya informasi untuk Purchasing; **stok tetap mengikuti jumlah diterima Inventory**.
- Hasil AI **kurang yakin** (tingkat yakin < 0,5, mis. tulisan tangan) tetap ditampilkan dengan label "AI kurang yakin, cek manual" dan Faktur selalu masuk **Perlu cek harga** (owner 5 Des, 2 A). Bila AI gagal membaca, layar menyebut penyebabnya (kunci belum dipasang, foto tidak bisa dibuka, AI gagal, tidak ada baris).
- Hasil baca AI disimpan apa adanya (untuk jejak), terpisah dari harga Faktur yang berlaku.

### 5.2 Cek harga
- **Setujui**: harga Faktur tetap, status Siap dibayar.
- **Ubah harga**: Purchasing mengisi harga benar per baris (bawaan = harga nota AI), wajib alasan singkat bila berbeda dari harga nota. Status Siap dibayar.
- **Harga modal dihitung ulang** mulai Faktur itu ke depan (rata-rata tertimbang, keputusan CK 124), memakai urutan Faktur Final yang sama. Produksi yang sudah tercatat memakai harga modal hasil hitung ulang untuk laporan berikutnya; angka yang sudah dicetak tidak diubah.
- Faktur Perlu cek harga lebih dari **2 hari** ditandai merah "Lama" (Q17).
- **Tampilan selisih (P14c-6, Owner 7 Des):** selisih nol disebut **sama dengan PO** atau **sama dengan Faktur**. Bila barang hilang atau tidak terbaca dan selisih rupiahnya nol atau belum diketahui, tampil **Perlu cek manual**. Pada total, tampil selisih dari nota, atau **sesuai nota** bila semua barang bisa dibandingkan dan total sama.
- **Alasan wajib:** Pakai Harga PO/Faktur, Pakai Penyesuaian Harga, dan Simpan perubahan memerlukan Alasan bila ada barang yang tidak bisa dicocokkan, atau total bayar hasil tindakan itu berbeda dari total nota. Server menegakkan syarat ini, bersama syarat alasan sebelumnya. Faktur **Tanpa nota** mengikuti aturan yang sudah berlaku.

### 5.3 Termin dan jatuh tempo
- Termin di data Supplier: **Tunai, 1 hari, 2 hari, 3 hari**; bawaan **1 hari** (Q21, praktik CK: rata-rata 1 hari, maks 3 hari).
- Jatuh tempo = tanggal Faktur + termin.
- Kartu Jatuh tempo: **Lewat**, **Hari ini**, **Besok**.

### 5.4 Pembayaran
- Hanya Faktur **Siap dibayar** yang bisa dibayar (Q18).
- Satu pembayaran boleh mencakup beberapa Faktur **dari supplier yang sama** (Q20 A); seluruh nilai Faktur dibayar (tanpa bayar sebagian di v1.2, owner T6).
- Wajib: tanggal bayar, akun Wallet, bukti transfer (foto/PDF) (Q22).
- Setelah disimpan, semua Faktur di pembayaran itu **Lunas**.

### 5.5 Pencatatan ke Wallet (BudgetBakers)
- Lewat REST API Wallet (`rest.budgetbakers.com/wallet`, token Bearer dibuat Owner di pengaturan REST API Wallet, disimpan sebagai rahasia server).
- **Satu transaksi pengeluaran per pembayaran** (Q20, Q23):
  - Jumlah = total pembayaran, mata uang IDR, tanggal = tanggal bayar.
  - Akun = akun Wallet yang dipilih Finance (Kas, Bank, Kartu Kredit, dst.; daftar diambil dari Wallet).
  - Kategori = **kategori Wallet di data Supplier** (bawaan "Bahan Pasar dan Bahan"; praktik 2026: kategori per jenis barang, "Bahan Baku CK" tidak ada). **Label = metode bayar** (QRIS/Transfer/Tunai, Owner 7 Des); **tanpa penerima**. Waktu = tanggal + jam bayar (WIB).
  - Catatan = gaya yang dipakai sekarang dari baris Faktur (barang, jumlah, @harga, mis. "Ayam 25kg @50rb") + nama supplier + nomor Faktur.
  - Bukti transfer **tidak** bisa dikirim lewat API Wallet (T2); bukti tetap di aplikasi, catatan Wallet memuat tautan ke pembayaran itu.
  - Field API: `amount.value` negatif (pengeluaran), tanpa `counterParty`, `recordState` = cleared. API tidak punya ID luar untuk mencegah ganda, jadi aplikasi menyimpan ID transaksi Wallet dan hanya mengirim ulang bila ID belum ada.
- Kirim ke Wallet berjalan di server setelah pembayaran disimpan. Bila gagal (Wallet sibuk, batas 300 permintaan/jam, token kedaluwarsa), pembayaran tetap Lunas di aplikasi dan ditandai **Belum tercatat di Wallet** dengan tombol **Coba lagi**; tidak ada pencatatan ganda (ID transaksi Wallet disimpan).
- Integrasi hanya **menulis** transaksi CK dan **membaca daftar akun**; tidak membaca data Wallet lain.
- **Tidak termasuk**: pemasukan dari outlet (Q26–Q29, outlet bayar tempo 7 hari hanya untuk barang terjual, laporan terpisah; dibahas di PRD tersendiri nanti), pelunasan kartu kredit (tetap langsung di Wallet).

### 5.6 Tambahan owner (3 Des malam)
- **Beberapa nota**: barang datang bertahap = Faktur terpisah, nota masing-masing (sudah ada, Diterima sebagian). Satu kedatangan dengan beberapa lembar nota = **satu Faktur maks 5 foto**, AI membaca dan menjumlahkan semua lembar. Satu nota untuk beberapa PO = foto yang sama diunggah di tiap Faktur; AI hanya mencocokkan barang PO itu, barang PO lain diabaikan (bukan "tidak terbaca").
- **Kolom tabel Faktur**: kolom sekarang tetap (Nomor, Tanggal, Status, Supplier, Barang, Total barang, Total, Aksi) + **Pembayaran** sesudah Status + **Jatuh tempo** (tersembunyi bawaan, lewat tombol Kolom) + filter **Pembayaran**.
- **Menu Finance** (Pembayaran Supplier, Laporan Pembayaran, Pengaturan Wallet) di workspace **Head Office** (owner 7 Des: nama grup menu "Finance", bukan "Keuangan"). Purchasing tetap bekerja di Central Kitchen (PO, Faktur, cek harga).
- **Ganti nama workspace "Team Outlet/CK" menjadi "Crew"** (owner), dikerjakan bersama v1.2 (`apps/web/app/gaya/workspaces.ts` nama + beranda, `privasi/page.tsx`, tes terkait).

## 6. Data (gambaran, dirinci saat brief)
- `peran` + `purchasing`, `finance`.
- `ck.supplier.termin_hari` (0–3, bawaan 1).
- `ck.faktur`: `status_bayar` (menunggu_baca, perlu_cek, siap_bayar, lunas), `foto_nota` (storage), `jatuh_tempo`.
- `ck.faktur_baca_nota`: hasil AI per baris (nama, jumlah, satuan, harga, kecocokan, tingkat yakin), waktu, model.
- `ck.faktur_cek_harga`: siapa, kapan, keputusan, alasan, harga lama → baru per baris.
- `fin.pembayaran` (+ `fin.pembayaran_faktur`): supplier, tanggal, total, akun Wallet, bukti, status kirim Wallet, ID transaksi Wallet.
- `fin.pengaturan_wallet`: kategori, label (token di rahasia server, bukan tabel). Layar Pengaturan Wallet tidak menampilkan kotak Kategori/Label/Menunggu (dihapus Owner 7 Des); kategori dan label memakai nilai bawaan dari konfigurasi, tidak diubah lewat layar.

## 7. Kriteria selesai (dirinci di brief)
- Inventory tidak bisa membuat/mengubah PO; Finance tidak melihat stok/produksi; diperiksa di respons server, bukan hanya layar.
- Faktur tidak bisa Final tanpa foto nota.
- Faktur cocok otomatis Siap dibayar; Faktur beda masuk Perlu cek harga dengan alasan yang benar.
- Ubah harga menghitung ulang harga modal sesuai rumus 124 (tes SQL dengan contoh angka).
- Bayar beberapa Faktur supplier sama → satu transaksi di Wallet dengan isi sesuai 5.5; gagal kirim bisa dicoba lagi tanpa ganda.
- Mockup = acuan 100% tampilan.

## 8. Biaya
| Komponen | Perkiraan | Catatan |
|---|---|---|
| Claude Haiku baca nota | ±Rp3 ribu/bulan untuk 300 nota | Hitungan PM: ±2.000–3.000 token masuk + ±500 keluar per nota, tarif resmi Haiku 5.5 ($0,10 / $0,50 per 1 juta token), kurs ±Rp16.500 |
| Wallet REST API | Rp0 | Akun Wallet Premium (lifetime) sudah punya akses REST API (T1) |
| Penyimpanan foto nota + bukti | Rp0 di fase gratis | Dikompres seperti foto Stok Terbuang |

## 9. Keputusan owner (3 Des 2026)
| No | Keputusan |
|---|---|
| Q1 | Harga Faktur ikut nota supplier, bukan PO |
| Q2 | Faktur Final dulu (stok masuk), harga dikoreksi belakangan oleh pemeriksa harga; owner minta alur ringkas: Inventory unggah nota, AI membaca, pemeriksa hanya mengecek yang beda |
| Q3 | Tanda selisih harga di baris Faktur dan daftar |
| Q4 | Foto nota wajib di setiap Faktur | **Diubah 5 Des (owner 1 A–4 A)**: boleh "Tidak ada nota" per Faktur, lihat Q4b |
| Q5 | Dikerjakan setelah live |
| Q6 | B: Faktur dari PO dibaca AI setelah Final |
| Q7 | Pemeriksa harga hanya melihat Faktur yang beda; Setujui / Ubah harga |
| Q8 | A: Claude Haiku (DeepSeek dibandingkan: tidak lebih murah, data disimpan di Tiongkok dan boleh dipakai melatih model) |
| Q9 | AI juga membaca jumlah; beda jumlah hanya informasi |
| Q10 | Baris tidak terbaca tetap harga PO, masuk daftar cek |
| Q10b | A (5 Des): hasil kurang yakin tetap tampil berlabel "AI kurang yakin, cek manual", selalu Perlu cek harga |
| Q4b | 5 Des: Faktur **tanpa nota** (mis. sayur pasar) ditandai per Faktur oleh Inventory dengan alasan **teks bebas** (wajib diisi) + **foto barang diterima wajib**; AI tidak dijalankan. Harga sama PO → langsung Siap dibayar berlabel "Tanpa nota"; harga diubah atau tanpa PO → Perlu cek harga. Label + filter "Tanpa nota" di daftar Faktur, kartu jumlah per supplier bulan ini untuk Owner dan Purchasing. Harga Faktur dari PO boleh diubah **Inventory hanya bila Tidak ada nota** (owner 5 Des 1 A); Owner/Manager/Purchasing juga boleh; bila ada nota harga tetap terkunci = PO |
| Q7b | 5 Des: Ubah harga **langsung di tabel** (kolom Harga dipakai, tanpa pop up); bisa juga untuk Faktur Siap dibayar selama belum dibayar (dicatat siapa, kapan, lama → baru, alasan); **Selisih ditulis dalam rupiah**, bukan persen. Mockup `referensi-mockup/mockup-cek-harga-v2.html` |
| Q7c | 6 Des: kata baru **Penyesuaian Harga**, **Pakai Harga PO**, **Pakai Penyesuaian Harga**, **Selisih dari PO (Rp)**, **Jml di Nota**, **Total bayar**; dua tombol berikon beda; Alasan kotak 3 baris; animasi saat AI membaca + perkiraan selesai (lewat 2× → Baca ulang); Siap dibayar tetap hijau. Mockup `referensi-mockup/mockup-cek-harga-v3.html` |
| Q4c | 6 Des: kartu "Tanpa nota · bulan" **dihapus**; label + filter tetap. Pilihan Nota supplier di form = dua tombol pilihan ringkas + satu panel isian |
| Q9b | 6 Des: jumlah di nota ≠ jumlah diterima → yang dibayar dan masuk stok tetap **jumlah Diterima**, tanpa kolom penyesuaian jumlah; tampil tanda per baris + keterangan Total nota vs Total bayar, Alasan wajib. Salah hitung Inventory dibetulkan lewat Stok Opname |
| Q9c | 6 Des: barang Faktur yang tidak ada di nota → label "Tidak ada di nota", harga bawaan PO, Perlu cek harga. Satuan nota beda → label + Alasan wajib. Barang sama 2 baris di nota → digabung. Ongkir/diskon/pajak tidak jadi baris (disesuaikan lewat Penyesuaian Harga) |
| Q9d | 6 Des (8 B): barang di nota yang tidak ada di PO boleh **ditambahkan Purchasing** (Owner/Manager juga) dari daftar Bahan Baku, Alasan wajib; **Inventory mengonfirmasi jumlah diterima** sebelum masuk stok dan dibayar. Barang yang ada di PO terbuka lain dari supplier yang sama tidak bisa ditambahkan |
| Q9e | 6 Des (1 A, 2 A): **satuan beda** PO/Faktur/nota memakai satuan ganda Bahan Baku (maks 3, satuan pokok untuk stok/resep). Purchasing memesan dalam satuan supplier; Inventory memilih satuan sesuai nota saat terima, dengan isian **Isi sebenarnya** (dalam satuan pokok, boleh kosong, hanya bila satuan ≠ pokok) yang menentukan stok untuk Faktur itu. Cek harga mengubah harga PO ke satuan Faktur; satuan nota yang belum terdaftar bisa ditambahkan dari Cek harga (Owner/Manager/Purchasing). Mockup `referensi-mockup/mockup-satuan-beda.html` |
| Q7d | 6 Des: kolom **Penyesuaian Harga Satuan** = harga per satuan Faktur (kotak menulis "/kg"), dengan total kecil "= Rp…" di bawahnya; baris Total berlabel total PO / total bayar |
| Jobdesk | Purchasing = orang HO yang memesan dan mengecek harga nota vs PO; Inventory CK mengecek barang datang; Purchasing lebih tinggi dari Inventory |
| Q11 | Peran baru Purchasing |
| Q12 | A: hak Inventory + hak harga |
| Q13 | A: PO dibuat Purchasing/Owner/Manager; Inventory lihat saja |
| Q14 | A: Inventory tetap melihat harga |
| Q15 | A (lalu digeser owner): semua masuk **v1.2**, PRD terpisah, alur + mockup dulu sebelum ACC |
| Q16 | A: Faktur tanpa PO, AI mengisi harga di form |
| Q17 | Tanda merah Lama setelah 2 hari |
| Finance | Setelah dicek Purchasing, dibayar Finance; pembayaran tercatat di Wallet BudgetBakers (dipakai sekarang, termasuk kartu kredit dan laporan laba rugi) |
| Q18 | Alur Final → cek harga → Siap dibayar → Lunas → Wallet |
| Q19 | Peran baru Finance (Faktur, Supplier, laporan pembayaran) |
| Q20 | A: satu pembayaran untuk beberapa Faktur supplier sama, satu transaksi Wallet |
| Q21 | A: termin per supplier, rata-rata 1 hari, maks 3 hari |
| Q22 | Bukti bayar wajib, ikut ke Wallet |
| Q23 | Akun Wallet dipilih Finance dari akun yang diizinkan Owner; kategori dari Supplier; tanpa label/penerima; catatan barang + supplier + Faktur (diubah 7 Des) |
| Q24 | A: tetap Wallet; software akuntansi ditinjau setelah outlet/POS |
| Q25 | A: urutan Purchasing → nota+AI → Finance+Wallet |
| Q26 | Outlet memang membayar CK |
| Q27–Q29 | Pemasukan outlet **ditunda** (tempo 7 hari, hanya barang terjual, laporan sendiri) |
| Q30 | A: akun Wallet khusus usaha |

### Keputusan owner 7 Des (mockup pembayaran v3)
- Label **Lunas** hijau tua, beda dari Siap dibayar (2 A).
- Pembayaran yang disimpan saat Wallet belum tersambung atau terputus tetap sah (Faktur Lunas), berstatus **Belum tercatat**, dan **dikirim otomatis** setelah Wallet tersambung, tanpa input ulang (3 A). Layar wajib menjelaskan kapan tercatat dan siapa yang menyambungkan; tiga keadaan: Belum tersambung, Tersambung, Terputus. Mockup `referensi-mockup/mockup-pembayaran-v3.html`.
- Label **Tanpa nota** di daftar Faktur pindah ke baris kecil di bawah nomor (masukan owner atas v2).

### Detail Faktur dan tujuan pembayaran (7 Des)

- Finance dapat melihat PO/Faktur CK, termasuk harga dan nota, mencetak dan mengirim ke WA. Rencanakan pola baca yang sama bagi PO/Faktur Outlet kelak. Izin mutasi diperiksa server.
- Nomor Faktur membuka detail di halaman yang sama. Kembali mempertahankan centangan. Judul detail menampilkan Diterima dan status pembayaran. Cek harga di bilah bawah untuk Owner, Manager, Purchasing: utama saat Perlu cek harga, sekunder saat Siap dibayar. Bayar menjadi aksi utama saat Siap dibayar bagi Finance, Manager, Owner. Saat Lunas hanya Cetak dan Kirim ke WA.
- Bayar dari detail hanya untuk Faktur tersebut. Gabungan satu supplier melalui Pembayaran Supplier. Daftar Faktur CK tanpa aksi Bayar. Tombol konfirmasi Simpan di laptop dan HP.
- Supplier dapat memiliki beberapa metode dan dapat diedit Owner, Manager, Purchasing. Pilihan otomatis QRIS → transfer bank/e-wallet → tunai, boleh diganti. Transfer wajib penyedia, nomor dan atas nama. QRIS wajib foto yang dapat diperbesar, nama merchant opsional. Tampilkan tujuan dan aksi Salin untuk transfer, simpan metode aktual pada laporan. Catat pelaku, waktu, nilai lama/baru dan peringatkan perubahan dalam tujuh hari. Supplier lama tanpa metode tetap bisa dibayar, tampilkan tautan ke Supplier dan filter metode kosong.
- Bukti wajib untuk semua metode: bukti transaksi QRIS/Transfer atau kuitansi/nota ditandai lunas untuk Tunai. Owner membuat token Wallet lalu menempelnya sendiri di Pengaturan Wallet (keputusan Owner 7 Des); token disimpan terenkripsi di server, tidak pernah ditampilkan lagi (kolom hanya menampilkan titik-titik, bisa diganti atau diputuskan) dan tidak pernah ditulis di dokumen atau log. Saat tersambung, pembayaran tertunda terkirim otomatis tanpa duplikasi.

## 10. Masih terbuka
| No | Hal | Siapa | Usulan |
|---|---|---|---|
| T1 | Paket Wallet termasuk REST API? | **Selesai 3 Des**: akun Wallet berstatus Premium, halaman Pengaturan → REST API menampilkan tombol Buat token (dicek owner) | Token dibuat owner saat tahap 3 mulai |
| T2 | API Wallet mendukung lampiran (bukti transfer)? | **Selesai 3 Des (PM baca OpenAPI Wallet 2.1.1)**: **tidak**. `POST /v1/api/records` hanya menerima `accountId`, `amount{value,currencyCode}` (negatif = pengeluaran), `recordDate`, `categoryId`, `counterParty`, `labelIds`, `note`, `place`, `recordState`, `transfer`; `photos` hanya muncul di data yang dibaca | Bukti tetap di aplikasi; `note` memuat nomor Faktur/PO + tautan ke pembayaran di aplikasi |
| T3 | Kebijakan pemakaian data API Claude untuk pelatihan model | **Selesai 4 Des (PM baca Ketentuan Komersial Anthropic, berlaku 17 Jun 2025, + Privacy Center)**: "Anthropic may not train models on Customer Content from Services"; isi API dihapus otomatis ≤ 30 hari (lebih lama hanya bila melanggar Kebijakan Penggunaan atau diwajibkan hukum); pengecualian hanya bila kita sendiri mengirim umpan balik | Aman dipakai untuk foto nota |
| T4 | Manager boleh membayar? | **Ya, keputusan Owner 7 Des** (Manager, Finance dan Owner) | – |
| T5 | Faktur Lunas boleh di-Void? | **Diputuskan owner: tidak**; koreksi lewat Faktur baru + catatan | – |
| T6 | Bayar sebagian satu Faktur | **Diputuskan owner: tidak di v1.2** | – |
| T7 | Urutan dan cara rilis v1.2 | **Diputuskan owner: bertahap** (1 Purchasing, 2 nota+AI+cek harga, 3 Finance+Wallet), tiap tahap dicek owner di Staging | – |


**Finance membaca semua menu CK (Owner 7 Des):** semua tombol buat, ubah, dan Void disembunyikan untuk Finance (bukan abu-abu); izin diperiksa juga di server. Pengecualian: pada Faktur berstatus **Siap dibayar**, Finance tetap mendapat **Bayar** (selain Cetak dan Kirim ke WA). Pola yang sama dipakai nanti untuk PO dan Faktur Outlet.

### Penyesuaian Wallet dari data nyata (7 Des, Owner 1 A–5 A)
Dasar: `wallet_records.csv` Jan–Mei 2026 (837 baris; ±290 baris bahan; akun kas dominan: Kasir 69%, Operasional 2 18%, Utama 7%; kartu kredit hanya untuk Online shop; QRIS/Transfer tercatat sebagai Tunai).
- **Kategori Wallet disimpan di data Supplier** (daftar kategori diambil dari Wallet, bawaan "Bahan Pasar dan Bahan"). Satu pembayaran = satu supplier = satu kategori.
- **Label = metode bayar** (QRIS, Transfer, Tunai), dibuat Owner di Wallet; aplikasi hanya mencocokkan nama, label tidak ada → Gagal + Coba lagi. **Penerima tidak dikirim.** Supplier dan nomor Faktur masuk ke catatan. (Owner 7 Des, menggantikan "tanpa label".)
- **Catatan** dibuat otomatis dari baris Faktur gaya sekarang + supplier + nomor Faktur.
- **Akun**: Owner memilih akun yang boleh dipakai di Pengaturan Wallet (praktik harian Finance: 3 akun, yaitu Kasir dan dua akun lain). Dialog Bayar hanya menampilkan akun itu; Finance bebas memilih, bawaan = akun terakhir dipakai. Tanpa akun bawaan per metode.
- **Jenis transaksi di Wallet** (Owner 7 Des, revisi): semua pembayaran dikirim sebagai **Pengeluaran** biasa, bukan transaksi Transfer antar akun. Cara bayar dibedakan lewat label. Tipe akun tidak memengaruhi; aplikasi tidak memfilter akun berdasarkan tipe.
- Pemeriksaan nama/tipe akun digabung dengan tes tulis P14c-3 (token disalin sekali).
- Tes baca 7 Des berhasil: akun 10, kategori 100 (tanpa "Bahan Baku CK"), label 0, batas 450 permintaan/jam. Pemeriksaan akun dan penerimaan jenis "Transfer" pada akun bertipe kartu kredit dibuktikan di tes tulis P14c-3.
