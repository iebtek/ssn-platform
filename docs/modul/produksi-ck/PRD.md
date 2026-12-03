> **Salinan untuk ssn-platform (26 Nov 2026).** Sumber: `SN-Sistem/docs/modul/produksi-ck/PRD.md` (keputusan 1–152). Alamat email dihapus dari salinan ini.
> Yang berlaku di stack baru (kajian bagian 10.12):
> - **Aturan bisnis tetap berlaku** (stok, satuan, harga modal rata-rata tertimbang, PO, faktur, opname, stok terbuang, produksi, penjualan CK).
> - **Keputusan tampilan/tata letak lama TIDAK berlaku** (layar dirancang ulang total; prototipe HTML lama bukan acuan tampilan).
> - Bagian yang khusus Apps Script (struktur Sheet 4.3, berkas kode 4.2, `Perbarui Sheet`, `clasp`, kode akses per peran, tab Parameter) **diganti**: skema tabel Postgres, login Google lewat undangan + peran, Local → Staging → Prod. PM menulis ulang bagian ini sebelum fase dikerjakan.

# PRD — Produksi & Stok Central Kitchen (semua fase)

- **Status**: **Disetujui owner, 16 Nov 2026** (keputusan 63). Pekerjaan kode (`dev`) baru boleh mulai setelah cek sinkron `main` vs PROD dan owner mengatakan "update". Menggantikan tiga PRD lama yang kini ada di `arsip/`.
- **Tanggal**: 13 Nov 2026, dilengkapi 14, 15, dan 16 Nov 2026. **Cakupan menu diperluas 23 Nov 2026** (keputusan 65 sampai 70, bagian 9, dan Lampiran C). PRD tahap ini sengaja **ringkas, cukup untuk Codex desain membuat UI/UX**; hasil review owner di prototipe memperbarui desain dan PRD **sebelum** agent Dev Codex bekerja (keputusan 70)
- **Diperbarui 24 Nov 2026** dari review owner atas prototipe revisi 5 sampai 10: keputusan **114 sampai 141** (bagian 9), keputusan lama yang berubah diberi tanda **[Diubah keputusan N]**, dan kebutuhan tampilan di **bagian 2.7** (acuan rinci: `mockup/prototipe-semua-fase/DESIGN.md`).
- **Versi target (usulan, digeser 16 Nov 2026)**: **v48 = fase 1**, **v49 = fase 2** (fase 3 dan 4 dibatalkan, keputusan 78). `PB_VER_` sekarang `v47` (`src/tools/Perbarui_sheet.js:129`, PRD `jam-ck`, terpasang di PROD). **Nomor final ditetapkan saat rilis**, tetap berurutan; yang tetap adalah urutannya: rilis 1 = fase 1, rilis 2 = fase 2. Naik karena Perbarui Sheet membuat file dan tab baru. Deploy ulang Web App wajib di tiap rilis.
- **Pemakai dokumen**: owner (keputusan), **Design-Codex** (bagian 2 dan 4; panduan kerjanya di `BRIEF-DESAIN-CODEX.md`), agent `dev` (bagian 4 dan 6), agent `qa` (bagian 7 dan 8).

## Cara membaca dokumen ini

Dokumen ini memuat **dua fase dalam satu berkas** (fase 3 dan 4 dibatalkan oleh keputusan 78; garis besarnya disimpan di Lampiran D) supaya pengetahuannya tidak terpecah, tetapi
tiap fase tetap berdiri sendiri. Kalau waktu Anda terbatas, baca **bagian 0** (peta fase) dan
**bagian 10** (yang masih terbuka) saja — dua bagian itu dibuat supaya cukup dibaca sendiri.

**Keputusan terbaru menang.** Bagian 2 sampai 8 ditulis 13 sampai 16 Nov 2026; bila bentrok dengan bagian 9, ikuti keputusan bernomor paling besar. Istilah lama yang masih tertinggal di teks:

| Istilah lama | Sekarang | Keputusan |
|---|---|---|
| Pemasok, `Master_Pemasok`, `ID_Pemasok` | **Supplier**, `Master_Supplier`, `ID_Supplier` | 91 |
| Pemesanan Stok, PO (teks layar) | **Purchase Order** (awalan nomor `PO/` tetap) | 116 |
| Terima Barang, `Terima_Barang` | **Faktur Pembelian** (dari PO atau tanpa PO) | 65, 71, 121 |
| Kartu Stok (menu sendiri) | **Detail Stok**, dibuka dari ikon mata Daftar Stok | 130 |
| Harga HPP bahan = harga faktur terakhir | **Harga modal rata-rata tertimbang** | 124 |
| Stok boleh minus untuk semua transaksi | Minus **hanya** dari produksi, Gagal QC otomatis, dan Koreksi Pemakaian | 134 |
| Saldo (label layar) | **Stok Sekarang** / **Stok Setelah** | 130 |

Tiap butir diberi penanda sumber:

| Penanda | Arti |
|---------|------|
| `[owner]` | Keputusan owner, sudah final. Tanggalnya disebut |
| `[kode]` | Terbaca dari kode asli, dengan jalur berkas. Nomor baris bisa bergeser |
| `[berkas]` | Terbaca dari `data-sumber/CK Stock (4).xlsx` atau `Marketplace Stock.xlsx`, dicek 13 Nov 2026 |
| `[majoo]` | Dari panduan pengguna Majoo, dibaca 13 Nov 2026. Hanya acuan alur dan pola layar, bukan spesifikasi |
| `[usulan]` | Usulan saya, owner boleh menolak |
| `[perlu keputusan]` | Belum terjawab, menghalangi dev |
| `TBD` | Belum diketahui dan belum ditebak |

---

## 0. Peta fase

| Fase | Isi | Kedalaman di dokumen ini | Syarat mulai |
|------|-----|--------------------------|--------------|
| **1. Produksi** | **Acuan Produksi** (menu resep berversi: bahan, takaran, hasil standar, faktor susut; **+ Acuan Baru** dan pensil edit lewat Draf), Rencana Produksi, Log Produksi (Simpan Draf, **Daftar Log** dengan filter, satu isian hasil real, waste berlapis, status 5 tingkat, QC, lanjutan packing, produk di luar rencana), HPP standar dan HPP aktual + margin semua channel **dihitung dan disimpan tapi tidak tampil di layar Rencana dan Log**, impor master dan riwayat dari Excel | **Rinci** | `main` v45 sudah di PROD; data Excel dilengkapi owner (M CK-Adonan Wonton diisi oleh koreksi impor, keputusan 48) |
| **2. Stok CK** (pengganti Majoo) | Master_Pemasok, Terima Barang (harga beli memperbarui HPP bahan), kartu stok, saldo stok bahan, keluar bahan otomatis dari resep, Stok Opname, Stok Terbuang, riwayat harga bahan, Min/Max + peringatan stok menipis | **Rinci** | Fase 1 selesai dirancang; stok awal dan daftar pemasok disiapkan owner |
| ~~3. Packing, kirim & mutu~~ | **DIBATALKAN dari cakupan 23 Nov 2026 (keputusan 78)**; isi lama dipindah ke Lampiran D "Ide nanti" | Lampiran D | Tidak dijadwalkan |
| ~~4. Harga Marketplace~~ | **DIBATALKAN dari cakupan 23 Nov 2026 (keputusan 78)**; isi lama dipindah ke Lampiran D "Ide nanti" | Lampiran D | Tidak dijadwalkan |

**Rilis dipecah** `[owner, 16 Nov 2026]` (menggantikan keputusan 13 Nov "satu paket"):

| Rilis | `PB_VER_` | Isi | Tab yang dibuat Perbarui Sheet |
|-------|-----------|-----|--------------------------------|
| **Rilis 1** | v48 | Fase 1 (stok dan pembelian, keputusan 79) | **18** tab (disusun ulang 24 Nov 2026, bagian 4.3) |
| **Rilis 2** | v49 | Fase 2 (produksi dan penjualan) | **10** tab |
| ~~Menyusul~~ | - | ~~Fase 3 dan 4~~ dibatalkan (keputusan 78) | - |

> **DIPERBARUI 23 Nov 2026 (keputusan 78 dan 79): rilis menjadi 2 fase.** Tabel rilis di atas (dan istilah "Fase 1/2/3/4" di badan dokumen) adalah penamaan lama. Yang berlaku sekarang:
>
> | Rilis baru | Isi | Padanan di badan dokumen |
> |---|---|---|
> | **Fase 1** | Bahan Baku, Pemasok, Pemesanan Stok, Faktur Pembelian, Daftar Stok, Stok Opname, Stok Terbuang | "Fase 2 Stok CK" (bagian 2.3) + perluasan keputusan 65-77 |
> | **Fase 2** | Produksi (Acuan, Rencana, Log, Daftar Log) dan Penjualan CK ke Outlet | "Fase 1 Produksi" (bagian 2.2) + keputusan 67 |
>
> Fase 3 dan 4 lama dibatalkan (Lampiran D). Nomor `PB_VER_` dan jumlah tab per rilis ditetapkan ulang saat Dev dijadwalkan.

Alasan memecah adalah **pengujian dan risiko**, bukan waktu Perbarui Sheet: mekanismenya sudah
berjalan dalam putaran otomatis, dan batas waktu berlaku per **langkah** (lihat R1). Fase 1 dipakai
harian lebih dulu supaya tren waste punya waktu terbentuk (butuh minimal 3 batch per produk), dan stok
yang menggantikan Majoo diuji lebih ketat sebelum dirilis.

**Yang berubah besar dari PRD lama** (ketiganya di `arsip/`):

1. HPP dan margin **tidak lagi tampil di Web App**, tetapi tetap dihitung dan disimpan di Sheet
   `[owner, 13 Nov 2026]`. PRD lama masih menampilkannya di layar.
2. Ditambah **fase 2 sebagai pengganti fungsi stok Majoo** untuk CK, karena owner berencana
   berhenti langganan Majoo di Central Kitchen `[owner, 13 Nov 2026]`. Tidak ada PRD lama yang
   menyebut ini.
3. Struktur Sheet **dipecah per urusan** dan harga jual memakai **satu tab panjang**, tidak meniru
   bentuk `CK Stock (4).xlsx` yang satu tabel selebar 32 kolom `[owner, 13 Nov 2026]`.
4. Jumlah tab: **28**, bukan 12 atau 14 seperti di PRD lama.
5. **Hasil produksi punya dua arti** `[owner, 15 Nov 2026]`: **hasil standar** (kolom M di Excel,
   sengaja dibulatkan ke bawah sebagai penyangga waste dan kenaikan harga bahan, dipakai untuk **HPP
   acuan**) dan **hasil real** (yang diisi di Log tiap batch, dipakai untuk **HPP aktual**). PRD
   sebelumnya memperlakukan M sebagai pembanding waste dan menganggap hasil di atas resep sebagai
   kasus langka. Itu keliru: dari 16 produk yang punya keduanya, hasil real **selalu** ≥ M
   (penyangga 0 sampai 10,4%), jadi "lebih dari resep" adalah keadaan normal.
6. Ditambah **menu Acuan Produksi** (US-1.8) di fase 1: resep berversi, tiap batch mencatat versi
   yang dipakai. Sebelumnya resep hanya tab `BOM` yang diubah lewat Sheet.
7. Waste dinilai **berlapis**, bukan satu pembanding (US-1.2): susut proses per bahan, selisih
   terhadap standar, dan tren 5 batch terakhir.

---

## 1. Executive Summary

**Problem Statement.** HPP produk Central Kitchen dihitung manual di Excel tanpa data per batch,
sehingga hasil nyata per batch, waste, dan margin per channel tidak diketahui. Sekaligus, stok bahan
CK bergantung pada langganan Majoo yang akan dihentikan karena biayanya, padahal Majoo sendiri tidak
pernah mencatat waste per batch maupun HPP.

**Proposed Solution.** Menu Produksi CK di Web App SSN: rencana produksi dan hasil per batch dicatat
di HP, waste dihitung otomatis, dan HPP serta margin semua channel dihitung di Apps Script lalu
disimpan di Sheet untuk dibaca owner. Fase berikutnya memindahkan stok bahan, penerimaan barang,
opname, dan stok terbuang dari Majoo ke SSN, khusus untuk CK.

**Success Criteria.**

| # | Ukuran | Fase | Cara mengukur |
|---|--------|------|---------------|
| S1 | **Semua batch tercatat**: tidak ada rencana berstatus Aktif tanpa log produksi pada H+1 | 1 | Hitung baris `Rencana_Produksi` tanpa pasangan di `Log_Produksi` |
| S2 | **HPP tepat**: **HPP standar** (dihitung dari hasil standar M) sama dengan hitungan manual owner di Excel, selisih Rp0, untuk 3 produk contoh (contoh: Bumbu Kencur, HPP per porsi Rp817,0495). Untuk Marketplace: Bumbu Kencur 1kg dengan Harga After Diskon Rp60.762 menghasilkan Dana Cair Rp49.030,56 `[berkas]`. **HPP aktual** dihitung dari hasil real dan sengaja berbeda dari HPP standar | 1 | Jalankan fungsi hitung dengan contoh angka, tanpa Sheet |
| S3 | **Waste terpantau**: waste, waste %, dan selisih terhadap standar tercatat untuk 100% batch yang hasil aktualnya diisi, dan rata-rata bulanan per produk bisa dibaca dari `Log_Produksi` | 1 | Hitung kolom `Waste_Pct` yang kosong padahal `Hasil_Aktual` terisi |
| S4 | **Input cepat di HP**: mencatat 1 batch (hasil aktual, status, QC) selesai dalam 2 menit atau kurang | 1 | Owner mengukur dengan stopwatch saat uji di DEV |
| S5 | **Stok bisa dipercaya**: setelah opname, selisih antara saldo sistem dan hitungan fisik di bawah 5% nilai rupiah untuk bahan berfrekuensi harian | 2 | Tab `Stok_Opname`, kolom `Selisih` |
| S6 | **Majoo bisa dimatikan**: seluruh daftar centang di bagian 5 "Syarat boleh matikan Majoo" terpenuhi | 2 | Daftar centang, diisi owner |

---

## 2. User Experience & Functionality

### 2.1 Persona

> Dokumen ini menyebut **peran**, bukan nama orang `[owner, 16 Nov 2026]`: bila orangnya resign, aturan tetap menempel pada peran.

| Persona | Orang | Kebutuhan utama | Perangkat |
|---------|-------|-----------------|-----------|
| PPIC | (peran, bukan nama orang) | Menyusun rencana produksi harian, melihat kebutuhan bahan | HP |
| Manager Operasional CK | (peran) | Mencatat hasil, status, QC, lanjutan packing | HP |
| Inventory | (peran) | Mencatat barang diterima, opname, stok terbuang (fase 2) | HP dan laptop |
| Owner | (peran) | Memantau HPP, waste, margin per channel; koreksi akhir hari | Laptop |

Hak akses sama rata: siapa pun yang punya kode boleh mengubah baris siapa pun `[owner, 12 Nov 2026]`.

### 2.2 FASE 1 — Produksi

**US-1.1** Sebagai PPIC, saya ingin menyusun rencana produksi untuk besok, supaya tim tahu apa yang
diolah dan bahan apa yang disiapkan.

- Tanggal sebelum hari ini ditolak. Jumlah batch kurang dari 1 ditolak.
- Satu tanggal boleh memuat beberapa produk, disimpan sekali tekan, dan **tiap produk dapat ID
  sendiri** (`RP-20261113-001`, `-002`) dengan PIC dan prioritas masing-masing `[usulan]`.
- Daftar bahan (BOM × jumlah batch) tampil hanya-baca sebelum Simpan.
- Pemilihan produk memakai pola **"Atur Barang"**: satu jendela untuk mencentang banyak produk
  sekaligus, lalu jumlah batch diisi di daftar `[majoo]` `[usulan]`.
- Boleh **Simpan Draf** (belum mengikat) atau **Simpan** (jadi Aktif) `[majoo]` `[usulan]`.
- Harga jual semua channel di-snapshot saat baris rencana dibuat dan tidak berubah walau harga master
  diubah. Mengubah jumlah batch tidak mengubah snapshot.
- ID dibuat di dalam `LockService` supaya tidak kembar saat tiga orang menyimpan bersamaan.
- **Rencana terkunci setelah Log Tersimpan**, bukan Log Draf `[owner, 16 Nov 2026]`: selama baru ada Draf Log, PPIC masih boleh
  mengubah batch, PIC, dan prioritas; begitu Log olah produk itu **Tersimpan**, baris rencana hanya bisa di-Void (keputusan 25). Void
  Log Draf membuka kunci lagi.
- **Setiap produk yang dicentang di "Atur Barang" wajib mendapat baris isian sendiri** (batch, PIC,
  prioritas), tanpa batas jumlah produk. Rencana tidak boleh disimpan bila ada produk terpilih yang
  barisnya belum lengkap `[usulan, 16 Nov 2026]`.

**US-1.2** Sebagai Manager CK, saya ingin mencatat hasil batch hari ini, supaya waste langsung
diketahui.

- Kartu produk dari rencana hari itu muncul otomatis. Produk yang bisa dipilih hanya yang
  `Jenis_Produk = Produksi`, dan selalu **dipilih dari daftar**, tidak diketik bebas (keputusan 35).
- **Isian hasil tetap SATU: hasil real per batch** (`Hasil_Aktual`) `[owner, 15 Nov 2026]`. Semua
  pembanding di bawah dihitung server dari angka itu; PIC tidak mengisi angka tambahan.
- **Waste dinilai berlapis** `[owner, 15 Nov 2026]`, karena satu pembanding tidak cukup:

| Lapis | Pertanyaan yang dijawab | Hitungan | Diisi oleh |
|-------|-------------------------|----------|------------|
| 1. Susut proses | Apakah bahan menyusut lebih dari biasa saat diproses (ayam dibersihkan, dimasak)? | `Faktor_Susut_Pct` per bahan di resep (US-1.8), diukur owner dari berat sebelum dan sesudah proses | Owner, di menu Acuan, berkala. **Bukan** isian tiap batch |
| 2. Selisih terhadap standar | Apakah penyangga dalam hasil standar M masih utuh? | `Selisih_Standar = Hasil_Aktual − Hasil_Standar × batch`. Positif = penyangga utuh; negatif = penyangga habis dan HPP aktual naik di atas HPP standar | Server |
| 3. Tren batch terakhir | Apakah hasil turun dibanding kebiasaan produk ini? | `Waste = Baseline × batch − Hasil_Aktual`; `Waste_Pct = Waste ÷ (Baseline × batch) × 100` | Server |

- **Baseline** = median `Hasil_Aktual` per batch dari **5 batch terakhir** produk itu yang QC-nya
  Lolos dan Sesuai resep = Ya. Rantai cadangan bila datanya belum cukup `[usulan]`:
  1. kurang dari 3 batch memenuhi syarat → `Hasil_Real_Awal` (angka real dari Excel, hanya awalan);
  2. `Hasil_Real_Awal` kosong → pakai hasil standar (M), dan log diberi tanda "acuan belum real".
- Chip waste: hijau bila `Waste_Pct` ≤ `Toleransi_Waste_Pct` produk itu (awal 5%, per produk, bukan
  satu angka untuk semua), kuning di atasnya. Waste **negatif** (hasil lebih banyak dari kebiasaan)
  **boleh** dan tidak diblokir; ditampilkan dengan chip info biru, bukan merah
  `[owner, 12 Nov 2026]`. Ini berbeda dari `Selisih_Standar` positif, yang normal dan tidak diberi chip.
- Bila baseline dan hasil standar sama-sama kosong atau 0 (contoh nyata: CK-Adonan Wonton sebelum M
  diisi), waste dan waste % ditampilkan "-", log **tetap bisa disimpan**, dan produk itu masuk daftar
  "data belum lengkap" `[usulan]`.
- Log mencatat **versi resep** yang dipakai (`ID_Versi_Resep`), diambil dari rencana bila ada, kalau
  tidak dari versi yang aktif saat log disimpan `[usulan]`. Mengaktifkan versi baru tidak mengubah
  log lama.
- Simpan ditolak bila Sesuai resep = Tidak atau QC = Tidak Lolos tanpa catatan.
- Log boleh **Simpan Draf** lalu dilanjutkan nanti `[majoo]` `[owner, 16 Nov 2026]`. Kolom
  `Status_Dokumen` = `Draf` atau `Tersimpan`. **Draf belum mengikat**: tidak memotong stok (fase 2),
  tidak menulis `HPP_Aktual` dan `Margin_Aktual`, tidak dihitung dalam baseline 5 batch, dan tidak
  membuat produk hilang dari kartu "belum dicatat" hari itu. Semua itu baru terjadi saat **Simpan**.
  Draf boleh diubah bebas, dan boleh di-Void seperti baris lain. Validasi catatan wajib (di atas)
  hanya berlaku saat Simpan, bukan Simpan Draf. **Saat Simpan Draf hanya produk, tanggal, dan jumlah batch yang wajib**; hasil real, QC, dan
  catatan boleh kosong dan baru diperiksa saat Simpan `[owner, 16 Nov 2026]`. Aturan Draf yang sama berlaku untuk **Lanjutan
  packing** (US-1.3) dan **produk di luar rencana** (US-1.4).
- **Satu baris rencana punya satu Log olah** `[usulan, 16 Nov 2026]` (kunci: `ID_Rencana` + `ID_Produk` +
  `Tipe_Log = Olah`). Kartu produk hari itu **mengikuti keadaan Log-nya**: belum ada → formulir
  baru ("Catat hasil"); ada **Draf** → membuka Draf itu ("Lanjutkan"); ada **Tersimpan** → membuka Log
  itu **dalam mode ubah** ("Ubah log"), **bukan** formulir baru. Server menolak Log olah kedua untuk
  baris rencana yang sama, sehingga klik ganda atau dua orang menyimpan bersamaan tidak menggandakan
  potongan stok maupun `HPP_Aktual`. Mengubah Log Tersimpan memakai aturan koreksi US-2.2 (selisih jadi
  baris `Koreksi`, bukan menimpa diam-diam) dan mengisi `Diubah_Oleh`.
- Status mengikuti 5 tingkat berurutan: Olah, Menunggu, Packing, QC, Selesai.
- **HPP dan margin tidak ditampilkan di layar Rencana dan Log** `[owner, 13 Nov 2026]`. Keduanya
  dihitung di server dan disimpan ke `HPP_Aktual` dan `Margin_Aktual` saat log disimpan. (HPP
  **standar** hanya tampil di menu Acuan Produksi untuk Owner/Manager, lihat US-1.8.)

**US-1.3** Sebagai Manager CK, saya ingin mencatat hasil packing di hari berikutnya, supaya waste
packing tercatat di hari terjadinya.

- Produk yang belum Selesai muncul di bagian "Lanjutan", dengan tanggal hari olahnya.
- "Belum Selesai" ditentukan dari **baris Lanjutan yang paling baru**, bukan dari baris hari olah.
  Tanpa aturan ini produk akan muncul lagi setiap hari selamanya, karena baris hari olah memang
  tidak pernah diubah `[usulan]`.
- Bagian ini berjudul "Lanjutan dari hari produksi sebelumnya", bukan "dari kemarin", supaya produk
  yang diolah Jumat dan dipacking Senin ikut muncul `[usulan]`.
- Hasil packing membuat **baris baru** `Tipe_Log = Lanjutan_Packing` di hari packing, dengan
  `ID_Log_Asal` menunjuk log olah. Baris hari olah tidak berubah.
- **Satu log olah boleh punya BANYAK baris Lanjutan_Packing**, di hari yang berbeda-beda
  `[berkas]` `[owner, 14 Nov 2026]`. Bukti dari riwayat: "bikin bumbu otentik sunda" tercatat 5x
  sementara "packing bumbu otentik sunda" 6x; "bikin dimsum" 7x dan "packing dimsum" 7x. Jadi satu
  batch produksi memang dipacking beberapa kali, bertahap. Rancangan satu-olah-satu-packing salah.
- Produk dianggap selesai bila **total hasil packing seluruh baris** sudah dicatat dan statusnya
  Selesai, bukan setelah baris Lanjutan pertama `[usulan]`.
- `Waste_Packing = (Hasil_Aktual olah − Hasil_Packing) ÷ Hasil_Aktual olah`, memakai ambang yang sama
  dengan waste olah `[usulan]`. Pembaginya **hasil olah**, bukan hasil resep.
- Bagian Lanjutan tidak menampilkan "Sesuai resep" `[usulan]`.

**US-1.4** Sebagai Manager CK, saya ingin menambah produk di luar rencana, supaya permintaan urgent
tetap tercatat.

- Satu aksi membuat baris `Rencana_Produksi` dan `Log_Produksi` sekaligus.
- Prioritas awal **Urgent** `[usulan]`.

**US-1.5** Sebagai Owner, saya ingin HPP dan margin per batch tersimpan di Sheet, supaya saya tahu
produk dan channel mana yang menguntungkan tanpa menghitung manual.

- **Dua HPP, dipisah sengaja** `[owner, 15 Nov 2026]`, mengikuti praktik standar costing (standar
  untuk biaya, aktual untuk hasil nyata):

| | HPP standar (acuan) | HPP aktual |
|---|---|---|
| Pembagi hasil | **Hasil standar (M)** × batch, dari versi resep | **`Hasil_Aktual`** log itu |
| Dihitung kapan | Saat versi resep diaktifkan (dibekukan bersama harga bahan hari itu) | Tiap log disimpan |
| Dipakai untuk | Menetapkan harga acuan, dan cocok dengan Excel owner | Mengetahui biaya sebenarnya batch itu |
| Disimpan di | `Resep_Versi` | `HPP_Aktual` |

- `HPP_Bahan = Σ(Takaran × Harga_HPP bahan) × Jumlah_Batch`.
- `Add_Cost_Nominal = HPP_Bahan × Add_Cost_Pct` (per produk; di Excel nilainya 0%, 2%, 5%, 10%, 15%,
  atau 20% `[berkas]`). `Total_HPP_Batch` = jumlah keduanya.
- `HPP_Per_Porsi = Total_HPP_Batch ÷ (Hasil ÷ Takaran_Per_Porsi)`; `HPP_Per_Kemasan = HPP_Per_Porsi ×
  Konversi_Per_Kemasan` `[owner, 12 Nov 2026]`. `Hasil` = hasil standar untuk HPP standar, hasil
  real untuk HPP aktual.
- `Selisih_HPP_Pct = (HPP_Aktual_Per_Kemasan − HPP_Standar_Per_Kemasan) ÷ HPP_Standar_Per_Kemasan`.
  Produksi normal biasanya **negatif** (HPP aktual lebih murah, karena hasil real di atas M).
- Margin per baris harga dihitung **dua kali**: `Margin_Standar_Pct = (Harga − HPP_Standar_Per_Kemasan)
  ÷ Harga` dan `Margin_Aktual_Pct = (Harga − HPP_Aktual_Per_Kemasan) ÷ Harga`, memakai snapshot harga
  dari rencana.
- Satu baris `Margin_Aktual` per channel dan tipe harga. Channel tanpa harga untuk produk itu tidak
  menghasilkan baris sama sekali (bukan baris bernilai 0). Harga Retail Online dan Marketplace yang
  masih salinan Retail Offline tetap dihitung tetapi diberi penanda sumber (keputusan 46).
- Harga bahan yang dipakai **ikut di-snapshot** ke `HPP_Aktual`, supaya membuka atau mengedit log lama
  tidak diam-diam memakai harga hari ini `[usulan]`. `HPP_Aktual` hanya dihitung ulang kalau owner
  sengaja menjalankan hitung ulang.
- Resep turunan (Tipe_Baris = Sub-resep) dihitung ulang dari resep utama setiap kali dihitung, maksimal
  **3 tingkat**, dengan penjaga supaya tidak berputar (A menunjuk B, B menunjuk A). Kalau berputar,
  impor atau hitungan berhenti dan melaporkan `[usulan]`.

**US-1.6** Sebagai Owner, saya ingin data master dan riwayat produksi diimpor sekali dari Excel,
supaya sistem langsung terisi.

- Sumber: `data-sumber/CK Stock (4).xlsx` (tidak ikut git). Setelah impor, Sheet jadi sumber utama dan
  Excel tidak disinkronkan lagi `[owner, 12 Nov 2026]`.
- Berkas dibaca **di browser** lewat dialog, dan hanya hasil ringkasnya dikirim ke Sheet — memakai
  pola yang sudah jalan untuk Import Majoo `[kode]` `src/import/Import.js:12`.
- Angka acuan hasil hitung ulang 13 Nov 2026 `[berkas]`:

| Yang diimpor | Jumlah | Catatan |
|--------------|--------|---------|
| Produk dari `HPP Database` | **61** berawalan `CK-`, **55** setelah Old/Riset dibuang, **52** setelah 3 produk usang dikecualikan | Judul kolom di **baris 2**. Dikecualikan atas permintaan owner karena data usang `[owner, 15 Nov 2026]`: **CK-Makaroni Pedas, CK-Basreng, CK-Dimsum MBG** |
| Produk **tanpa** awalan `CK-` | 3: "Bumbu Kuah Creamy Kerry", "Resep Lama", "Riset" | **"Bumbu Kuah Creamy Kerry" tampaknya produk sungguhan.** Penyaringan tidak boleh memakai awalan `CK-` saja, atau produk ini hilang tanpa suara. Dilaporkan untuk diputuskan owner |
| Bahan dari `Stock Master-CK` | **163** baris bernama, **110** ber-SKU, **53 tanpa SKU**; **140** berharga HPP lebih dari 0 (142 sel terisi, 2 di antaranya bukan harga) | Judul kolom di **baris 2**. **[Diubah keputusan 142]** Baris di bawah judul **"Item Lama"** (baris 144, 24 bahan) tidak diimpor, **[Diubah keputusan 143]** begitu juga 17 baris produk CK di baris 3 sampai 22 (SKU `CK6_xx`), jadi yang diimpor **122** bahan (74 ber-SKU, 48 tanpa SKU; 119 berharga HPP). `ID_Bahan` dibuat sistem (BHN-nnnn); SKU hanya atribut opsional `[owner, 15 Nov 2026]` |
| Baris BOM | **292** baris bahan, **106** nama bahan unik (99 untuk produk aktif) | |
| Pencocokan bahan resep ke master (produk aktif, 99 bahan unik) | **63** persis dan ber-SKU · **23** ada di master tetapi **SKU kosong** (contoh: Air Galon) · **3** beda huruf besar/spasi saja · **9** baris "Liat Resep X diatas" (bukan bahan, jadi sub-resep) · **1** benar-benar tidak ada: "Kulit sisa produksi Minyak Bawang" | Pencocokan memakai nama yang dinormalkan (huruf kecil, spasi dirapikan) terhadap **semua 163 baris**, bukan hanya yang ber-SKU. 23 + 1 = 24, sehingga angka "24" di dokumen lama sebenarnya benar; yang keliru adalah label "tidak ada di Stock Master" (keputusan 45). Hanya yang **benar-benar tak cocok** dilaporkan sebagai daftar |
| Riwayat `Produksi Harian` | **114** baris bernama, **69** ada Hasil Aktual | Judul kolom di **baris 3**. 45 baris tanpa hasil dilewati dan dilaporkan |
| Tanggal berupa teks | **27** baris, contoh "01-okt-2026" | Nama bulan Indonesia; perlu tabel bulan sendiri (Agu, Okt, Des), bukan pembaca tanggal bawaan |

- Riwayat masuk sebagai `Tipe_Log = Riwayat_Impor`: tanpa rencana, tanpa snapshot harga, jadi tanpa
  HPP dan margin `[owner, 12 Nov 2026]`.
- **Hasil produksi diimpor sebagai dua nilai berbeda** `[berkas]` `[owner, 15 Nov 2026]`:
  - **Hasil standar** ← kolom **M** "Hasil Produksi" (sudah dibulatkan ke bawah). Masuk ke resep
    versi 1 (`Resep_Versi.Hasil_Standar_Per_Batch`).
  - **Hasil real awal** ← catatan di kolom AB sampai AD, dalam **satuan yang sama dengan M**: baris
    **"Total Produksi"** (gram) untuk produk bersatuan gram atau ml, baris **"Hasil Total"** (pcs)
    untuk produk bersatuan pcs. Masuk ke `Master_Produk.Hasil_Real_Awal`, hanya sebagai awalan
    baseline, tidak pernah ditulis ulang oleh sistem. Jangan memakai "Total Produksi" untuk produk
    pcs: itu berat adonan dalam gram, bukan jumlah pcs.
  - Hasil real awal tersedia untuk **16 produk**. Yang tidak punya dibiarkan kosong, bukan ditebak.
- **Koreksi impor** `[owner, 16 Nov 2026]`: kode impor memuat **satu tabel kecil bernama jelas** (usulan nama
  `PCK_KOREKSI_IMPOR_` di `Produksi CK.js`) berisi nilai data yang diputuskan owner tetapi belum ada di Excel, supaya
  **Excel sumber tidak perlu diedit**. Isi awal **satu butir**: `CK-Adonan Wonton` → hasil standar **24.000 g**,
  sumber "keputusan owner 16 Nov 2026". Aturannya:

  | Keadaan kolom M di Excel | Yang dilakukan impor | Dilaporkan? |
  |--------------------------|----------------------|-------------|
  | **Kosong** | Pakai nilai koreksi | **Ya**: "hasil standar diisi dari koreksi impor" |
  | Terisi, **sama** dengan koreksi | Pakai nilai itu | Tidak |
  | Terisi, **berbeda** | **Pakai nilai Excel** (Excel menang) | **Ya**: selisihnya, supaya owner tahu koreksinya sudah usang |

  Tabel ini hanya untuk **nilai data**, **bukan** ID, email, atau kode akses (aturan `CLAUDE.md` bagian 13 tetap). Tiap
  koreksi yang dipakai dicatat di `Log_Impor` dan di laporan impor, jadi tidak ada angka yang masuk tanpa jejak.
- **Produk kemasan ulang (10 produk)** meminjam M dari induknya dan tidak punya hasil sendiri. Diimpor
  dengan `Jenis_Produk = Kemasan_Ulang` dan penunjuk ke produk induk, bukan dengan hasil standar
  sendiri.
- **18 produk ber-M = 1** (foil, cup sablon, squash, sirup, teh, mie, ceker, dan sejenisnya,
  kemungkinan barang dagang) dan **3 yang belum jelas** (Minyak Goreng, Bubuk Chocholate, Bubuk
  Strawberry) diimpor dengan `Jenis_Produk` **kosong**, supaya tidak muncul di pilihan Rencana dan Log
  sebelum owner mengklasifikasikannya. Dikurangi Makaroni Pedas dan Basreng (dikecualikan), tersisa
  **16 + 3 = 19** yang perlu klasifikasi.
- **Resep versi 1** dibuat otomatis berstatus **Aktif** untuk tiap produk berjenis Produksi, dari data
  `HPP Database`. Baris "Liat Resep X diatas" menjadi baris `Tipe_Baris = Sub-resep` (14 produk turunan,
  **dikonfirmasi owner 15 Nov 2026**).
- **Harga channel diimpor apa adanya** `[owner, 15 Nov 2026]`. Harga Retail Online dan Marketplace di
  Excel masih salinan Retail Offline (20 dari 20 produk); tetap diimpor, dengan
  `Sumber = Salinan Retail Offline, belum diperbarui`. Pengaturan harga yang menggantikannya menyusul.

**Masalah nama produk di riwayat, dan cara menanganinya** `[berkas]` `[owner, 14 Nov 2026]`:

Kolom "Nama Produk" di tab `Produksi Harian` ternyata **teks bebas**, bukan nama produk. Dari 114
baris, hanya **3** yang memakai nama resmi. Sisanya kalimat seperti "bikin premix favorit 2 resep",
"packing dimsum", "rebus tulang", "bikin dimsu 10 resep" (salah ketik), bahkan "bikin bakso ayam dan
keju" (dua produk dalam satu baris). Owner mengakui ini kelemahan Sheet: tim CK bisa menulis bebas
tanpa aturan baku.

Penanganannya **opsi A** `[owner, 14 Nov 2026]`:

- Owner mengisi **satu tabel padanan sekali saja**, sekitar 25 baris: teks yang biasa dipakai tim →
  `ID_Produk` resmi. Contoh: "premix favorit" → `CK-Premix Seblak Favorit Ngambek`.
- Tabelnya disimpan sebagai tab `Padanan_Riwayat` (Teks_Asli, ID_Produk, Catatan) supaya impor bisa
  dijalankan ulang dan hasilnya sama.
- Polanya cukup teratur (`bikin <nama> <N> resep`, `packing <nama>`), jadi impor **mengupas** awalan
  "bikin"/"packing" dan akhiran "<N> resep" lebih dulu, lalu mencocokkan sisanya ke tabel padanan.
  Karena itu bebannya 25 baris padanan, bukan 114.
- Baris yang **tidak cocok** tetap diimpor dengan `ID_Produk` kosong, teks aslinya disimpan di
  `Catatan`, dan **dilaporkan sebagai daftar** supaya owner bisa melengkapi padanannya kapan saja.
- Baris berisi **dua produk** ("bikin bakso ayam dan keju") tidak dipecah otomatis. Dilaporkan untuk
  dipisah manual atau dibiarkan tanpa `ID_Produk`.
- Angka "<N> resep" di dalam teks **tidak dipakai** sebagai jumlah batch. Yang dipakai kolom
  `Jumlah_Batch`. `[perlu dicek saat impor]` apakah keduanya pernah berbeda — kalau ya, dilaporkan.

**Di sistem baru, nama produk tidak boleh diketik bebas** `[owner, 14 Nov 2026]`. Produk selalu
**dipilih dari daftar** `Master_Produk` (pola "Atur Barang"), baik di Rencana, di Log, maupun saat
menambah produk di luar rencana. Yang bebas diketik hanya kolom `Catatan`. Ini akar masalah yang
membuat riwayat 114 baris sulit dipakai, jadi tidak boleh terulang.

**Yang tidak diimpor dan sifat impor:**

- **11 tab resep berbentuk bebas tidak diimpor** dan tetap di Excel `[owner, 13 Nov 2026]`: `Air Teh`,
  `Air Gula`, `Seblak`, `Kuah Basic`, `Kuah Kaldu`, `Kuah Dasar Seblak`, `Prepare Mie Jebew`,
  `DIMSUM MBG`, `HPP CK`, `R&R`, `Copy of Resep`. Begitu juga salinan lama (`HPP Database-Old`,
  `RIRIM HPP`, `Copy of Reseller`).
- Impor aman dijalankan ulang, dan tiap kali dicatat di `Log_Impor`.

**US-1.7** Sebagai Owner, saya ingin menu ini hanya terbuka dengan kode, supaya HPP dan margin tidak
terbuka untuk semua staf.

- Kode disimpan di tab Parameter dan divalidasi di server `[kode]` `src/operations/Logistik.js:121`.
- Setelah **5** kode salah, **browser itu** terkunci **10 menit**; tombol Periksa Kode mati dengan hitung mundur; perangkat lain tetap bisa masuk (keputusan 147; sebelumnya 8 kali untuk semua orang `[kode]`).
- Kode Owner dan Manager selalu lolos `[kode]` `hoPeran_`.
- Bila kode belum diisi di Parameter, muncul pesan yang jelas.
- ~~Setelah kode benar, pencatat memilih namanya dari daftar di Parameter.~~ **Diganti keputusan 86 (23 Nov 2026)**: pencatat dikenali dari kode per orang.
- Peran dibaca dari kode yang dimasukkan: kode CK biasa = pencatat; kode **Owner atau Manager** =
  peran `owner` / `mgr` `[kode]` `hoPeran_`. Peran ini menentukan apa yang terlihat di US-1.8.

**US-1.8** Sebagai Owner atau Manager, saya ingin menyusun dan mengubah resep di menu **Acuan
Produksi**, supaya resep punya riwayat versi dan HPP acuan bisa dilihat tanpa mengedit Sheet.
`[owner, 15 Nov 2026]`

Menu ini baru. Sebelumnya resep hanya tab `BOM` yang diubah lewat Sheet, dan itu membuat versi resep
tidak tercatat sehingga Log lama bisa salah mengacu. Pola layar meniru "Acuan Produksi Stok" di Majoo
(template sumber → hasil) `[majoo]`, tetapi lebih kaya: sub-resep, add cost, faktor susut, versi.

**Siapa boleh apa** `[owner, 15 Nov 2026]`:

| Aksi | Pemegang kode CK biasa (PPIC, Manager CK) | Peran owner / mgr |
|------|-----------------------------------|-------------------|
| Melihat daftar acuan dan isi resep | Ya (tanpa angka biaya) | Ya |
| Membuat dan mengubah **Draf** (pensil di daftar) | Ya | Ya |
| **+ Acuan Baru** (membuat produk baru) | **Tidak** | Ya |
| Melihat **HPP standar** | **Tidak** | Ya |
| **Mengaktifkan** versi | **Tidak** | Ya |

**Layar**

1. **Daftar acuan** `[majoo]` `[owner, 16 Nov 2026]`: produk berjenis Produksi. Kolom: nama, **ringkasan
   bahan** ("A, B, +2 bahan"), versi aktif, hasil standar, dan penanda bila ada Draf yang belum
   diaktifkan. Ada kotak **Cari** (nama produk atau bahan). Produk `Kemasan_Ulang` tampil hanya-baca
   dengan penunjuk ke induknya.
   - Tombol **+ Acuan Baru** (hanya `owner` / `mgr`): meminta nama produk, satuan hasil, dan hasil
     standar, lalu membuat **satu baris `Master_Produk`** (`Jenis_Produk = Produksi`, ID baru dibuat di
     `LockService`) **sekaligus Draf versi 1** yang langsung terbuka di layar Edit. Nama yang sudah ada
     ditolak. Produk yang sudah ada tetap bisa dibuat acuannya lewat impor.
   - **Ikon pensil** di tiap baris `[majoo]`: membuka **Draf yang sudah ada** untuk produk itu; bila
     belum ada Draf, server membuat **Draf baru dari salinan versi Aktif** lalu membukanya. Versi
     Aktif **tidak pernah ditimpa**: perubahan baru berlaku setelah `owner` / `mgr` menekan Aktifkan
     (keputusan 54).
   - Data produk (nama, jenis, satuan hasil, takaran per porsi, konversi kemasan, toleransi waste)
     **tidak diedit dari menu ini**; tetap lewat Sheet.
2. **Edit resep** (selalu bekerja pada Draf):
   - Kepala: **Hasil standar per batch** (kolom M, angka yang dibulatkan ke bawah) beserta satuannya,
     dan `Add_Cost_Pct`. `Takaran_Per_Porsi` dan `Konversi_Per_Kemasan` tampil hanya-baca (milik
     `Master_Produk`, diubah lewat Sheet).
   - Daftar bahan, dipilih dengan pola **"Atur Barang"** dari `Master_Bahan` `[majoo]`. Per baris:
     takaran, satuan, jenis bahan (baku / kemasan), dan **faktor susut** (di bawah). Baris sub-resep
     memilih produk lain.
   - Bagian **HPP standar** per batch, per porsi, dan per kemasan, **hanya tampil untuk owner/mgr**,
     dengan selisih persen terhadap versi aktif sekarang.
   - Tombol **Simpan Draf**, dan **Aktifkan** (hanya owner/mgr).
3. **Riwayat versi**: daftar versi produk itu (nomor, status, berlaku dari/sampai, pembuat, pengaktif,
   alasan perubahan). Versi lama dapat dibuka hanya-baca. Tidak ada tombol hapus.

**Aturan**

- **Satu versi Aktif per produk.** Mengaktifkan versi baru otomatis mengubah versi Aktif sebelumnya
  menjadi `Diganti` dan mengisi `Berlaku_Sampai`. Versi Aktif dan Diganti **tidak bisa diedit**; untuk
  mengubah resep, ketuk **pensil** di daftar (Draf baru dari salinan versi aktif, lihat Layar 1).
  **Satu Draf per produk**: ketukan pensil berikutnya membuka Draf yang sama, bukan membuat Draf kedua.
- **Acuan Baru hanya `owner` / `mgr`** karena membuat baris `Master_Produk`; server memeriksanya di
  `apiPckAcuanBaru` `[usulan]`. Membuat atau mengubah **Draf** produk yang sudah ada tetap boleh untuk
  pemegang kode CK biasa (tabel di atas).
- Saat diaktifkan, server **membekukan HPP standar** bersama harga bahan hari itu (`Snapshot_Harga_Bahan`
  di `Resep_Versi`). Perubahan harga bahan sesudahnya tidak mengubah HPP standar versi itu, supaya
  tidak ada perubahan diam-diam; HPP standar baru lahir dari versi baru.
- **Alasan perubahan wajib** diisi saat Aktifkan `[usulan]`.
- **Aktifkan ditolak bila ada bahan di resep yang belum punya harga** `[owner, 16 Nov 2026]`: pesannya menyebut bahan mana. Simpan Draf
  tetap boleh (angka yang belum ada tampil "—", bukan 0). Supaya HPP standar yang dibekukan tidak menyesatkan.
- **Produk baru dari Acuan Baru boleh diaktifkan walau takaran per porsi dan konversi kemasan masih kosong** `[owner, 16 Nov 2026]`.
  HPP per batch tetap terhitung; HPP per porsi, HPP per kemasan, dan margin tampil "—" sampai data itu dilengkapi lewat Sheet.
- Rencana dan Log yang sudah ada **tidak berubah** ketika versi baru diaktifkan: tiap Log mencatat
  `ID_Versi_Resep` yang dipakainya (US-1.2).
- Validasi saat Simpan Draf: hasil standar dan takaran lebih besar dari 0; tidak ada siklus sub-resep,
  maksimal 3 tingkat (aturan yang sama dengan US-1.5); satuan baris sesuai satuan bahan.
- **Peringatan (tidak memblokir)** bila hasil standar lebih besar dari `Hasil_Real_Awal` produk itu,
  karena hasil standar seharusnya dibulatkan **ke bawah** dari hasil real `[usulan]`.
- Rumus HPP di server, bukan di layar: angka muncul setelah Simpan Draf, sesuai keputusan 26
  (rumus tidak boleh ada di dua tempat).

**Faktor susut per bahan** (lapis 1 waste, keputusan 43):

- Untuk bahan yang berubah berat saat diproses (ayam dibersihkan, kulit ayam, dimasak), owner
  menimbang bahan **sebelum** dan **sesudah** proses lalu mengisi dua angka itu di baris resep.
  Sistem menghitung `Faktor_Susut_Pct = Berat_Sesudah_Proses ÷ Berat_Sebelum_Proses` dan menyimpan
  `Tanggal_Ukur`.
- Bahan yang ditimbang **ditandai sendiri oleh owner** (`Ditimbang_Proses = Ya`, default Tidak). Daftar
  bahannya adalah tugas owner (`DATA-belum-lengkap.md` bagian K); fitur tetap jalan walau daftarnya
  baru terisi sebagian.
- Diukur ulang **berkala lewat menu Acuan**, bukan diisi tiap batch, sehingga isian Log tetap satu
  angka dan target input 2 menit (S4) tidak terganggu.
- Faktor susut dipakai untuk **menampilkan berat bersih** di daftar bahan Rencana ("Siapkan 7.200 g
  mentah, kira-kira 6.120 g bersih") dan sebagai pembanding bila hasil jadi menyimpang. **Tidak**
  mengubah HPP dan **tidak** mengubah potongan stok, supaya biaya tidak terhitung dua kali.
- **Asumsi yang harus dicek saat impor** `[perlu dicek]`: `Takaran` di Excel adalah berat **sebelum**
  proses (berat beli), sehingga HPP-nya sudah memuat susut. Kalau ternyata berat sesudah proses,
  faktor susut perlu dipakai untuk menghitung ulang kebutuhan bahan mentah.

**US-1.9** Sebagai Manager CK atau Owner, saya ingin melihat daftar Log yang sudah tercatat, supaya bisa
mencari dan membuka ulang riwayat produksi tanpa membuka Sheet. `[majoo]`
`[owner, 16 Nov 2026]`

Pola layar meniru "Daftar Produksi Stok" di Majoo (daftar riwayat + ikon mata) `[majoo]`.

- Kolom: tanggal, ID Log, produk, hasil aktual (dengan satuan), status (5 tingkat), QC, `Status_Dokumen`
  (Draf diberi penanda), catatan (dipotong, penuh di detail), dibuat oleh.
- **Filter rentang tanggal** (awal: bulan berjalan), kotak **Cari** (produk, ID Log, catatan), halaman
  (10 / 25 / 50 baris), urut terbaru dulu. Log yang di-Void tersembunyi secara awal dan bisa
  ditampilkan lewat pilihan "Tampilkan Void".
- **Ikon mata** membuka detail **hanya-baca**: isian Log, chip waste, `Selisih_Standar`, versi resep yang
  dipakai, dan riwayat Lanjutan packing. **Tidak ada angka biaya** (konsisten dengan US-1.2). Draf
  punya tombol **Lanjutkan** yang membuka kartu Log untuk diisi; Log Tersimpan diubah lewat kartu Log
  (US-1.2; efeknya ke stok mengikuti US-2.2), bukan dari layar ini.
- **Tidak ada tombol Ekspor** `[owner, 16 Nov 2026]`: data sudah otomatis tercatat di Sheet "Produksi CK" (owner bisa membukanya langsung), jadi layar ini cukup untuk dibaca. Respons server tetap **tidak memuat HPP, margin, atau harga**.
- Dapat dibuka pemegang kode CK biasa maupun `owner` / `mgr`.

### 2.3 FASE 2 — Stok CK (pengganti Majoo)

> Fase ini ada karena owner berencana berhenti langganan Majoo **untuk Central Kitchen**
> `[owner, 13 Nov 2026]`. Outlet tetap memakai Majoo sebagai kasir, jadi tab `Majoo_Omzet` dan menu
> Import Penjualan di SSN tidak terganggu.

**US-2.1** Sebagai Inventory, saya ingin mencatat barang yang diterima dari pemasok, supaya stok
bertambah dan harga HPP bahan ikut diperbarui.

- Isian: tanggal, pemasok, nomor faktur (boleh dikosongkan — sistem mengisi otomatis `[majoo]`),
  lalu per bahan: jumlah, satuan, nominal pembelian, catatan.
- **[Diubah keputusan 124, 24 Nov 2026]** Rumus di bawah kini hanya menghasilkan **harga per satuan dasar faktur**; **harga modal bahan** = rata-rata tertimbang (keputusan 124), bukan harga faktur terakhir.
- `Harga_Satuan_HPP = Nominal_Pembelian ÷ Quantity`. Rumus ini **sudah dipakai owner** di tab
  `Helper-Update Price` `[berkas]`, jadi bukan hal baru.
- Boleh juga mengisi harga satuan langsung tanpa nominal dan quantity — di Excel pun banyak baris
  seperti itu `[berkas]` `[usulan]`.
- Bila jumlah diisi dalam **satuan beli** (mis. "2 sak"), sistem menyimpannya dalam **satuan pakai**
  memakai `Isi_Per_Satuan_Beli` (1 sak = 25.000 g). Lihat bagian 6 soal satuan.
- Setiap perubahan harga menulis satu baris `Riwayat_Harga_Bahan` (harga lama, harga baru, selisih,
  % naik) — meniru dua tab riwayat yang sudah ada di Excel `[berkas]` `[owner, 13 Nov 2026]`.
- Baris yang salah **di-Void**, tidak dihapus `[majoo]` `[usulan]`. Nomor yang sudah terpakai tidak
  dipakai ulang.

**US-2.2** Sebagai sistem, saya ingin stok bahan berkurang otomatis saat produksi dicatat, supaya
tidak ada pekerjaan input tambahan di dapur.

- Saat `Log_Produksi` **disimpan (bukan Simpan Draf)**, stok berkurang sebesar `BOM × Jumlah_Batch` dan satu baris
  `Kartu_Stok` ditulis dengan `Jenis = Keluar_Produksi` dan `ID_Rujukan = ID_Log` `[usulan]`.
  **Hanya bila tanggal Log ≥ `Tanggal_Mulai_Stok`** (lihat US-2.7); Log yang lebih tua tidak menyentuh stok.
- Pemakaian nyata yang berbeda dari resep bisa dikoreksi per bahan; koreksinya jadi baris
  `Kartu_Stok` sendiri (`Jenis = Koreksi`) supaya jejaknya tetap ada `[usulan]`.
- Pola ini meniru Majoo: Produksi Stok mengurangi stok sumber dan menambah stok hasil, dengan
  pengaturan "Izinkan Perubahan" `[majoo]`.
- Log yang di-Void mengembalikan stok lewat baris `Kartu_Stok` berlawanan, bukan dengan menghapus
  baris lama `[usulan]`.

**Empat aturan pemotongan stok** `[owner, 14 Nov 2026]` — keempatnya sebelumnya tidak diatur
di PRD mana pun:

> **[Diubah keputusan 134, 24 Nov 2026]** Aturan 1 di bawah kini **hanya** berlaku untuk Log Produksi, Stok Terbuang otomatis Gagal QC, dan Koreksi Pemakaian. Transaksi lain (Stok Terbuang manual, Penjualan CK, dll.) **ditolak saat Simpan final** bila membuat stok minus, dan Void Faktur yang membuat stok minus ditolak.

1. **Stok tidak cukup: dicatat, tidak diblokir.** Saldo **boleh minus**. Simpan tetap jalan, hanya
   muncul peringatan "Stok <nama bahan> jadi minus" dengan angkanya.
   *Alasan*: produksinya sudah terjadi secara fisik. Kalau sistem menolak mencatat, orang berhenti
   mencatat, dan itu lebih merugikan daripada saldo minus. Saldo minus justru **tanda** ada Terima
   Barang yang belum dicatat, jadi berguna sebagai alarm. Bahan bersaldo minus masuk daftar
   peringatan yang sama dengan bahan di bawah Min.
2. **Sub-resep diproduksi dulu, lalu stoknya dipakai produk induk** `[owner, 14 Nov 2026]`.
   `Master_Produk` dapat satu kolom `Disimpan_Sebagai_Stok` (Ya / Tidak), dan kode pemotongan stok
   membacanya sejak hari pertama:

   | Nilai | Yang dipotong saat produk induk diproduksi |
   |-------|--------------------------------------------|
   | **Ya** — **default untuk semua produk yang dipakai sebagai sub-resep** | Stok produk sub-resep itu sendiri, dan penelusuran **berhenti** di situ |
   | **Tidak** | Ditelusuri terus ke bahan mentah penyusunnya |

   **Alur yang benar menurut owner**: Adonan Wonton **diproduksi dulu sebagai batch tersendiri**
   (bahan mentahnya dipotong di situ), baru setelah selesai dipakai untuk CK-Wonton (yang dipotong:
   stok Adonan Wonton). Jadi bukan satu langkah di tengah resep.

   **Bahaya yang dihindari**: kalau sub-resep dipotong *dan* bahan mentahnya juga dipotong, bahan
   mentah berkurang **dua kali** — sekali saat adonan dibuat, sekali saat Wonton dibuat — dan baru
   ketahuan saat opname. Satu baris BOM hanya boleh memotong satu kali.

   **Kenapa default-nya "Ya", bukan "Tidak"**: pilih kesalahan yang berisik, bukan yang sunyi. Kalau
   "Ya" ternyata salah, stok sub-resepnya turun sampai minus dan peringatan dari aturan 1 langsung
   memberi tahu. Kalau "Tidak" ternyata salah, bahan mentah terpotong dua kali tanpa tanda apa pun
   sampai opname berikutnya.

   **Syarat untuk tiap produk ber-"Ya"**: produk itu wajib punya rencana dan log produksinya sendiri,
   supaya stoknya terisi. Konsekuensi langsung: **CK-Adonan Wonton wajib punya angka Hasil Produksi**
   — sekarang kosong di Excel (`DATA-belum-lengkap.md` bagian A). Tanpa itu, batch-nya tidak bisa
   dicatat sama sekali. Ini naik dari "HPP tidak bisa dihitung" menjadi **penghalang**.

   Penelusuran tetap memakai batas 3 tingkat dan penjaga anti-putar yang sama dengan hitungan HPP
   (US-1.5).

   **Catatan: 14 baris turunan ada dua jenis berbeda** (`DATA-belum-lengkap.md` bagian D), dan
   keduanya tetap "Ya" tetapi karena alasan berbeda:

   | Jenis | Contoh | Kenapa "Ya" |
   |-------|--------|-------------|
   | Sub-resep sungguhan | CK-Wonton ← Adonan Wonton; CK-Bakso Keju dan CK-Tahu Bakso ← Bakso Ayam | Induknya memang diproduksi sebagai batch sendiri |
   | **Kemasan ulang** | CK-Wonton 10pcs ← Wonton; CK-Dimsum 10pcs ← Dimsum; CK-Minyak Bawang 150ml dan 250ml ← Minyak Bawang; CK-Saos Mentai 70g dan 250g ← Saos Mentai | Ini bukan resep baru, hanya memindahkan produk jadi ke kemasan lain. Jelas memakan stok produk induknya |

   Tiap dari 14 baris tetap dicocokkan satu per satu dengan owner sebelum impor, karena ada yang
   mungkin benar-benar dibuat di tempat — contoh yang perlu dicek: "CK-Dimsum Goreng Keju ← Adonan
   Wonton (tanpa daun Pre)", yang resepnya diubah sedikit.
3. **Dipotong saat Log Produksi disimpan**, bukan saat Rencana dibuat dan bukan lewat form Keluar
   Bahan terpisah. Akibatnya saldo sistem lebih besar dari kenyataan selama bahan sudah diambil
   tetapi log belum disimpan. **Owner menerima konsekuensi ini**: log paling lambat disimpan
   keesokan harinya, jadi selisihnya maksimal satu hari dan jumlah stok di sistem tetap aman
   `[owner, 14 Nov 2026]`. Tidak ada penahanan (reservasi) stok di tahap Rencana.
4. **Log yang diubah menghasilkan baris selisih, bukan baris lama yang ditulis ulang.** Kalau jumlah
   batch diubah dari 2 jadi 3, sistem menulis satu baris `Kartu_Stok` baru sebesar kekurangannya
   (`Jenis = Koreksi`, `ID_Rujukan` = ID log yang sama). Baris pemotongan yang lama **tidak diubah
   dan tidak dihapus**.
   *Alasan*: `Kartu_Stok` adalah buku besar. Kalau barisnya boleh diubah di tempat, aturan "saldo =
   jumlah seluruh baris" tidak bisa diperiksa lagi (skenario uji 19), dan jejak siapa mengubah apa
   hilang. Ini juga sejalan dengan Void yang memakai baris berlawanan, bukan hapus.

**US-2.3** Sebagai Inventory, saya ingin menghitung stok fisik berkala, supaya saldo sistem tetap
bisa dipercaya.

- Satu opname = satu tanggal, beberapa bahan, dipilih lewat pola "Atur Barang" `[majoo]`.
- Per bahan: `Stok_Sistem` (diisi sistem, hanya-baca), `Stok_Fisik` (diisi orang),
  `Selisih = Fisik − Sistem`, catatan.
- Boleh **Simpan Draf** lalu dilanjutkan nanti `[majoo]`.
- Saat Simpan, saldo `Stok_Bahan` disesuaikan ke `Stok_Fisik` dan satu baris `Kartu_Stok`
  (`Jenis = Opname`) ditulis per bahan.
- `Master_Bahan` punya kolom `Frekuensi_Opname` ("Setiap Hari", "Selasa, Sabtu") supaya opname tidak
  perlu menghitung 110 bahan tiap kali. Kolom ini **sudah ada** di Excel tetapi baru terisi di
  **3 dari 163** bahan `[berkas]` — owner melengkapinya.

**US-2.4** Sebagai Inventory, saya ingin mencatat stok yang terbuang, supaya saldo stok benar dan
penyebabnya ketahuan.

- Berlaku untuk bahan **dan** produk jadi.
- Isian: tanggal, item, jumlah, satuan, alasan (kedaluwarsa, rusak, lainnya), catatan.
- Ini **berbeda dari waste produksi**: waste produksi adalah selisih hasil batch dan tercatat di
  `Log_Produksi`; stok terbuang adalah barang yang dibuang di luar produksi. Majoo hanya punya yang
  kedua, dan itulah sebabnya waste per batch tidak pernah bisa dilihat di Majoo `[majoo]`.
- Baris dibatalkan lewat **Void** `[majoo]`.

**US-2.5** Sebagai Inventory, saya ingin diberi tahu kalau stok bahan menipis, supaya tidak kehabisan
di tengah produksi.

- `Stok_Bahan` punya `Status_Stok`: di bawah Min, normal, atau di atas Max.
- Di layar Produksi CK muncul daftar "bahan di bawah Min" dan "bahan bersaldo minus", langsung saat
  layar dibuka.
- **Email notifikasi dikirim** `[owner, 14 Nov 2026]`. Bentuknya **satu rangkuman harian**, bukan satu
  email per kejadian — kalau dikirim per kejadian, satu sesi produksi bisa memicu belasan email dan
  orang berhenti membacanya. Pola ini sama dengan pemicu harian yang sudah ada (`absTrigHarian`,
  `sbAlpaHarian`, `mtPeriksa`), jadi langkah barunya `stkPeriksaHarian` `[usulan]`.
- Isi email: daftar bahan di bawah Min dan bahan bersaldo minus, masing-masing dengan saldo
  sekarang, Min-nya, dan satuannya. Bila tidak ada yang perlu dilaporkan, **email tidak dikirim**.
- Alamat tujuan dibaca dari Parameter baru `PA_EmailStokCK`, **tidak ditulis mati di kode**:
  - DEV: (alamat email, disimpan di pengaturan aplikasi)
  - PROD: (alamat email, disimpan di pengaturan aplikasi)
- Ini menambah **titik pengiriman email ke-7** di SSN. `CLAUDE.md` bagian 13 butir 4 masih menulis
  "ada 6 titik pengiriman email di kode" — perlu diperbarui saat modul ini dirilis.
- `Min_Stock` baru terisi di **25 dari 163** bahan dan nilainya sudah usang `[berkas]`; owner mengisi
  ulang di fase ini `[owner, 12 Nov 2026]`.

**US-2.6** Sebagai Owner, saya ingin daftar pemasok tersimpan di sistem, supaya penerimaan barang
bisa menunjuk pemasok, bukan mengetik namanya.

- Isian: kode, nama, telepon, email, alamat, kota, keterangan, status.
- **Nomor rekening pemasok TIDAK disimpan** `[owner, 14 Nov 2026]`. Majoo menyimpannya `[majoo]`,
  tetapi sistem ini tidak memerlukannya untuk apa pun, jadi tidak ada gunanya menyimpan data yang
  harus dijaga. Kalau nanti terbukti perlu, dibahas lagi.
- Diisi lewat impor template Excel sekali, lalu ditambah lewat Sheet `[majoo]` `[usulan]`.

**US-2.7** Sebagai Owner, saya ingin memulai stok dari hasil opname terakhir, supaya tidak perlu
memindahkan riwayat Majoo.

- **[Diubah keputusan 148]** tidak ada ekspor Majoo; Supplier dan stok awal mulai kosong, stok awal lewat Stok Opname awal di sistem. ~~Hanya **stok awal** dan **daftar pemasok** yang dipindah `[owner, 13 Nov 2026]`.~~ Riwayat stok,
  pembelian, dan produksi Majoo tidak diimpor.
- Stok awal masuk sebagai baris `Kartu_Stok` dengan `Jenis = Opname` bertanggal hari mulai.
- **`Tanggal_Mulai_Stok`** `[owner, 16 Nov 2026]`: parameter (tab Parameter Master-HR SN, dibuat di
  rilis 2) yang diisi saat stok awal dimasukkan. **Pemotongan stok, baris `Koreksi`, dan pembatalan
  (Void) hanya berlaku untuk Log bertanggal sama dengan atau sesudah tanggal itu.** Log fase 1 yang
  lebih tua **tidak pernah menyentuh stok**, juga saat diedit atau di-Void sesudah fase 2 aktif. Tanpa
  aturan ini, mengedit log lama membuat pergerakan stok pada tanggal yang stoknya belum ada.
- Rilis 2 **tidak menghitung mundur** log fase 1 ke stok. Stok dimulai dari hasil opname, titik.

**Yang TIDAK dibangun di fase 2** `[usulan]`:

> **Diperbarui 23 Nov 2026 (keputusan 65):** butir **Pemesanan ke pemasok (PO)** dan **Faktur** di bawah **digantikan**: PO dan Faktur Pembelian (tanpa pembayaran) masuk cakupan. **Pembayaran faktur (Lunas, Jatuh Tempo, termin) tetap tidak dibangun.** Butir "Mengubah modul Inventory" tetap berlaku.

- **Pemesanan ke pemasok (PO).** Majoo punya Pemesanan Stok dengan diskon, pajak, uang muka, dan
  termin pembayaran `[majoo]`, tetapi SSN sudah punya modul Inventory (Request Jemput Barang) dan
  owner sudah punya cara menghitung order mingguan. Fase 2 hanya mencatat barang yang **diterima**.
- **Faktur dan pembayaran** (status Lunas, Jatuh Tempo, termin). Itu urusan keuangan, bukan stok.
- **Mengubah modul Inventory yang sudah jalan di PROD.** Tab `Log_Request_Barang` hanya punya satu
  kolom "Barang" berupa teks bebas, tanpa jumlah dan satuan `[kode]`
  `src/operations/Inventory.js:16`, jadi tidak bisa dipakai sebagai sumber angka stok. Dibiarkan apa
  adanya.

### 2.4 dan 2.5 — DIBATALKAN (keputusan 78, 23 Nov 2026)

Packing terpisah, Kirim, Ketahanan pangan, Master plastik, Penjualan & omzet CK per channel, Proyeksi Kebutuhan, Dashboard produktivitas, dan Harga Marketplace **dihapus dari cakupan**. Isi lama disimpan di **Lampiran D (ide nanti)**. Status "Packing" sebagai salah satu dari 5 tingkat status Log, beserta isian Hasil packing, **tetap** (fase produksi). Rekap packing dilihat di **Log Produksi dan Daftar Log**.

### 2.6 Non-Goals (seluruh program)

- **Kasir dan penjualan.** Outlet tetap memakai Majoo. `Majoo_Omzet` dan menu Import Penjualan tidak
  diubah `[owner, 13 Nov 2026]`.
- **Stok bahan di 5 outlet.** Hanya stok CK yang pindah ke SSN.
- **Pemesanan ke pemasok, faktur, dan pembayaran** (lihat akhir bagian 2.3).
- **Menu tambah/ubah master bahan dan produk di Web App.** Master bahan dan master produk diubah
  langsung di Sheet, dan Web App membacanya, jadi tambahan di Sheet otomatis muncul di pilihan
  `[owner, 12 Nov 2026]`. **Pengecualian: resep** (daftar bahan, hasil standar, faktor susut) kini
  diubah lewat menu **Acuan Produksi** (US-1.8) karena butuh versi `[owner, 15 Nov 2026]`.
- **Catatan 23 Nov 2026:** dua butir di atas (**Pemesanan ke pemasok, faktur** dan **menu master bahan**) **digantikan keputusan 65 dan 66**. Yang tetap di luar cakupan: pembayaran faktur, rekening pemasok, dan master produk (tetap lewat Sheet dan menu Acuan).
- **Packing terpisah, Ketahanan pangan, Master plastik, Penjualan & omzet per channel, Proyeksi Kebutuhan, Dashboard produktivitas, Harga Marketplace** `[owner, 23 Nov 2026, keputusan 78]`: tidak dibangun; ide lama di Lampiran D.
- **Memindahkan riwayat Majoo** `[owner, 13 Nov 2026]`.
- **Mengubah `CK Stock (4).xlsx`.** Tetap jadi referensi manual, tidak lagi disinkronkan setelah impor.
- **Produk Old/Riset** dan 11 tab resep bentuk bebas.
- **Input KPI otomatis** dan arsip data lebih dari 6 bulan.
- **Menampilkan HPP dan margin di Web App** `[owner, 13 Nov 2026]`.

### 2.7 Kebutuhan tampilan (design system, 24 Nov 2026)

Semua layar CK **wajib** mengikuti design system di [`mockup/prototipe-semua-fase/DESIGN.md`](mockup/prototipe-semua-fase/DESIGN.md) dan perilaku di prototipe [`mockup/prototipe-semua-fase/index.html`](mockup/prototipe-semua-fase/index.html) (cara mencoba: `README.md` di folder yang sama). Komponen baku juga digambar di `SSN.pen` Paket A (A-01 sampai A-24). Bila PRD dan DESIGN.md bentrok soal tampilan, DESIGN.md menang; bila soal aturan bisnis, PRD menang. Ringkasan aturan yang wajib dicek QA:

| Aturan | Keputusan |
|---|---|
| Kartu putih di latar abu `#F2F3F5`; Kembali + judul + nomor + pesan sistem + bagian pertama dalam **satu kartu**, di semua jenis halaman | 96, 111, 128 |
| Tombol Kembali kiri atas, menuju **halaman asal** dan menyebut namanya; filter, paging, gulir dipulihkan | 88, 131 |
| Pesan sistem hilang saat pindah halaman (galat isian tetap sampai diperbaiki) | 132 |
| Huruf kapital tiap kata untuk menu, judul, judul bagian/dialog, label tombol | 135 |
| Format angka: uang `Rp177.776`, angka `22.222` / `1.250,5`, di isian (saat diketik) dan tampilan; nilai simpan murni; nol tampil `0` | 126 |
| Kotak teks bebas sekitar 4 baris (min 120 px) | 127 |
| Tabel: judul, isi, dan isian **segaris** (angka rata kanan); kolom kiri **beku** bila tabel digulir mendatar | 136, 140 |
| Paging baku 25/50/75/100 (default 25) di daftar utama dan tabel detail panjang; dialog dan tabel pendek tanpa paging, digulir | 114 |
| Bar filter satu baris; tanggal pakai pemilih rentang; tombol **Kolom** (panel sakelar) untuk tabel yang kolomnya bisa dipilih | 104, 105, 129 |
| Pengalih tabel bersegmen (`.seg` PROD) bila satu halaman punya beberapa tabel | 137 |
| Halaman **Detail Dokumen** baku untuk 5 dokumen stok; Simpan final dengan popup konfirmasi; nomor di ujung kanan baris isian | 117, 118, 139 |
| Dialog baku (kepala + X, isi, kaki rata kanan); alert di dialog seukuran teks isi; checkbox halus; toggle ON/OFF | 109, 122, 123 |
| Tombol buat/tambah berikon +; tombol bahaya kiri, utama paling kanan; bar aksi form menempel di dasar layar | 98, 110, 115 |

**Prototipe = acuan tampilan dan perilaku, bukan kode siap pakai** (keputusan 141). Dev memindahkannya ke pola `src/ui` (`view-*`, `js-*`, `css`), mengganti data contoh dengan Sheet, dan menaruh pengecekan penting di server (stok minus, nomor dokumen, hak lihat harga, harga modal). Bagian demo (panel review, data contoh, reset) tidak ikut.

---

## 3. AI System Requirements

Tidak berlaku. Modul ini tidak memakai fitur AI. Semua hitungan berupa rumus tetap di Apps Script,
dan hasilnya harus bisa dicocokkan persis dengan hitungan manual owner (ukuran sukses S2).

---

## 4. Technical Specifications

### 4.1 Architecture Overview

```
HP / laptop  -- Web App SSN
   layar Central Kitchen > Produksi CK        (ui/view-pck-*, ui/js-pck)
        |  google.script.run
        v
Apps Script
   src/operations/Produksi CK.js      (fase 1: apiPck*)
   src/operations/Stok CK.js          (fase 2: apiStk*)
        |- cek kode akses              (pola hoAuthModul_, modul 'pck')
        |- baca master + snapshot
        |- FUNGSI HITUNG MURNI  <----- diuji dengan contoh angka, tanpa Sheet
        |     waste, HPP, margin, saldo stok
        |- tulis baris                 (LockService untuk ID)
        v
File Sheet "Produksi CK"  (terpisah, owner-only)        Workbook Master-HR SN
   28 tab, dikelompokkan per fase                         tab Parameter: PA_KodeCK, PA_ProdId,
   (lihat 4.3)                                              PA_ProdLink, daftar pencatat
                                                           Master_Karyawan: daftar PIC tim CK
        ^
        |  impor sekali
   data-sumber/CK Stock (4).xlsx, Marketplace Stock.xlsx
   dibaca DI BROWSER lewat dialog (pola src/import/Import.js)
```

Perbarui Sheet v48 (langkah baru `12ai` sampai `12am`, lihat 4.2) membuat file dan tab fase 1 bila
belum ada, lalu menyimpan ID-nya di Parameter. v49 menambah tab fase 2 lewat langkah `12an` sampai
`12ar`. Semua langkah **idempoten** dan **murah dijalankan ulang**.

**Hitungan dipisah dari baca/tulis Sheet.** Ini syarat, bukan saran: ukuran sukses S2 menuntut
hitungan bisa diuji dengan contoh angka tanpa Sheet, dan skenario uji #2 di bagian 8 adalah satu-satunya
uji yang bisa dijalankan agent tanpa kode akses.

### 4.2 Berkas kode

> Diverifikasi ke kode asli **13 Nov 2026**. Nomor baris bisa bergeser. Nama berkas baru adalah usulan.
> Belum ada `apiPck*`, `PA_KodeCK`, atau `PA_ProdId` di `src/` — jadi tidak ada yang bentrok.

| Berkas | Fase | Keadaan sekarang `[kode]` | Perubahan |
|--------|------|---------------------------|-----------|
| `src/operations/Produksi CK.js` | 1 | belum ada | Seluruh logika fase 1. Fungsi `apiPck*` (Masuk, Init, RencanaSimpan, LogInit, LogSimpan, **LogDaftar**, Impor) dan **`apiPckAcuan*`** (daftar, buka, **baru**, simpan draf, aktifkan, riwayat versi), internal berakhiran `_`. `apiPckAcuanBaru` dan `apiPckAcuanAktifkan` memeriksa peran `owner` / `mgr` di server. Fungsi hitung (waste, baseline, HPP standar dan aktual, margin, faktor susut) dipisah dari baca/tulis Sheet supaya bisa diuji dengan contoh angka |
| `src/operations/Stok CK.js` | 2 | belum ada | Logika fase 2: terima barang, kartu stok, opname, terbuang. Fungsi `apiStk*` |
| `src/tools/Perbarui_sheet.js` | 1 dan 2 | `PB_VER_ = 'v46'` baris 128; langkah didaftarkan lewat `pbLangkah_` (baris 161); nomor terakhir yang terpakai masih `12ah` (v46 tidak menambah langkah; `jam-ck` menghindari `12ai`–`12ar`) | **Rilis 1** (usulan `v48`): langkah `12ai` (file "Produksi CK" + tab `Parameter`, `Log_Impor`), `12aj` (6 tab master), `12ak` (4 tab transaksi), `12al` (parameter baru di Master-HR SN, pola langkah `12u`), `12am` (proteksi). **Rilis 2** (usulan `v49`): `12an` sampai `12ar` (tab stok, parameter email dan tanggal mulai stok, pemicu harian, proteksi). Semua `pbLangkah_(kode, rep, fn, true)`, idempoten (cek tab dan judul dulu). Lihat **R1** |
| `src/operations/Logistik.js` | 1 | `hoAuthModul_` baris 121; `HO_ISI_` baris 105; `HO_CACHE_` baris 106; `logParam_` baris 73; `logFile_` baris 175; `logPasangTab_` baris 198 | Tambah modul `'pck'`: satu entri di `HO_ISI_`, satu di `HO_CACHE_`, pembacaan `PA_KodeCK` di `logParam_`, dan satu cabang pesan "kode belum diisi". **Tanpa entri `HO_CACHE_`, penghitung kode salah akan memakai kunci `undefined`**; tanpa cabang pesan, modul baru jatuh ke pesan Inventory |
| `src/tools/Parameter Gabung.js` | 1 dan 2 | `PAR_ITEM_` baris 29; `PA_KodeLog` offset 33, `PA_LogLink` 34, `PA_LogId` 35, `PA_KodeInv` 36, `PA_KodeOwner` 37, `PA_KodeMgr` 38; `PAR_KODE_` baris 52 | **Rilis 1:** tambah `PA_KodeCK`, `PA_ProdId`, `PA_ProdLink`, daftar pencatat. **Rilis 2:** tambah `PA_EmailStokCK` (masuk blok Email notifikasi, ikut `PAR_EMAIL_`) dan `Tanggal_Mulai_Stok`. **Blok Akses HO tidak punya baris kosong** (106-113 terisi, 115-121 Email), jadi butuh blok baru plus migrasinya |
| `src/import/Import.js` | 1 | `importDialog_()` baris 12; `importLog_()` baris 29; `withLock_()` dipakai baris 51 | **Tidak diubah.** Dipakai sebagai pola: dialog baru untuk impor CK memakai cara yang sama (baca di browser, kirim ringkas) |
| `src/ui/view-ck.html` | 1 | `<div class="grp">Produksi CK</div>` baris 5, dua kartu `.card.soon` di bawahnya | Dua kartu jadi tombol aktif, ditambah **satu kartu baru "Acuan Produksi"** |
| `src/operations/Logistik.js` (peran) | 1 | `hoPeran_` baris 109 hanya mengenal `owner`, `mgr`, `hrd`, `log`, `inv`; `hoModul_` baris 119 memberi owner/mgr tiga menu HO | Untuk US-1.8 perlu tahu peran pemegang kode: **jangan** menambah `'pck'` ke `hoModul_`, supaya menu HO tidak berubah. Cukup fungsi kecil yang memakai hasil `hoPeran_` |
| `src/ui/js-kerangka.html` | 1 | baris 39: `if (a === 'ck') g.push(['Produksi CK', [['soon', 'list', 'Produksi CK']]])` | Satu item "Segera" diganti beberapa item. **Berkas bersama** |
| `src/ui/Index.html` | 1 | 27 token `<?!= include_('ui/…') ?>` | Tambah satu token per berkas baru. **Berkas bersama** |
| `src/ui/view-pck-*.html` (termasuk `view-pck-acuan.html` dan `view-pck-log-daftar.html`), `src/ui/js-pck.html` | 1 | belum ada | `include_` hanya menerima nama `^ui/[a-z0-9-]+$` dan memakai `getRawContent()`. Nama huruf kecil, angka, tanda hubung; **tanpa `<?` atau `?>` di dalamnya** |
| `src/ui/css.html` | 1 | — | Blok baru `.pck-*` |
| `src/core/Code.js` | 1 | `include_` tidak perlu diubah | Hanya bila perlu; sebut di laporan. **Berkas bersama** |

**Dipakai ulang** (jangan tulis dari nol):

| Kebutuhan | Yang sudah ada |
|-----------|----------------|
| Baca xlsx tanpa membebani Apps Script | `importDialog_()` + `ImportDialog.html`: berkas dibaca di browser, hanya hasil ringkas dikirim. Ini **jawaban atas `TBD` "cara impor"** di PRD lama |
| Kode akses + batas salah | `hoAuthModul_`, `hoPeran_`, `hoNorm_` |
| File Sheet terpisah + ID di Parameter | `logFile_`, `logPasangTab_` (pola file "KPI & Log HO") |
| Catat tiap impor | `importLog_()` → tab `Import_Log` |
| Hindari tulis bersamaan | `withLock_()` |
| Daftar PIC tim CK | `P_KataKunciCK` dan pencarian kolom `Master_Karyawan` lewat judul |

> `src/payroll/Central Kitchen.js` adalah **payroll** CK, bukan produksi. Modul ini berkas baru,
> jangan dicampur.

### 4.3 Struktur Sheet

> **26 Nov 2026 (SSN Platform):** untuk Fase 1, bagian ini digantikan skema Postgres di [`skema-fase1.md`](skema-fase1.md). Tabel Sheet di bawah tetap sebagai riwayat dan acuan makna kolom.

File baru **"Produksi CK"**, owner-only, dibuat Perbarui Sheet. Di DEV memakai salinan DEV sendiri
dan **tidak boleh** menunjuk ID PROD.

Aturan yang berlaku untuk semua tab:

- **Judul kolom di baris 1**, dan kode selalu mencari kolom lewat judul, bukan nomor. Ini berbeda dari
  Excel, yang menaruh judul di baris 2 (`Stock Master-CK`, `HPP Database`) atau baris 3
  (`Produksi Harian`) `[berkas]`.
- Data mentah, tanpa formula. Sheet di-protect; input lewat Web App.
- Kunci antar tab memakai **ID**, bukan nama. Di Excel kuncinya nama, dan itulah sebabnya `#N/A`
  berserakan di `Price List` dan `Stock Master-CK` `[berkas]`.
- Baris dibatalkan lewat kolom `Void`, `Void_Oleh`, `Timestamp_Void` — tidak dihapus `[majoo]`.

> **Disusun ulang 24 Nov 2026** mengikuti keputusan 65 sampai 141: tab dikelompokkan **per rilis** (keputusan 79: Fase 1 = stok dan pembelian, Fase 2 = produksi dan penjualan). Semua tab ada di **satu file "Produksi CK"**; rilis 2 menambah tab ke file yang sama. Kolom berlabel `[usulan]` boleh disesuaikan Dev asal maknanya sama.

Aturan tambahan untuk dokumen stok (Purchase Order, Faktur, Opname, Stok Terbuang, Penjualan) `[usulan]`:

- **Satu dokumen = satu baris kepala + beberapa baris barang** di tab `_Baris`. Status dan Void hanya di kepala.
- **Nomor** terbit saat dokumen pertama kali disimpan, format `<awalan>-YYYYMMDD-nnn` (awalan PO, FP, SO, ST, PJ), unik, tidak dipakai ulang, diambil di dalam `LockService` (keputusan 118).
- **Status dokumen**: Draf, lalu status final (Purchase Order: Menunggu / Diproses / Diterima dari Faktur final, keputusan 120; Faktur: Diterima; lainnya: Tersimpan), atau Void. Semua perubahan status ditulis ke `Riwayat_Status`.
- Semua jumlah disimpan **dua kali**: dalam satuan baris (`Qty`, `Satuan`, `Konversi`) dan dalam **satuan dasar** (`Qty_Dasar`), supaya hitungan stok tidak bergantung pada konversi yang kelak berubah.
- Angka disimpan **murni** (tanpa titik ribuan atau "Rp"); format tampil diurus layar (keputusan 126).

**RILIS 1 (v48) — Fase 1: Data Stok, Pembelian, Stok (18 tab)**

| Tab | Kolom |
|-----|-------|
| `Master_Bahan` (disesuaikan keputusan 89, 90, 93, 100) | ID_Bahan (dibuat sistem, BHN-nnnn), SKU (**wajib**, satu daftar unik dengan SKU satuan), Nama_Bahan, Kategori, Satuan 1 sampai 3 (satuan dasar = satuan pertama, dikunci; Konversi, Harga_Beli, SKU per satuan), Harga_HPP (hanya baca, dari Faktur), Tanggal_Harga, Frekuensi_Opname (kustom), Monitor (ON/OFF), Min_Stock (dalam satuan dasar), Status, Dihapus. **Tanpa** Jenis_Bahan, Max_Stock, dan ID_Pemasok (Supplier dipilih di PO dan Faktur) |
| **`Satuan_Bahan`** (keputusan 66, 90, 93, 94) | ID_Bahan, Urutan (1 = satuan dasar, dikunci setelah dipakai), Satuan, Konversi_Ke_Dasar, Harga_Beli, SKU (**wajib**, satu daftar unik dengan SKU bahan), Status. *Harga modal tidak disimpan di sini; layar menghitungnya dari `Stok_Saldo.Harga_Modal` × konversi (keputusan 130)* |
| `Master_Produk` | ID_Produk, Nama_Produk, Kategori, Status, **Jenis_Produk** (Produksi / Dagang / Kemasan_Ulang; **kosong = belum diklasifikasi, tidak muncul di pilihan**), **ID_Produk_Induk** (untuk Kemasan_Ulang), Satuan_Hasil, Takaran_Per_Porsi, Satuan_Takaran, Konversi_Per_Kemasan, Kemasan, Berat_Per_Pcs, Berat_Per_Pack, **Toleransi_Waste_Pct** (awal 5), **Hasil_Real_Awal** (hanya diisi impor, awalan baseline), **Disimpan_Sebagai_Stok** (Ya/Tidak; **Ya** untuk produk yang dipakai sebagai sub-resep, Tidak untuk sisanya), **Monitor** (ON/OFF) dan **Min_Stock** (satuan hasil; keputusan 72), Catatan. **Fase 1 hanya mengisi** ID_Produk, Nama_Produk, Kategori, Status, Jenis_Produk, ID_Produk_Induk, Satuan_Hasil, Kemasan, Konversi_Per_Kemasan, Disimpan_Sebagai_Stok; kolom resep dan hasil diisi impor fase 2 (owner 24 Nov 2026). *`Hasil_Per_Batch` dan `Add_Cost_Pct` pindah ke `Resep_Versi` karena berubah bersama resep* |
| `Master_Supplier` (dulu `Master_Pemasok`, keputusan 91) | ID_Supplier, Nama, Telepon, Alamat, Kota, Keterangan, Status |
| **`Purchase_Order`** (keputusan 85, 116 sampai 120; menggantikan nama `Pesanan_Stok` di Lampiran C) | ID_PO, Tanggal, ID_Supplier, Status, Total, Catatan, Dibuat_Oleh, Timestamp_Buat, Diubah_Oleh, Timestamp_Update, Void_Oleh, Alasan_Void, Timestamp_Void |
| **`Purchase_Order_Baris`** | ID_PO, Urutan, ID_Bahan, Satuan, Konversi, Qty, Qty_Dasar, Harga_Satuan, Subtotal |
| **`Faktur_Pembelian`** (keputusan 65, 71, 121; menggantikan `Terima_Barang`) | ID_Faktur, Tanggal, Sumber (PO / Tanpa PO), ID_PO (kosong bila Tanpa PO), ID_Supplier, Status, Total, Catatan, Dibuat_Oleh, Timestamp_Buat, Diubah_Oleh, Timestamp_Update, Void_Oleh, Alasan_Void, Timestamp_Void |
| **`Faktur_Baris`** | ID_Faktur, Urutan, ID_Bahan, Satuan, Konversi, Qty_Dipesan (salinan dari PO saat Faktur dibuat; kosong bila Tanpa PO), Qty_Diterima, Qty_Dasar, Harga_Satuan, Harga_Per_Dasar, Subtotal. *"Sudah diterima" dan "Sisa" tidak disimpan; dihitung dari Faktur final lain atas PO yang sama* |
| **`Stok_Opname`** | ID_Opname, Tanggal, Status, Catatan, Dibuat_Oleh, Timestamp_Buat, Diubah_Oleh, Timestamp_Update, Void_Oleh, Alasan_Void, Timestamp_Void |
| **`Stok_Opname_Baris`** (keputusan 133) | ID_Opname, Urutan, Jenis_Item (Bahan / Produk), ID_Item, Stok_Sistem (dasar, saat disimpan), **Rincian_Satuan** (teks, mis. `sak=1;kg=2;g=3`, supaya isian per satuan tampil lagi), Stok_Fisik (dasar; kosong = belum dihitung), Selisih (dasar), Catatan |
| **`Stok_Terbuang`** | ID_Terbuang, Tanggal, Status, **Otomatis_QC** (Ya / Tidak), **ID_Log_Rujukan** (untuk Gagal QC, keputusan 138), Catatan, Dibuat_Oleh, Timestamp_Buat, Diubah_Oleh, Timestamp_Update, Void_Oleh, Alasan_Void, Timestamp_Void |
| **`Stok_Terbuang_Baris`** | ID_Terbuang, Urutan, Jenis_Item, ID_Item, Satuan, Konversi, Qty, Qty_Dasar, Alasan (mis. Kedaluwarsa, Rusak, **Gagal QC**), Catatan |
| **`Kartu_Stok`** (buku besar; keputusan 72, 129, 134, 144, 145, 146) | Jenis_Item, ID_Item, Tanggal, **Jenis_Mutasi** (Faktur, Opname, Terbuang, Penjualan, Keluar_Produksi, Hasil_Produksi, Koreksi_Pemakaian, Penyesuaian_Opname `[usulan]` untuk baris otomatis keputusan 144, dan pasangan `Void_<jenis>` masing-masing), **Kolom_Daftar** (Awal / Faktur / Hasil Produksi / Terjual / Terbuang / Pakai Produksi / Selisih Hitung / Telat Input; ditentukan saat ditulis supaya Void dan koreksi plus mengurangi kolom asalnya; Masuk, Keluar, dan Selisih Opname Daftar Stok dihitung dari nilai ini, keputusan 146), Perubahan (± satuan dasar), Stok_Setelah, Jenis_Dokumen, ID_Rujukan, Catatan, Dibuat_Oleh, Timestamp. *Baris tidak pernah diubah atau dihapus; Void dan koreksi menulis baris baru* |
| **`Stok_Saldo`** (dulu `Stok_Bahan`) | Jenis_Item, ID_Item, Saldo (dasar), **Harga_Modal** (rata-rata tertimbang per satuan dasar, bahan saja; keputusan 124), Status_Stok (Normal / Di bawah Min / Minus), Terakhir_Opname, Terakhir_Diperbarui. *Hanya cache saldo terakhir; bila ragu, hitung ulang dari `Kartu_Stok`* |
| `Riwayat_Harga_Bahan` (disesuaikan keputusan 124) | ID_Bahan, Tanggal, ID_Faktur, Harga_Faktur_Per_Dasar, Harga_Modal_Sebelum, Harga_Modal_Sesudah, Selisih, Pct_Naik, Void (Ya bila Faktur-nya di-Void) |
| **`Riwayat_Status`** (keputusan 117) | Jenis_Dokumen, ID_Dokumen, Timestamp, Status, Oleh, Catatan (mis. alasan Void, "Stok Terbuang otomatis · Gagal QC") |
| `Parameter` | Key, Value, Keterangan |
| `Log_Impor` | Timestamp, Oleh, Jenis, Nama_Berkas, Baris_Masuk, Baris_Dilewati, Hasil, Catatan |

**RILIS 2 (v49) — Fase 2: Produksi dan Penjualan CK (10 tab; garis besar, dirinci sebelum Dev fase 2)**

| Tab | Kolom |
|-----|-------|
| **`Resep_Versi`** (baru) | ID_Versi, ID_Produk, Versi, Status (Draft / Aktif / Diganti), Berlaku_Mulai, Berlaku_Sampai, **Hasil_Standar_Per_Batch** (kolom M), Satuan_Hasil, Add_Cost_Pct, HPP_Standar_Per_Batch, HPP_Standar_Per_Porsi, HPP_Standar_Per_Kemasan, Snapshot_Harga_Bahan, Alasan_Perubahan, Dibuat_Oleh, Timestamp_Buat, Diaktifkan_Oleh, Timestamp_Aktif |
| `BOM` | **ID_Versi**, ID_Produk, Urutan, Tipe_Baris (Bahan / Sub-resep), ID_Bahan, ID_Produk_Sub, Takaran, Satuan, **Ditimbang_Proses** (Ya/Tidak, default Tidak), **Berat_Sebelum_Proses**, **Berat_Sesudah_Proses**, **Faktor_Susut_Pct**, **Tanggal_Ukur** |
| `Harga_Jual` | ID_Produk, Channel, Tipe_Harga, Harga, Tanggal_Berlaku, Sumber, Catatan |
| `Rencana_Produksi` | ID_Rencana, Tanggal_Produksi, ID_Produk, **ID_Versi_Resep**, Jumlah_Batch, PIC, Prioritas, Snapshot_Harga, Status_Rencana, Dibuat_Oleh, Timestamp_Buat, Void, Void_Oleh, Timestamp_Void |
| `Log_Produksi` | ID_Log, ID_Rencana, Tanggal, ID_Produk, **ID_Versi_Resep**, Jumlah_Batch, **Hasil_Standar** (M × batch), **Baseline_Hasil**, **Sumber_Baseline** (Tren / Real_Awal / Standar), **Hasil_Aktual** (satu-satunya isian hasil), **Selisih_Standar**, Waste, Waste_Pct, Satuan, Status, **Status_Dokumen** (Draf / Tersimpan), Sesuai_Resep, QC_Status, **QC_Tanggal** (tanggal keputusan QC), **Jumlah_Tidak_Lolos** (keputusan 138), Catatan, PIC, Tipe_Log, ID_Log_Asal, Hasil_Packing, Waste_Packing, Dibuat_Oleh, Diubah_Oleh, Timestamp_Buat, Timestamp_Update, Void, Void_Oleh, Timestamp_Void |
| `HPP_Aktual` | ID_Log, ID_Produk, ID_Versi_Resep, Tanggal, HPP_Bahan, Add_Cost_Pct, Add_Cost_Nominal, Total_HPP_Batch, Hasil_Aktual, HPP_Aktual_Per_Porsi, HPP_Aktual_Per_Kemasan, **HPP_Standar_Per_Kemasan** (dari versi resep), **Selisih_HPP_Pct**, Snapshot_Harga_Bahan, Timestamp_Hitung |
| `Margin_Aktual` | ID_Log, ID_Produk, Channel, Tipe_Harga, Harga, **Sumber_Harga**, HPP_Standar_Per_Kemasan, HPP_Aktual_Per_Kemasan, Laba_Aktual, **Margin_Standar_Pct**, **Margin_Aktual_Pct** |
| `Padanan_Riwayat` | Teks_Asli, ID_Produk, Catatan — tabel padanan ±25 baris yang diisi owner sekali, supaya impor riwayat bisa diulang dengan hasil sama |
| **`Penjualan_CK`** (keputusan 67, 73, 74) | ID_Penjualan, Tanggal, Outlet, Status, Total, Catatan, Dibuat_Oleh, Timestamp_Buat, Diubah_Oleh, Timestamp_Update, Void_Oleh, Alasan_Void, Timestamp_Void |
| **`Penjualan_CK_Baris`** | ID_Penjualan, Urutan, ID_Produk, Satuan, Konversi, Qty, Qty_Dasar, Harga_Satuan, Subtotal |

Mutasi dari rilis 2 (Log Produksi, Koreksi Pemakaian, Gagal QC, Penjualan) ditulis ke `Kartu_Stok` dan `Stok_Saldo` milik rilis 1, jadi **rilis 2 tidak menambah tab stok**.

**Tab lama yang tidak dibuat lagi**: `Terima_Barang` (diganti `Faktur_Pembelian` + `Faktur_Baris`), `Stok_Bahan` (diganti `Stok_Saldo`), `Pesanan_Stok` (diganti `Purchase_Order`). `Log_Produksi` tetap tab tunggal (satu produk per Log).

**[DIBATALKAN, keputusan 78; hanya riwayat, tidak dibuat]** **FASE 3 — Packing, kirim & mutu (7 tab, judul kolom menyusul saat fase dirinci)**. `Penjualan_CK` di bawah diganti versi rilis 2 di atas.

`Master_Packing` (ID_Packing, Jenis, Ukuran, Peruntukan, Biaya_Satuan, Total_Cost) ·
`Log_Packing` · `Log_Kirim` · `Stok_Produk` ·
`Penjualan_CK` (Tanggal, ID_Produk, Channel, Qty, Satuan, Harga_Satuan, Omzet, Sumber) ·
`Ketahanan_Pangan` (ID_Uji, ID_Produk, Kemasan, Tanggal_Produksi, Tanggal_Pengujian, Jenis_Kemasan,
Packaging, Variabel_Lain, Durasi_Pengecekan, Hasil, Catatan) ·
`Proyeksi_Kebutuhan` (Tanggal, Outlet, Omzet_Proyeksi, Porsi_Proyeksi, Sumber)

**[DIBATALKAN, keputusan 78]** **FASE 4 — Harga Marketplace (2 tab)**

`Master_Marketplace` (SKU, ID_Produk, Varian, Faktor_Porsi, Min_Pembelian, ID_Packing,
Harga_After_Diskon, Link_Shopee, Tanggal_Sumber_Harga) ·
`Harga_Pesaing` (Tanggal, Pesaing, ID_Produk, Kemasan, Harga, Sumber, Catatan)

Parameter Marketplace (tiga persen biaya, biaya pemrosesan, target 35% dan 27%) masuk tab `Parameter`.

**Dibuat per rilis, bukan sekaligus** `[owner, 16 Nov 2026]`: rilis 1 membuat **18** tab (fase 1), rilis 2
menambah **10** tab (fase 2), total **28** tab (disusun ulang 24 Nov 2026). Fase 3 dan 4 dibatalkan, tabnya tidak dibuat. Lihat **R1**.

Perubahan struktur Sheet tidak ikut git, jadi wajib dicatat juga di `docs/modul/produksi-ck/DEV.md`
saat dibangun.

### 4.4 Integration Points

| Titik | Detail |
|-------|--------|
| Parameter (Master-HR SN) | `PA_KodeCK` (diisi owner), `PA_ProdId` dan `PA_ProdLink` (diisi Perbarui Sheet), daftar nama pencatat (rilis 1); `PA_EmailStokCK` dan `Tanggal_Mulai_Stok` (rilis 2). **Kosongkan `PA_ProdId` dan ganti `PA_EmailStokCK` ke alamat DEV di salinan DEV** |
| Email notifikasi | Satu rangkuman harian stok menipis dan stok minus, lewat pemicu `stkPeriksaHarian`. Alamat dari `PA_EmailStokCK` — DEV (alamat email, disimpan di pengaturan aplikasi), PROD (alamat email, disimpan di pengaturan aplikasi). **Titik pengiriman email ke-7** di SSN; `CLAUDE.md` bagian 13 butir 4 masih menulis 6 |
| Auth | Kode divalidasi di server lewat pola `hoAuthModul_`, modul baru `'pck'`. Kode Owner dan Manager lolos |
| Master_Karyawan | Daftar PIC tim CK yang aktif (belum resign), dicari lewat judul kolom |
| Impor awal | `data-sumber/CK Stock (4).xlsx` dan `Marketplace Stock.xlsx`, dibaca di browser lewat dialog |
| Majoo | **Tidak ada sambungan otomatis.** Majoo tidak punya API di panduan yang dibaca; stok awal dan daftar pemasok dipindah lewat ekspor Excel sekali |
| Modul Inventory | Tidak disambungkan (lihat akhir bagian 2.3) |
| `Majoo_Omzet` | Kemungkinan sumber angka omzet untuk Proyeksi Kebutuhan di fase 3. Isinya belum diperiksa, `TBD` |

### 4.5 Security & Privacy

- Nilai kode akses hanya ada di tab Parameter. **Tidak ditulis di kode maupun dokumen.**
- Tidak ada ID Drive atau email PROD ditulis mati di kode. Salinan DEV memakai file "Produksi CK"
  sendiri.
- File "Produksi CK" hanya bisa diedit akun owner. Input lewat Web App.
- Data HPP, margin, dan harga pemasok dianggap rahasia bisnis, jadi hanya terbuka setelah kode benar.
- **HPP standar dan aktivasi versi resep hanya untuk peran `owner` dan `mgr`** `[owner, 15 Nov 2026]`.
  Server memeriksa peran di **setiap** panggilan `apiPckAcuan*`, bukan hanya menyembunyikan tombol di
  layar, karena layar hanya bisa dipercaya sejauh server menolak permintaan yang tidak berhak.
  Pemegang kode CK biasa (PPIC, Manager CK) tidak pernah menerima angka biaya dalam respons server.
  **`apiPckAcuanBaru`** (membuat produk baru) juga hanya untuk `owner` / `mgr`, diperiksa di server.
  **`apiPckLogDaftar`** tidak pernah memuat HPP, margin, atau harga, untuk
  peran apa pun `[owner, 16 Nov 2026]`.
- **Nomor rekening pemasok tidak disimpan sama sekali** `[owner, 14 Nov 2026]` — lihat US-2.6.
- Tidak ada data pribadi karyawan di modul ini selain nama PIC.
- **Penghitung kode salah disimpan per browser per pintu** (keputusan 147; dulu per pintu untuk semua orang).
  Salah ketik satu orang hanya mengunci browsernya. Lihat **R8**.
- ~~**Nama pencatat tidak terverifikasi**~~ (**gugur oleh keputusan 86**, kode per orang): kode yang benar membuktikan orangnya punya kode, bukan siapa
  dia, jadi siapa pun bisa memilih "Owner" di daftar pencatat. Diterima sebagai keputusan sadar
  karena hak akses memang sama rata `[usulan]`.

---

## 5. Risks & Roadmap

### 5.1 Phased Rollout

Owner belum menetapkan tanggal berhenti langganan Majoo `[owner, 13 Nov 2026]`, jadi tiap fase dibuka
oleh kesiapan, bukan tanggal. Rilis dipecah **dua, lalu menyusul** `[owner, 16 Nov 2026]`; keputusan
13 Nov "satu paket, sekali jalan" digantikan.

| Rilis | Syarat lanjut |
|-------|---------------|
| **Rilis 1 (v48, fase 1)** | Kriteria selesai fase 1 (bagian 7) terpenuhi di DEV, tiap langkah Perbarui Sheet **< 60 detik di DEV**, lalu owner uji di PROD |
| **Rilis 2 (v49, fase 2)** | Kriteria selesai fase 2 terpenuhi di DEV; layar stok sudah didesain (Design-Codex, tahap D2); stok awal dan daftar pemasok disiapkan owner; **fase 1 sudah dipakai harian**, sebaiknya cukup lama supaya sebagian produk punya 3 batch atau lebih untuk tren waste `[usulan]` |
| Fase 3 | Rilis 1 dan 2 dipakai sehari-hari di PROD tanpa koreksi manual selama 1 bulan penuh `[usulan]` |
| 4 | Fase 3 jalan; data `Marketplace Stock.xlsx` dilengkapi owner |

### 5.2 Syarat boleh matikan langganan Majoo (daftar centang owner)

Diisi owner sebelum langganan Majoo CK dihentikan. Selama satu butir belum tercentang, Majoo jangan
dimatikan.

- [ ] Saldo `Stok_Bahan` untuk seluruh bahan ber-SKU sudah terisi dari opname awal.
- [ ] `Master_Pemasok` sudah terisi.
- [ ] `Min_Stock` sudah diisi ulang (sekarang baru 25 dari 163 bahan, dan nilainya usang).
- [ ] `Frekuensi_Opname` sudah diisi (sekarang baru 3 dari 163 bahan).
- [ ] Terima Barang sudah dipakai sungguhan minimal 2 minggu dan saldonya cocok dengan hitungan fisik.
- [ ] Satu siklus Stok Opname penuh sudah dijalankan di SSN, dan selisihnya bisa dijelaskan.
- [ ] Sudah diputuskan bagaimana barang kiriman CK masuk ke stok Majoo outlet (lihat **R7**).
- [ ] Laporan yang biasa dibaca owner dari Majoo sudah ada gantinya, atau sudah dinyatakan tidak perlu.

### 5.3 Technical Risks

| # | Risiko | Dampak | Penanganan |
|---|--------|--------|------------|
| **R1** | **Waktu langkah Perbarui Sheet.** *Versi dokumen ini sebelum 16 Nov 2026 keliru*: ia menyebut "batas 6 menit untuk seluruh pembaruan" dan memperlakukan 368 detik v45 sebagai hampir gagal. Yang benar (`Perbarui_sheet.js:126-218`): Perbarui Sheet berjalan dalam **putaran otomatis**; tiap putaran berhenti rapi sebelum **200 detik** (`PB_ANGGARAN_`) dan memakai batas keras 330 detik berdasarkan lama langkah sebelumnya; jendela memanggil putaran berikutnya sampai selesai. Maka yang harus muat dalam satu putaran adalah **satu langkah**, bukan seluruh pembaruan. Langkah yang membuat waktu habis **dua kali dilewati permanen** (baris 174) | Satu langkah terlalu lama: tab fase 1 atau 2 tidak terpasang dan baru ketahuan di laporan | **Pecah pembuatan tab jadi langkah kecil per kelompok** (`12ai`–`12am`, `12an`–`12ar`), semua idempoten dan murah dijalankan ulang (cek tab dan judul dulu), karena menaikkan `PB_VER_` menjalankan ulang langkah berversi. **Kriteria: tiap langkah < 60 detik di DEV**; bila ada yang > 100 detik, pecah lagi. Laporan Perbarui Sheet mencetak "Waktu per langkah" untuk yang ≥ 2 detik, jadi angkanya terukur saat uji DEV. Perkiraan "< 60 detik" **belum terukur**. Langkah panjang boleh `return 'lanjut'` untuk dilanjutkan di putaran berikutnya. **Impor data bukan bagian Perbarui Sheet**: dialog browser, dipotong per panggilan seperti `Import.js` |
| **R2** | Setelah Majoo mati, `Stok_Bahan` jadi **satu-satunya** sumber stok CK. Salah hitung berarti salah pesan bahan | Produksi berhenti karena bahan habis, atau uang terikat di stok berlebih | Stok Opname masuk fase 2 (bukan ditunda), `Kartu_Stok` menyimpan jejak tiap pergerakan, dan daftar centang 5.2 harus penuh sebelum Majoo dimatikan |
| **R3** | Riwayat Majoo tidak dipindah `[owner]`. Setelah langganan mati, data lama kemungkinan tidak bisa diakses lagi | Perbandingan dengan periode sebelumnya hilang | Sudah jadi keputusan owner. Satu peringatan: **ekspor apa pun yang mungkin dibutuhkan sebelum langganan dimatikan**, karena sesudahnya sudah terlambat |
| **R4** | Data Excel belum lengkap: M kosong untuk CK-Adonan Wonton, hasil real awal kosong untuk 6 produk, 19 produk perlu diklasifikasi (`Jenis_Produk`), 1 bahan tak ditemukan (hasil sampingan), harga Online dan Marketplace masih salinan Retail Offline (diimpor apa adanya bertanda sementara), 3 SKU Marketplace kosong | HPP atau margin sebagian produk tidak bisa dihitung | Impor **melaporkan** tiap butir kosong dan tidak menebak. Daftarnya di `DATA-belum-lengkap.md`. Di layar: bahan tanpa harga diberi tanda "Harga belum ada" dan tidak memblokir Simpan `[usulan]`. Catatan: "24 nama bahan tak cocok" di dokumen lama sebenarnya 23 bahan yang ada di master tanpa SKU + 1 yang memang tidak ada |
| **R5** | Produk **"Bumbu Kuah Creamy Kerry"** tidak berawalan `CK-` | Hilang tanpa suara kalau impor menyaring dengan awalan `CK-` | Penyaringan memakai **daftar Old/Riset**, bukan awalan nama. Semua produk yang dibuang **dilaporkan satu per satu** untuk dicek owner |
| **R6** | Berkas bersama: `Index.html`, `js-kerangka.html`, `css.html`, `Code.js` | Bentrok dengan modul lain | "Pecah Index.html" sudah selesai dan dirilis, jadi lebih aman. Modul lain yang menyentuh berkas itu dijadwalkan berurutan, tidak paralel |
| **R7** | **Kiriman CK ke outlet.** CK keluar dari Majoo, outlet tetap di Majoo. Stok yang dikirim CK harus tetap masuk ke Majoo outlet | Ada yang mengetik dua kali, atau stok outlet melenceng | **Diputuskan** `[owner, 14 Nov 2026]`: fase 3 (Kirim) menghasilkan surat jalan yang dipakai orang outlet untuk input ke Majoo. Sampai fase 3 jalan, ini tetap risiko yang ditanggung, bukan fitur |
| **R8** | Penghitung kode salah per browser, tanpa rem darurat global (keputusan 147) | Orang yang sengaja menebak bisa berganti browser/incognito tanpa batas | Diwarisi dari menu HO. Kalau mengganggu, perbaikannya satu baris di `HO_CACHE_` (kunci per orang), tetapi itu mengubah perilaku menu HO juga — jadi keputusan lintas modul |
| **R9** | Waktu respons Apps Script dan sinyal lemah di dapur | Ukuran sukses S4 ("≤2 menit") gagal | Diukur di DEV dulu `[owner, 14 Nov 2026]`. Simpan sementara di HP (seperti antrean offline Absensi) **tidak dibangun** sebelum terbukti memang perlu |
| **R10** | Satuan hasil campur (gram, pcs, botol, pack) dan satuan bahan bertingkat sampai 3 tingkat | HPP per unit salah kalau konversi keliru | Pakai rumus Excel yang sudah disetujui, dicek dengan 3 produk contoh. Konversi disimpan eksplisit per bahan |
| **R11** | Tiga orang menyimpan bersamaan | ID kembar atau data tertimpa | `LockService` saat membuat ID; `withLock_()` saat menulis |
| **R12** | DEV memakai data asli | Uji menulis ke data nyata | File "Produksi CK" DEV terpisah; `PA_ProdId` dikosongkan di salinan DEV; baris uji diberi catatan "UJI" lalu dihapus |
| **R13** | **Faktor susut baru separuh terspesifikasi** (US-1.8). Asumsi `Takaran` di Excel = berat **sebelum** proses belum terbukti, dan daftar bahan yang ditimbang belum ada | Kebutuhan bahan mentah atau HPP bisa meleset kalau asumsinya salah | Dicek bersama owner saat impor (butir `[perlu dicek]` di US-1.8). Faktor susut hanya informasi dan tampilan berat bersih; **tidak** mengubah HPP dan potongan stok, jadi salah asumsi tidak merusak angka biaya |
| **R14** | **Baseline waste butuh data.** Kurang dari 3 batch memenuhi syarat per produk | Chip waste memakai pembanding kasar (angka real Excel, lalu M) | Rantai cadangan 5 batch → `Hasil_Real_Awal` → M, dan log diberi tanda "acuan belum real" (`Sumber_Baseline`). Membaik sendiri seiring batch bertambah. 6 produk tidak punya angka real awal sama sekali |
| **R15** | **Versi resep menambah kerja dan satu layar** ke rilis 1 | Rilis 1 lebih besar daripada rilis 2 | Keputusan owner (41). Rilis dipecah (keputusan 49) sehingga rilis 1 hanya fase 1. Kalau pengerjaan menu Acuan terasa terlalu besar, menu bisa dirilis menyusul tanpa mengubah PRD, karena Log hanya membutuhkan `ID_Versi_Resep` yang sudah dibuat impor sebagai versi 1. **Cakupan rilis 1 bertambah 16 Nov 2026** (keputusan 54 dan 55): tombol Acuan Baru dan pensil, layar Daftar Log (US-1.9), dan Simpan Draf untuk Log. Tidak ada tab baru, hanya satu kolom `Status_Dokumen`; bila terlalu besar, **US-1.9 yang paling aman digeser** ke rilis menyusul karena tidak ada layar lain yang bergantung padanya |
| **R16** | **Fase 2 dirilis setelah fase 1 dipakai.** Log fase 1 belum memotong stok | Mengedit atau me-Void log lama sesudah fase 2 aktif akan membuat pergerakan stok untuk tanggal yang stoknya belum ada | `Tanggal_Mulai_Stok` (keputusan 51): log bertanggal sebelum itu tidak pernah menyentuh stok, juga saat diedit atau di-Void |
| **R17** | **Struktur `SSN.pen` tidak diketahui** oleh dev, qa, dan penulis dokumen (berkas terenkripsi, tidak bisa dibaca di luar pen.dev) | Design-Codex bisa menimpa variabel atau frame modul lain, atau bentrok dengan gaya yang sudah ada | `BRIEF-DESAIN-CODEX.md` mewajibkan Design-Codex memeriksa dulu (`get_app_state`), memakai ulang, dan **tidak menimpa**. Kontrak untuk dev tetap **teks di `UI.md` dan PNG di `screenshot/`** |

---

## 6. Aturan bisnis & rumus

### 6.1 Fase 1 — hitungan produksi

| Aturan | Isi |
|--------|-----|
| 1 batch | **1 batch = 1× resep penuh.** `Hasil_Standar = Hasil_Standar_Per_Batch × Jumlah_Batch`, dengan `Hasil_Standar_Per_Batch` dari versi resep yang dipakai (di Excel: kolom M "Hasil Produksi") `[owner, 12 Nov 2026]` |
| **Dua arti hasil** | **Hasil standar** (M) = angka yang **sengaja dibulatkan ke bawah** sebagai penyangga waste dan kenaikan harga bahan; dipakai untuk **HPP standar** dan perencanaan. **Hasil real** (`Hasil_Aktual`) = yang diisi di Log tiap batch; dipakai untuk **HPP aktual**. Hasil real normalnya **≥** hasil standar `[owner, 15 Nov 2026]`. Bukti dari Excel, dibandingkan dalam satuan yang sama (gram atau pcs): dari 16 produk yang punya keduanya, **11** punya M < real, **5** sama, **tidak ada** yang M > real; penyangga terbesar 10,4% (Cilok) |
| Hasil real awal | `Master_Produk.Hasil_Real_Awal`, dari catatan Excel (kolom AC, dalam satuan yang sama dengan M). Hanya awalan baseline, **tidak** dipakai sebagai standar |
| Baseline | Median `Hasil_Aktual` per batch dari **5 batch terakhir** produk itu (QC Lolos, Sesuai resep = Ya). Rantai cadangan: kurang dari 3 batch memenuhi syarat → `Hasil_Real_Awal` → hasil standar. `Sumber_Baseline` mencatat yang dipakai: `Tren`, `Real_Awal`, atau `Standar` `[usulan]` |
| Waste (lapis 3, tren) | `Waste = Baseline × batch − Hasil_Aktual`; `Waste_Pct = Waste ÷ (Baseline × batch) × 100`. **Positif = kekurangan** terhadap kebiasaan. Chip hijau bila ≤ `Toleransi_Waste_Pct` produk itu (awal 5%), kuning di atasnya |
| Selisih standar (lapis 2) | `Selisih_Standar = Hasil_Aktual − Hasil_Standar`. **Positif = hasil lebih banyak dari standar** (penyangga utuh); negatif = penyangga habis. Standar costing menyebutnya *yield variance* |
| **Konvensi tanda** | **Dua tanda berlawanan, sengaja**, karena maknanya berbeda: `Waste` positif = rugi; `Selisih_Standar` positif = untung. Sumber referensi memperingatkan konvensi tanda sering berbeda antar laporan, jadi **tiap angka diberi label** di layar dan di judul kolom (jangan menukar satu dengan yang lain) |
| Waste negatif | Boleh dan **tidak diblokir**: hasil lebih banyak dari kebiasaan, ditampilkan chip info biru, bukan merah `[owner, 12 Nov 2026]`. Berbeda dengan `Selisih_Standar` positif yang normal dan tidak diberi chip. Contoh: Bumbu Kencur, M 25.000 g vs real 25.875 g → `Selisih_Standar` +875 g, normal |
| Faktor susut (lapis 1) | `Faktor_Susut_Pct = Berat_Sesudah_Proses ÷ Berat_Sebelum_Proses`, diukur owner per bahan di menu Acuan, hanya bahan bertanda `Ditimbang_Proses = Ya`. Informasi dan tampilan berat bersih; **tidak** mengubah HPP maupun potongan stok `[owner, 15 Nov 2026]` |
| Baseline dan hasil standar kosong | Waste dan waste % jadi "-". Log tetap tersimpan. Produk masuk daftar data belum lengkap `[usulan]` |
| Versi resep | Satu versi `Aktif` per produk; versi lama `Diganti`, tidak dihapus. Log dan Rencana mencatat `ID_Versi_Resep`. Hasil standar, add cost, dan HPP standar semuanya milik **versi**, bukan milik produk |
| `Jenis_Produk` | Hanya `Produksi` yang muncul di pilihan Rencana dan Log. `Kemasan_Ulang` meminjam resep induknya (`ID_Produk_Induk`) dan baru punya form sendiri di fase 3. `Dagang` dan **kosong** tidak muncul |
| HPP bahan | `HPP_Bahan = Σ(Takaran × Harga_HPP) × Jumlah_Batch` |
| Add cost | `Add_Cost_Nominal = HPP_Bahan × Add_Cost_Pct`, **per produk** (0%, 2%, 5%, 10%, 15%, 20% di Excel `[berkas]`). `Total_HPP_Batch` = jumlah keduanya |
| HPP per unit | `HPP_Per_Porsi = Total_HPP_Batch ÷ (Hasil ÷ Takaran_Per_Porsi)`; `HPP_Per_Kemasan = HPP_Per_Porsi × Konversi_Per_Kemasan` `[owner, 12 Nov 2026]`. **`Hasil` = hasil standar untuk HPP standar, `Hasil_Aktual` untuk HPP aktual** `[owner, 15 Nov 2026]`; keduanya disimpan, dan `Selisih_HPP_Pct` membandingkannya. Bukan "Total ÷ Hasil_Aktual", karena satuan hasil bisa gram sedangkan harga jual per kemasan |
| `Hasil_Aktual` = 0 | HPP per unit "-", tidak dibagi nol |
| Pembagi setelah waste packing | Fase 1 memakai `Hasil_Aktual` (sebelum waste packing). Hitung ulang dengan hasil akhir dibahas di fase 3 |
| Margin | Dihitung **dua kali**: `Margin_Standar_Pct = (Harga − HPP_Standar_Per_Kemasan) ÷ Harga` dan `Margin_Aktual_Pct = (Harga − HPP_Aktual_Per_Kemasan) ÷ Harga`, memakai snapshot harga dari rencana. Margin negatif tetap dicatat. "Harga ke Customer" hanya informasi, tidak dihitung margin |
| Snapshot harga jual | Diambil otomatis saat baris rencana dibuat, lalu terkunci. Mengubah jumlah batch tidak mengubahnya; mengganti produk membuat snapshot baru `[usulan]` |
| Snapshot harga bahan | **Ikut disimpan** di `HPP_Aktual`, supaya log lama tidak diam-diam memakai harga hari ini `[usulan]` |
| Resep turunan | Baris `Tipe_Baris = Sub-resep` tidak menyimpan angka biaya, hanya menunjuk produk utama, dan dihitung ulang tiap kali. Maksimal **3 tingkat** (contoh nyata: Wonton 10pcs → Wonton → Adonan Wonton), dengan penjaga anti-putar `[usulan]`. Log yang sudah tercatat tidak berubah |
| Waste packing | `(Hasil_Aktual olah − Hasil_Packing) ÷ Hasil_Aktual olah`, ambang sama dengan waste olah. Pembaginya **hasil olah**, bukan hasil resep `[usulan]` |
| Produk lintas hari | Satu baris di hari olah; waste packing dicatat di **hari packing** sebagai baris `Tipe_Log = Lanjutan_Packing`, `ID_Log_Asal` menunjuk log olah. Baris hari olah tidak diubah |
| "Belum Selesai" | Ditentukan dari baris Lanjutan **terbaru**, bukan dari baris hari olah `[usulan]` |
| Status | 5 tingkat berurutan: Olah → Menunggu → Packing → QC → Selesai. Semua pemakai boleh mengubah, dan **status boleh mundur** (mis. QC balik ke Packing) karena hak akses sama rata; perubahannya tercatat di `Diubah_Oleh` `[owner, 14 Nov 2026]` |
| Catatan wajib | Wajib bila Sesuai_Resep = Tidak atau QC = Tidak Lolos. Default Sesuai_Resep = Ya |
| `Status_Rencana` | Simpan Draf → Draft; Simpan → Aktif; Selesai otomatis bila semua log Selesai `[majoo]` `[usulan]` |
| `Status_Dokumen` (Log) | Simpan Draf → `Draf`; Simpan → `Tersimpan`. Hanya `Tersimpan` yang memotong stok (fase 2), menulis `HPP_Aktual` dan `Margin_Aktual`, dan masuk baseline. Draf yang berubah jadi Tersimpan menjalankan semua itu **sekali**, pada saat Simpan `[owner, 16 Nov 2026]` |
| ID | `RP-YYYYMMDD-nnn` dan `LP-YYYYMMDD-nnn`, urut direset harian, dibuat di `LockService`. Nomor yang sudah terpakai tidak dipakai ulang walau barisnya di-Void `[majoo]` |
| Hapus | Tidak ada hapus. Baris di-**Void** dan tercatat siapa dan kapan `[majoo]` `[usulan]` |
| PIC | Dari `Master_Karyawan` tim CK yang aktif, dicari lewat judul kolom |

### 6.2 Fase 1 — channel harga

Lima channel `[owner, 12 Nov 2026]`, disimpan di satu tab `Harga_Jual` dalam bentuk panjang
`[owner, 13 Nov 2026]`:

| Channel | Tipe_Harga | Sumber di Excel `[berkas]` |
|---------|-----------|----------------------------|
| Outlet | Harga_Jual_Porsi | `Harga Outlet` |
| Retail Online | Grosir, Eceran | `Harga Retail Online` |
| Retail Offline | Beli_Putus, Titip_Jual | `Harga Retail Offline` |
| Horeka | Grosir, Eceran | `Harga FnB` |
| Marketplace | per varian SKU | `Marketplace Stock.xlsx` (fase 4) |

Keuntungan bentuk panjang: menambah channel keenam hanya menambah baris, bukan kolom dan bukan kode;
dan perubahan harga otomatis punya riwayat lewat `Tanggal_Berlaku`.

Peringatan data: di Excel, harga Retail Online dan Marketplace **sama persis** dengan Retail Offline
untuk 20 dari 20 produk, dan nama tabnya sendiri "NeedUpdate" `[berkas]`. Owner mengisi harga yang
sebenarnya, atau menyatakan memang sama untuk sekarang.

### 6.3 Fase 2 — satuan dan stok

**Satuan bertingkat.** Ini jawaban yang ternyata sudah ada di berkas owner: `Stock Master-CK` punya
`Satuan #1`, `Satuan #2`, `Satuan #3` (mis. Pcs → Pack(25pcs)), terpakai di **107 dari 163** bahan
untuk tingkat kedua dan **19** untuk tingkat ketiga; `Price List` punya `Isi per Pack` `[berkas]`.

| Aturan | Isi |
|--------|-----|
| Satuan penyimpanan | Stok **selalu** disimpan dalam `Satuan_Pakai` (gram, ml, lembar, pcs) — satuan yang dipakai resep `[usulan]` |
| Konversi | `Master_Bahan` menyimpan `Satuan_Beli` dan `Isi_Per_Satuan_Beli`. Terima Barang "2 sak" → disimpan 50.000 g |
| Kenapa bukan satuan beli | Kalau stok disimpan per sak, saldonya jadi pecahan seperti "1,8 sak" dan tidak bisa dicocokkan saat hitung fisik |
| Tingkat ketiga | **Cukup dua tingkat** (beli dan pakai) `[owner, 14 Nov 2026]`. Tingkat ketiga pada 19 bahan ditulis di kolom keterangan, tidak jadi kolom konversi sendiri |
| Saldo | `Saldo = Σ Masuk − Σ Keluar` dari `Kartu_Stok`, lalu **dikoreksi ke hasil fisik** tiap Stok Opname `[usulan]` |
| Keluar bahan | Otomatis sebesar `BOM × Jumlah_Batch` saat log produksi disimpan, bisa dikoreksi per bahan `[majoo]` `[usulan]` |
| Stok tidak cukup | **[Diubah keputusan 134]** Log Produksi, Stok Terbuang otomatis Gagal QC, dan Koreksi Pemakaian: **tidak diblokir**, saldo boleh minus dengan peringatan dan angkanya, bahan minus masuk daftar peringatan `[owner, 14 Nov 2026]`. Transaksi lain: **ditolak saat Simpan final** bila saldo pada tanggal dokumen atau sesudahnya jadi minus (Simpan Draf boleh); Void Faktur yang membuat minus ditolak `[owner, 24 Nov 2026]` |
| Sub-resep saat potong stok | `Master_Produk.Disimpan_Sebagai_Stok` = **Ya** (default untuk produk yang dipakai sebagai sub-resep) → potong stok produk sub-resepnya, **berhenti menelusuri**. = Tidak → telusuri ke bahan mentah. Maksimal 3 tingkat, penjaga anti-putar sama seperti HPP. Satu baris BOM hanya memotong **satu kali** `[owner, 14 Nov 2026]` |
| Alur sub-resep | Sub-resep **diproduksi dulu** sebagai batch sendiri (bahan mentah dipotong di situ), baru dipakai produk induk. Jadi tiap produk ber-"Ya" wajib punya rencana dan log sendiri `[owner, 14 Nov 2026]` |
| Kenapa default "Ya" | Kesalahan "Ya" berisik (stok sub-resep minus → ada peringatan). Kesalahan "Tidak" sunyi (bahan mentah terpotong dua kali, baru ketahuan saat opname) |
| Tanggal mulai stok | Pemotongan, `Koreksi`, dan Void hanya untuk Log bertanggal ≥ `Tanggal_Mulai_Stok`. Log lebih tua tidak pernah menyentuh stok. Tidak ada hitung mundur `[owner, 16 Nov 2026]` |
| Waktu pemotongan | Saat Log Produksi disimpan. Tidak ada reservasi di tahap Rencana. Selisih maksimal satu hari, diterima owner `[owner, 14 Nov 2026]` |
| Log diubah | Tulis baris `Kartu_Stok` **selisihnya** (`Jenis = Koreksi`, `ID_Rujukan` = ID log yang sama). Baris lama tidak diubah dan tidak dihapus `[owner, 14 Nov 2026]` |
| Harga HPP bahan | **[Diubah keputusan 124]** Harga modal = **rata-rata tertimbang** per satuan dasar, hanya berubah oleh Faktur final (rumus di keputusan 124). `Nominal_Pembelian ÷ Quantity` (rumus `Helper-Update Price` `[berkas]`) dipakai untuk harga per satuan faktur |
| Riwayat harga | Tiap perubahan harga menulis baris `Riwayat_Harga_Bahan`: harga lama, baru, selisih, % naik `[owner, 13 Nov 2026]` |
| Harga mana yang dipakai BOM | Harga dibaca dari `Master_Bahan` (sumber tunggal). `BOM` **tidak** menyimpan salinan harga `[usulan]` — berbeda dari Excel yang menyalin lewat VLOOKUP |
| Status stok | Di bawah Min, normal, atau di atas Max, dihitung dari `Min_Stock` dan `Max_Stock` |
| Stok terbuang | Berbeda dari waste produksi. Terbuang = dibuang di luar produksi (kedaluwarsa, rusak); waste produksi = selisih hasil batch |

### 6.4 Kapan Telat Input terisi (keputusan 144 dan 146)

**Syarat:** dokumen final (atau Void) yang **tanggalnya sama dengan atau sebelum** opname final barang itu, tetapi **baru disimpan sesudah opname itu final**. Hasil hitung fisik = patokan, jadi sistem menulis penyesuaian kebalikan efek dokumen itu di **tanggal opname** (bukan tanggal dokumen). Contoh di tabel: opname 21 Nov, fisik 90 g.

| No | Kejadian | Contoh | Telat Input | Keterangan |
|----|----------|--------|-------------|------------|
| 1 | Faktur telat diinput | Faktur 20 Nov, +20 g, disimpan 25 Nov | **−20** | Faktur tetap tampil di Masuk (+20) dan harga modal ikut berubah (124); saldo 21 Nov tetap 90 |
| 2 | Stok Terbuang telat dicatat | Terbuang 20 Nov, 5 g, disimpan 25 Nov | **+5** | Terbuang tampil di Keluar (5) |
| 3 | Void Faktur yang dulu sudah masuk sebelum opname | Faktur 18 Nov +20 (disimpan 18 Nov), di-Void 25 Nov | **+20** | Saat dihitung, sistem sudah memuat faktur itu |
| 4 | Void Stok Terbuang yang dulu sudah masuk sebelum opname | Terbuang 18 Nov 5 g, di-Void 25 Nov | **−5** | |
| 5 | Void dokumen yang sendiri telat input (no 1 atau 2) | Faktur no 1 di-Void 26 Nov | kembali **0** | Penyesuaiannya ikut dibalik |
| 6 | Void opname patokan | Opname 21 Nov di-Void | pindah | Telat Input pindah ke opname final berikutnya bila ada; bila tidak ada, hilang dan saldo ikut dokumen |
| 7 | Fase 2: Penjualan CK telat | Jual 20 Nov 10 pcs, disimpan 25 Nov | **+10** | |
| 8 | Fase 2: Log Produksi telat | Log 20 Nov: bahan terpakai 300 g, hasil 50 pcs | bahan **+300**, produk **−50** | |

**Telat Input tetap 0 bila:**

| Kejadian | Alasan |
|----------|--------|
| Dokumen bertanggal **sesudah** opname terakhir | Gerakan biasa (Masuk/Keluar) |
| Dokumen bertanggal sebelum opname tetapi disimpan **sebelum** opname final | Sudah termuat di stok sistem saat dihitung; selisihnya masuk Selisih Hitung |
| Barang belum pernah diopname (selain opname awal impor) | Belum ada patokan |
| Dokumen di hari stok awal impor | Pengecualian keputusan 144: stok awal bukan hasil hitung di hari itu |
| Masih Draf | Draf tidak mengubah stok |

Tanggal sama dengan opname dianggap **sebelum** opname. Tempat melihat: kolom Telat Input di Daftar Stok (periode yang memuat tanggal opname), ringkasan per barang di Detail Dokumen opname, dan baris "Penyesuaian telat input" di Pergerakan Stok. Sistem tidak menilai apakah barang sudah datang sebelum dihitung; penilaian di Owner/SPV.

---

## 7. Kriteria selesai (dipakai QA)

### Fase 1 — Stok dan Pembelian (rilis 1, v48; disusun ulang 24 Nov 2026)

*Pembuatan file dan data awal:*

- [ ] Perbarui Sheet v48 dijalankan **dua kali**: file "Produksi CK" ada dengan **18 tab rilis 1** (bagian 4.3) lengkap dan judul di baris 1, tidak ada tab ganda, `PA_ProdId` terisi satu kali. **Tab rilis 2 belum ada.**
- [ ] Tiap langkah Perbarui Sheet v48 selesai **< 60 detik di DEV** (baris "Waktu per langkah"), tidak ada yang DILEWATI atau waktu habis, dan putaran kedua melewati langkah yang sudah selesai dengan cepat.
- [ ] Impor bahan: **122** baris `Stock Master-CK` masuk (74 ber-SKU + 48 tanpa SKU; keputusan 142 dan 143); 24 baris Item Lama dan 17 baris produk CK tidak masuk, tiap baris punya `ID_Bahan` buatan sistem, dan **Air Galon (tanpa SKU) ikut terbaca**.
- [ ] Impor **daftar produk** (fase 1): 52 produk masuk `Master_Produk` dengan Nama, Kategori, Status, Jenis_Produk, Satuan_Hasil; kolom resep dan hasil **masih kosong**; produk tampil di Daftar Stok dengan stok 0.

*Data Stok (Bahan Baku, Supplier):*

- [ ] SKU bahan dan SKU semua satuan satu daftar unik; kembar ditolak dengan pesan yang menyebut pemakainya (keputusan 94). Nama Supplier kembar ditolak (95).
- [ ] Satuan dasar terkunci setelah dipakai; Min tampil bersatuan dasar (93). Hapus Bahan Baku/Supplier hanya Owner/Manager dan ditolak selama masih dipakai (99).

*Pembelian (Purchase Order, Faktur):*

- [ ] Purchase Order dan dokumen lain boleh langsung Simpan final; Simpan final selalu lewat popup konfirmasi; Simpan Draf tanpa popup; **nomor terbit saat pertama kali disimpan**, unik walau dua orang menyimpan bersamaan (keputusan 118).
- [ ] Status Purchase Order: Menunggu → Diproses (ada Faktur final, masih ada sisa) → Diterima (semua Sisa 0); Faktur Draf **tidak** mengubah status; Void Faktur mengembalikan status (120).
- [ ] Faktur dari PO: semua barang PO tampil tanpa Atur Barang; Sudah diterima + Diterima ≤ Dipesan; **Sisa tidak pernah negatif**; Simpan nonaktif dengan petunjuk bila semua Diterima 0 atau ada yang melebihi (121).
- [ ] Faktur final menambah stok `Qty × Konversi` dalam satuan dasar ("2 sak" → 50.000 g) dan menulis `Kartu_Stok` (Kolom_Daftar = Masuk) serta `Riwayat_Harga_Bahan`.
- [ ] **Harga modal rata-rata tertimbang** sesuai rumus keputusan 124, termasuk saldo 0 atau minus, Void Faktur (hasil = seolah tidak pernah ada), dan Faktur bertanggal mundur (peringatan satu baris). Opname, terbuang, dan penjualan **tidak** mengubah harga modal.
- [ ] Respons server untuk peran tanpa hak lihat harga **tidak memuat** harga beli, harga modal, atau nilai PO/Faktur (diperiksa di respons jaringan, bukan hanya layar; keputusan 80).
- [ ] Cetak Purchase Order A4: logo Seblak Ngambek, tanpa diskon/pajak/sisa tagihan, baris kosong tidak ditulis "-" (119).

*Stok (Daftar Stok, Detail Stok, Opname, Stok Terbuang):*

- [ ] Daftar Stok: `Akhir = Awal + Masuk − Keluar + Selisih Opname` per periode, Min di kanan Satuan, rincian lewat panel Kolom (tersembunyi bawaan) dengan judul dua tingkat; Void Stok Terbuang mengurangi Terbuang (dan Keluar), bukan menambah Masuk (129, 146).
- [ ] Opname −10 g lalu Faktur +20 g bertanggal sebelum opname: saldo tetap = fisik, penyesuaian −20 g tercatat sebagai **Telat Input**; Selisih Opname −30 = Selisih Hitung −10 + Telat Input −20; Detail Dokumen opname menampilkan ketiganya. Dua opname +5 dan −3 dalam satu periode: Selisih Hitung +2 (144, 146, tabel 6.4).
- [ ] `Stok_Saldo.Saldo` sama dengan jumlah `Perubahan` di `Kartu_Stok` untuk 10 barang contoh, dan tetap sama setelah semua uji fase 1 (aturan buku besar).
- [ ] Detail Stok: Stok Sekarang, Harga Modal Rata-rata per semua satuan dalam satu baris (hanya peran berhak), Pergerakan Stok dengan Stok Setelah, ikon mata membuka Detail Dokumen rujukan (130).
- [ ] Stok Opname per satuan: `1 sak + 2 kg + 3 g` tersimpan **27.003 g** beserta `Rincian_Satuan`; dibuka lagi menampilkan isian yang sama; baris kosong = belum dihitung; saldo disesuaikan ke hasil fisik dan selisih tercatat (133).
- [ ] **Stok minus ditolak** saat Simpan final Stok Terbuang manual bila saldo pada tanggal dokumen **atau sesudahnya** jadi minus, dengan galat per baris; Simpan Draf tetap boleh; **Void Faktur** yang membuat minus ditolak (134).
- [ ] Stok Terbuang mengurangi saldo dan bisa di-Void.
- [ ] Barang di bawah `Min_Stock` muncul di peringatan; rangkuman harian ke `PA_EmailStokCK` (bahan di bawah Min dan minus beserta angkanya) **dan** email Inventory tiap 12 jam sampai stok kembali di atas Min (keputusan 89, titik email ke-8) terkirim ke alamat DEV saat di DEV, dan **tidak** dikirim bila tidak ada yang perlu dilaporkan.
- [ ] Tidak ada nomor rekening atau data pribadi Supplier selain nama, telepon, alamat, kota, keterangan di dokumen, log, atau Sheet.

*Tampilan (bagian 2.7):*

- [ ] Kode salah ditolak dan browser itu terkunci setelah 5 kali, tombol Periksa Kode mati dengan hitung mundur sampai kunci lepas, browser/incognito lain tetap bisa masuk (147); Owner dan Manager lolos; Parameter kode kosong memberi pesan yang menyebut Produksi CK (bukan pesan Inventory).
- [ ] Layar jalan di HP 360px dan tablet 768px, **tema terang saja** (mode gelap tidak dipersyaratkan, keputusan 53), tanpa scroll horizontal, tombol minimal 44px.
- [ ] Aturan tampilan bagian 2.7 terpenuhi di 360, 768, dan 1364 px (format angka di isian, kartu pertama, Kembali ke halaman asal, pesan hilang saat pindah halaman, kolom segaris dan kolom kiri beku, paging, huruf kapital).

### Fase 2 — Produksi dan Penjualan CK (rilis 2, v49)

> Butir di bawah semula ditulis sebagai "Fase 1" (sebelum keputusan 79 membalik urutan rilis). Isinya tetap berlaku, kecuali impor bahan dan daftar produk yang pindah ke fase 1.

- [ ] Perbarui Sheet v49 menambah **10 tab rilis 2** ke file "Produksi CK" tanpa menyentuh isi tab rilis 1, tiap langkah **< 60 detik di DEV**, dan langkah v48 yang ikut jalan ulang tidak menggandakan tab.
- [ ] Impor master cocok dengan berkas: **61** produk `CK-` terbaca, **55** setelah Old/Riset dibuang, **52** setelah **CK-Makaroni Pedas, CK-Basreng, CK-Dimsum MBG tidak diimpor**, dan **daftar yang dibuang dilaporkan satu per satu**.
- [ ] Produk **"Bumbu Kuah Creamy Kerry"** ikut terbaca atau muncul di laporan, tidak hilang tanpa suara.
- [ ] Pencocokan bahan resep: dari 99 bahan unik produk aktif, **hanya yang benar-benar tidak cocok** (diperkirakan 1: "Kulit sisa produksi Minyak Bawang") dilaporkan sebagai daftar; 23 bahan tanpa SKU dan 3 yang beda huruf/spasi **cocok otomatis**; 9 baris "Liat Resep X diatas" menjadi sub-resep, bukan dilaporkan sebagai bahan hilang.
- [ ] **Hasil standar** terisi dari kolom M untuk semua produk berjenis Produksi, dan **Hasil_Real_Awal** terisi dari catatan Excel (satuan sama dengan M) untuk **16 produk**; produk tanpa angka real dibiarkan kosong, tidak ditebak.
- [ ] **CK-Adonan Wonton** terimpor dengan **hasil standar 24.000 g yang berasal dari koreksi impor** (sel M75 di Excel kosong; keputusan 48) dan `Hasil_Real_Awal` 24.375 g, dan **laporan impor menyebut koreksi itu**. Excel sumber **tidak diubah**. Bila M75 kelak terisi dengan angka berbeda, **nilai Excel yang dipakai** dan selisihnya dilaporkan (koreksi tidak menimpa diam-diam).
- [ ] Setiap produk berjenis Produksi punya **resep versi 1 berstatus Aktif**; produk `Kemasan_Ulang`, `Dagang`, dan yang belum diklasifikasi **tidak muncul** di pilihan Rencana dan Log.
- [ ] Harga Retail Online dan Marketplace terimpor apa adanya dengan `Sumber = Salinan Retail Offline, belum diperbarui`.
- [ ] Impor riwayat: **69** baris ber-Hasil Aktual masuk sebagai `Riwayat_Impor`, **45** tanpa hasil dilewati dan dilaporkan, dan **27** tanggal berupa teks ("01-okt-2026") terbaca benar.
- [ ] Riwayat: baris yang teksnya cocok dengan `Padanan_Riwayat` mendapat `ID_Produk`; yang tidak cocok tetap masuk dengan `ID_Produk` kosong, teks asli tersimpan di `Catatan`, dan **muncul di daftar laporan**.
- [ ] Impor dijalankan dua kali memberi hasil sama (tabel padanan membuatnya bisa diulang).
- [ ] Baris "bikin bakso ayam dan keju" (dua produk dalam satu baris) **dilaporkan**, tidak dipecah sendiri oleh sistem.
- [ ] Di seluruh layar, produk hanya bisa **dipilih dari daftar** — tidak ada satu pun isian nama produk berupa teks bebas.
- [ ] 11 tab resep bentuk bebas dan salinan lama **tidak** terimpor.
- [ ] **HPP standar** untuk **3 produk contoh** sama dengan hitungan manual owner di Excel, selisih **Rp0** (contoh: Bumbu Kencur, HPP per porsi Rp817,0495, memakai M = 25.000 g).
- [ ] **HPP aktual** memakai `Hasil_Aktual`, dan **berbeda** dari HPP standar sesuai selisih hasil (Bumbu Kencur dengan hasil 25.875 g memberi HPP per porsi lebih rendah daripada standar).
- [ ] Fungsi hitung bisa dijalankan **tanpa Sheet** dengan contoh angka.
- [ ] **Waste memakai baseline**, bukan M: rantai cadangan teruji untuk produk dengan 0, 2, 3, dan 5+ batch memenuhi syarat, dan `Sumber_Baseline` terisi benar (`Standar` / `Real_Awal` / `Tren`).
- [ ] `Selisih_Standar` positif untuk produksi normal (Bumbu Kencur 25.875 vs M 25.000 memberi **+875**), dan **tidak** diberi chip waste.
- [ ] Tanda `Waste` dan `Selisih_Standar` **tidak tertukar**: keduanya berlabel di layar dan di judul kolom.
- [ ] Rencana: tanggal sebelum hari ini ditolak; batch < 1 ditolak; snapshot harga tidak berubah setelah harga master diubah.
- [ ] Log: kartu muncul otomatis dari rencana hari itu; catatan wajib sesuai aturan; baseline dan hasil standar sama-sama kosong tidak membuat sistem error.
- [ ] Isian hasil di Log **tetap satu angka** (hasil real); isian berat sebelum dan sesudah proses **hanya** untuk bahan bertanda "Ditimbang proses" (keputusan 69, 75).
- [ ] Tiap Log mencatat `ID_Versi_Resep`; mengaktifkan versi resep baru **tidak mengubah** Log atau Rencana yang sudah ada.
- [ ] Lanjutan packing tercatat di hari packing, baris hari olah tidak berubah, dan produk yang sudah dipacking **tidak muncul lagi** besoknya.
- [ ] Produk yang diolah Jumat dan dipacking Senin tetap muncul di bagian Lanjutan.
- [ ] Resep turunan 3 tingkat dihitung benar; resep yang menunjuk berputar **ditolak dengan pesan**, bukan menggantung.
- [ ] **HPP dan margin tidak tampil di layar Rencana dan Log**, tetapi baris `HPP_Aktual` dan `Margin_Aktual` (kolom standar **dan** aktual) terisi setelah log disimpan.

*Menu Acuan Produksi (US-1.8):*

- [ ] Draf resep bisa dibuat dan diubah oleh pemegang kode CK biasa, tetapi **respons server tidak memuat HPP standar** untuknya (diperiksa di respons jaringan, bukan hanya di layar).
- [ ] Peran `owner` / `mgr` melihat HPP standar per batch, per porsi, dan per kemasan setelah Simpan Draf.
- [ ] **Aktifkan** ditolak server untuk kode CK biasa, dan berhasil untuk Owner/Manager.
- [ ] Mengaktifkan versi baru mengubah versi aktif lama menjadi `Diganti`, mengisi `Berlaku_Sampai`, dan tetap **satu versi Aktif** per produk.
- [ ] Versi `Aktif` dan `Diganti` tidak bisa diedit; perubahan lewat Draf baru dari salinan.
- [ ] **Alasan perubahan** wajib saat Aktifkan.
- [ ] HPP standar yang dibekukan **tidak berubah** ketika harga bahan berubah sesudahnya.
- [ ] Resep dengan siklus sub-resep atau lebih dari 3 tingkat ditolak dengan pesan.
- [ ] Peringatan (tidak memblokir) muncul bila hasil standar lebih besar dari `Hasil_Real_Awal`.
- [ ] Faktor susut dihitung dari berat sebelum dan sesudah proses, dan **tidak** mengubah HPP maupun potongan stok.
- [ ] Daftar Acuan punya kotak **Cari** dan ringkasan bahan ("A, B, +2 bahan"); pencarian bisa memakai nama bahan.
- [ ] **+ Acuan Baru** membuat satu baris `Master_Produk` (`Jenis_Produk = Produksi`) **dan** Draf versi 1; ditolak server untuk kode CK biasa; nama kembar ditolak.
- [ ] **Pensil** membuka Draf yang ada, atau membuat Draf dari salinan versi Aktif; ketukan kedua **tidak** membuat Draf kedua; versi Aktif tidak berubah sebelum Aktifkan.

*Daftar Log dan Simpan Draf Log (US-1.9, US-1.2):*

- [ ] Daftar Log menampilkan kolom di US-1.9, filter rentang tanggal, Cari, halaman, dan ikon mata hanya-baca; Log Void tersembunyi kecuali dipilih.
- [ ] Respons `apiPckLogDaftar` **tidak memuat HPP, margin, atau harga** (diperiksa di respons jaringan); tidak ada tombol Ekspor.
- [ ] **Simpan Draf** pada Log tidak menulis `HPP_Aktual` / `Margin_Aktual`, tidak memotong stok (fase 2), dan tidak dihitung dalam baseline; **Simpan** melakukan semuanya sekali, tanpa menggandakan baris.
- [ ] Validasi catatan wajib berlaku saat Simpan, bukan Simpan Draf.
- [ ] Kartu Log hari itu mengikuti keadaan Log: belum ada → "Catat hasil"; Draf → "Lanjutkan"; Tersimpan → "Ubah log" membuka **Log yang sama**; tidak pernah ada dua Log olah untuk satu baris rencana.
- [ ] Rencana: setiap produk yang dicentang mendapat baris batch, PIC, prioritas; tidak ada batas dua produk.
- [ ] Rencana terkunci hanya oleh Log **Tersimpan** (Log Draf tidak mengunci); Void Log Draf membuka kunci lagi.
- [ ] Simpan Draf Log hanya mewajibkan produk, tanggal, dan batch; hasil, QC, dan catatan diperiksa saat Simpan; berlaku juga untuk Lanjutan packing dan produk urgent.
- [ ] Aktifkan ditolak bila ada bahan tanpa harga (pesan menyebut bahan); produk baru tanpa takaran per porsi dan konversi kemasan boleh aktif dengan HPP per porsi, per kemasan, dan margin "—".

*Potong stok dari produksi (semula "Fase 2"):*

- [ ] `Tanggal_Mulai_Stok` terisi saat stok awal dimasukkan. Log bertanggal **sebelum** itu **tidak menghasilkan baris `Kartu_Stok`** saat disimpan, diedit, atau di-Void; log bertanggal **sejak** itu menghasilkannya.
- [ ] Menyimpan log produksi mengurangi stok sebesar `BOM × batch` dan menulis `Kartu_Stok` dengan `ID_Rujukan` = ID log.
- [ ] Void log produksi **mengembalikan** stok lewat baris berlawanan, tidak menghapus baris lama.
- [ ] Log produksi dengan stok tidak cukup **tetap tersimpan**, saldo jadi minus, dan peringatan muncul dengan angkanya.
- [ ] Produk bersub-resep dengan `Disimpan_Sebagai_Stok = Ya` (**default**, keputusan 34): saat produk induk (CK-Wonton) dicatat, yang berkurang adalah **stok sub-resepnya** (Adonan Wonton), **bukan bahan mentahnya**. Bahan mentah berkurang **hanya sekali**, yaitu saat batch sub-resep itu sendiri dicatat. Dicek dengan menjumlah `Kartu_Stok` bahan mentah sebelum dan sesudah: tepat **satu kali** kebutuhan batch adonan, **bukan dua kali**.
- [ ] Dengan `Disimpan_Sebagai_Stok = Tidak`, penelusuran **berlanjut ke bahan mentah** penyusun sub-resep, dan stok produk sub-resepnya **tidak** berubah.
- [ ] Mengubah jumlah batch pada log yang sudah tersimpan menambah **baris selisih**, dan baris pemotongan lama tetap utuh.
- [ ] Setelah semua uji fase 2, `Saldo` masih sama dengan jumlah seluruh baris `Kartu_Stok` (aturan buku besar tidak pernah dilanggar).
- [ ] Kolom `Disimpan_Sebagai_Stok` ada di `Master_Produk`, hasil impor berisi **Ya untuk produk yang dipakai sebagai sub-resep** dan **Tidak untuk sisanya**, dan nilainya dibaca oleh kode pemotongan stok (dibuktikan dengan membalik satu produk dari Ya ke Tidak, lalu mengembalikannya).

*Penjualan CK dan QC (keputusan 67, 73, 74, 134, 138):*

- [ ] Penjualan CK final mengurangi stok produk (Kolom_Daftar = Terjual); **ditolak** bila membuat stok minus pada tanggal dokumen atau sesudahnya; Void Penjualan mengurangi kolom Terjual.
- [ ] QC packing Tidak Lolos meminta **Jumlah Tidak Lolos** (> 0 dan ≤ hasil packing); Stok Terbuang otomatis "Gagal QC" sejumlah itu bertanggal keputusan QC; mengubah jumlah memperbarui dokumen; QC jadi Lolos membuat dokumen Void. Olah Tidak Lolos dengan QC packing kosong membuang seluruh packing. Stok minus dari Gagal QC dan Koreksi Pemakaian **diizinkan** dengan peringatan.

### Setelah rilis

- [ ] `CLAUDE.md` (bagian 3, 4, 8, 11), `docs/STATUS.md`, `docs/modul/INDEKS.md`, dan `docs/modul/produksi-ck/DEV.md` diperbarui.
- [ ] Tidak ada ID Drive atau email PROD di kode (diperiksa dengan `grep`), dan salinan DEV tidak menulis ke file PROD.

---

## 8. Skenario uji

Pelaksana (label sesuai `docs/ALUR-KERJA.md` 8e):

| Label | Arti |
|-------|------|
| **[QA Codex]** | Dijalankan Codex lewat browser di DEV. Bila layar meminta kode akses, **owner mengetiknya sekali**, Codex tidak mencari atau mengetik kode sendiri (`AGENTS.md`) |
| **[Owner]** | Butuh kode akses, menu Workbook, berkas `data-sumber/` (terlarang dibaca Codex), atau menulis massal ke data |
| **[Skrip lokal]** | Uji fungsi murni atau `grep` yang dijalankan `dev` atau `qa` lewat Node atau shell, **tanpa Sheet dan tanpa browser** `[usulan]`. Label ini baru: `ALUR-KERJA` 8e hanya punya dua label |

Menu ini memakai kode akses yang tidak boleh diberikan ke agent, jadi sebagian besar skenario `[Owner]`.

| # | Fase (keputusan 79: 1 = stok dan pembelian, 2 = produksi dan penjualan) | Pelaksana | Langkah | Hasil yang diharapkan |
|---|------|-----------|---------|-----------------------|
| 1 | 1 | [Owner] | Jalankan Perbarui Sheet dua kali di DEV | File dan tab ada, tidak ganda, ID masuk Parameter DEV |
| 2 | 2 | [Skrip lokal] | Jalankan fungsi hitung dengan 3 produk contoh dan kasus Dana Cair Rp49.030,56, tanpa Sheet | Hasil sama dengan hitungan manual, selisih Rp0 |
| 3 | 1 dan 2 | [Owner] | Jalankan impor di DEV dengan berkas asli | Laporan memuat jumlah masuk, dilewati, daftar nama bahan tak cocok, dan daftar produk dibuang |
| 4 | 1 | [Owner] | Masuk dengan kode salah 6 kali, lalu muat ulang halaman dan coba lagi | Kode salah ke-5 mengunci: tombol Periksa Kode mati dengan hitung mundur dari 10:00; setelah muat ulang server tetap menolak dengan sisa waktu yang benar; di incognito atau perangkat lain kode benar langsung diterima (keputusan 147) |
| 5 | 2 | [Owner] | Buat rencana besok: 3 produk sekali Simpan, 3 batch | Tersimpan 3 ID berurutan, daftar bahan = BOM × 3, snapshot ada |
| 6 | 2 | [Owner] | Log: hasil aktual kurang dari BOM, lalu Sesuai resep = Tidak tanpa catatan | Waste dan % tampil dengan chip sesuai ambang; Simpan ditolak sampai catatan diisi |
| 7 | 2 | [Owner] | Log satu produk uji di DEV yang **hasil standarnya dikosongkan** (CK-Adonan Wonton sudah 24.000 g, jadi pakai produk lain atau kosongkan sementara di DEV) | Waste "-", log tetap tersimpan, tidak ada error |
| 8 | 2 | [Owner] | Isi hasil aktual lebih besar dari resep | Chip info biru, bukan kuning atau merah |
| 9 | 2 | [Owner] | Status Packing, buka besok, isi hasil packing, lalu buka lagi besoknya | Muncul di Lanjutan hari pertama; **tidak muncul lagi** hari kedua |
| 10 | 2 | [Owner] | Olah Jumat, buka Senin | Tetap muncul di Lanjutan |
| 11 | 2 | [Owner] | Tambah produk di luar rencana | Rencana dan log baru tercatat, prioritas Urgent |
| 12 | 2 | [Owner] | Ubah harga master, buka log lama | `Margin_Aktual` log lama tidak berubah |
| 13 | 2 | [Owner] | Dua orang menyimpan rencana bersamaan | ID tidak kembar |
| 14 | 1 dan 2 | [QA Codex] | Buka layar Produksi CK di DEV pada 360px dan 768px (tema terang saja) | Tanpa scroll horizontal, tombol ≥ 44px, HPP dan margin tidak terlihat |
| 15 | 1 | [Owner] | Faktur Pembelian tanpa PO: 2 sak tepung @Rp300.000 (1 sak = 25.000 g), saldo awal 0 | Saldo +50.000 g, harga modal Rp12/g, `Kartu_Stok` Kolom_Daftar = Masuk, `Riwayat_Harga_Bahan` terisi |
| 16 | 2 | [Owner] | Simpan log produksi, lihat `Kartu_Stok` | Baris `Keluar_Produksi` sebesar BOM × batch, `ID_Rujukan` = ID log |
| 17 | 2 | [Owner] | Void log produksi itu | Baris berlawanan muncul, saldo kembali, baris lama tetap ada bertanda Void |
| 18 | 1 | [Owner] | Stok Opname: isi stok fisik lebih kecil dari sistem | Saldo turun ke angka fisik, selisih tercatat |
| 19 | 1 | [QA Codex] | Bandingkan `Stok_Saldo.Saldo` dengan jumlah `Perubahan` di `Kartu_Stok` untuk 10 barang | Sama persis |
| 20 | 1 | [Owner] | Turunkan saldo satu bahan di bawah Min (Monitor ON) | Barang muncul di peringatan Daftar Stok dan email Inventory 12 jam (alamat DEV) |
| 21 | 2 | [Owner] | Simpan log produksi padahal stok salah satu bahan tidak cukup | Log **tetap tersimpan**, saldo minus, peringatan muncul menyebut nama bahan dan angkanya |
| 22 | 2 | [Owner] | Catat **satu batch CK-Adonan Wonton**, lalu **satu batch CK-Wonton** (memakai sub-resep Adonan Wonton, `Disimpan_Sebagai_Stok = Ya`) | Batch adonan: **bahan mentah** berkurang sebesar resep adonan dan stok Adonan Wonton **bertambah**. Batch Wonton: **stok Adonan Wonton berkurang**, bahan mentah **tidak** berkurang lagi |
| 23 | 2 | [QA Codex] | Jumlahkan `Kartu_Stok` satu bahan mentah (mis. tepung) sebelum dan sesudah skenario 22 | Berkurang tepat **satu kali** kebutuhan batch adonan, **bukan dua kali** (batch Wonton tidak menyentuhnya) |
| 24 | 2 | [Owner] | Ubah jumlah batch log tersimpan dari 2 jadi 3 | Muncul satu baris `Koreksi` sebesar 1 batch; baris pemotongan lama utuh; saldo benar |
| 25 | 1 | [Owner] | Jalankan pemeriksaan stok di DEV saat ada bahan di bawah Min | Email masuk ke alamat **DEV**, memuat nama bahan, saldo, Min, dan satuan |
| 26 | 1 | [Owner] | Jalankan pemeriksaan stok saat semua bahan normal | **Tidak ada email** terkirim |
| 27 | 2 | [Owner] | Di DEV, ubah CK-Adonan Wonton dari `Disimpan_Sebagai_Stok` = **Ya menjadi Tidak**, lalu catat satu batch CK-Wonton; **kembalikan ke Ya sesudah uji** | Penelusuran **berlanjut ke bahan mentah** penyusun adonan, dan stok produk Adonan Wonton **tidak** berubah. Setelah dikembalikan ke Ya, perilakunya kembali seperti skenario 22 |
| 28 | 1 | [Skrip lokal] | `grep` seluruh `src/` untuk alamat email | Tidak ada alamat email ditulis mati di kode; semuanya lewat nama rentang Parameter |
| 29 | 2 | [Skrip lokal] | Fungsi hitung, Bumbu Kencur: HPP standar dengan M = 25.000 g, lalu HPP aktual dengan hasil 25.875 g | Standar: Rp817,0495 per porsi dan Rp20.426,24 per kemasan (cocok Excel). Aktual: ±Rp789,42 per porsi. `Selisih_Standar` = **+875 g** |
| 30 | 2 | [Skrip lokal] | Fungsi baseline untuk produk dengan 0, 2, 3, dan 6 batch memenuhi syarat | 0 atau 2 batch: `Sumber_Baseline` = `Real_Awal` (bila ada) atau `Standar`; 3 batch: `Tren` (median 3); 6 batch: median **5 terakhir** |
| 31 | 2 | [Skrip lokal] | Fungsi waste, Bumbu Kencur 1 batch, baseline 25.875, hasil real 24.000 | `Waste` = **+1.875** (7,2%, chip kuning); `Selisih_Standar` = **−1.000**. Dua tanda berlawanan tidak tertukar |
| 32 | 1 dan 2 | [Owner] | Jalankan impor di DEV dengan berkas asli | Laporan: **52** produk, **122** bahan (24 bahan Item Lama dan 17 baris produk CK tidak masuk), Air Galon terbaca, Makaroni Pedas / Basreng / Dimsum MBG **tidak** masuk, 1 bahan tak cocok dilaporkan, 16 produk punya `Hasil_Real_Awal` |
| 33 | 2 | [QA Codex] | Buka pilihan produk di Rencana dan Log (DEV) | Hanya `Jenis_Produk = Produksi`; foil, cup sablon, squash, kemasan ulang, dan produk yang belum diklasifikasi tidak ada |
| 34 | 2 | [Owner] | Masuk dengan kode CK biasa, buka Acuan Produksi, Simpan Draf | Draf tersimpan, **tidak ada angka HPP** di layar **maupun di respons jaringan**; tombol Aktifkan ditolak server bila dipaksa |
| 35 | 2 | [Owner] | Masuk dengan kode Owner/Manager, ubah takaran satu bahan Bumbu Kencur, Simpan Draf, lihat HPP standar, Aktifkan dengan alasan | HPP standar muncul; versi lama jadi `Diganti`; tepat **satu** versi Aktif |
| 36 | 2 | [Owner] | Buka Log Bumbu Kencur yang dibuat sebelum skenario 35 | Tetap menunjuk **versi lama**; HPP aktualnya tidak berubah |
| 37 | 2 | [Owner] | Ubah harga satu bahan, lalu buka HPP standar versi aktif | HPP standar yang sudah dibekukan **tidak berubah** |
| 38 | 2 | [Owner] | Susun resep dengan sub-resep berputar (A memakai B, B memakai A) | Simpan Draf **ditolak dengan pesan**, tidak menggantung |
| 39 | 2 | [Owner] | Tandai satu bahan `Ditimbang_Proses`, isi sebelum 7.200 g dan sesudah 6.120 g | `Faktor_Susut_Pct` = **85%**; HPP dan potongan stok **tidak berubah**; daftar bahan di Rencana menampilkan berat bersih |
| 40 | 2 | [Owner] | Isi Log Bumbu Kencur 1 batch | Isian hasil **satu angka**; tidak ada isian berat sebelum/sesudah proses; baris `Log_Produksi` terisi `Hasil_Standar`, `Baseline_Hasil`, `Sumber_Baseline`, `Selisih_Standar`, `ID_Versi_Resep` |
| 41 | 1 | [Owner] | Jalankan Perbarui Sheet v48 di DEV sampai tertulis SELESAI, baca baris "Waktu per langkah" | Tiap langkah **< 60 detik**, tidak ada yang DILEWATI, **18 tab rilis 1** ada, tab rilis 2 belum ada |
| 42 | 2 | [Owner] | Jalankan Perbarui Sheet v49 di DEV, baca "Waktu per langkah" | Tiap langkah **< 60 detik**; **10 tab rilis 2** ditambahkan; langkah v48 yang diulang selesai cepat dan tidak menggandakan tab |
| 43 | 2 | [Skrip lokal] | Fungsi potong stok dengan Log bertanggal sebelum dan sesudah `Tanggal_Mulai_Stok` | Sebelum: **nol baris** `Kartu_Stok`; sesudah: baris `Keluar_Produksi` sebesar BOM × batch |
| 44 | 2 | [Owner] | Setelah fase 2 aktif, edit jumlah batch lalu Void sebuah Log bertanggal **sebelum** `Tanggal_Mulai_Stok` | `Kartu_Stok` **tidak berubah** (tidak ada `Koreksi`, tidak ada baris berlawanan) |
| 45 | 2 | [Skrip lokal] | Fungsi koreksi impor untuk CK-Adonan Wonton dengan M kosong, M = 24.000, dan M = 23.000 | Kosong: hasil standar **24.000** dan **ada** baris laporan; sama: 24.000 dan **tanpa** laporan; 23.000: **23.000** (Excel menang) dan laporan **selisih 1.000** |
| 46 | 2 | [Owner] | Masuk dengan kode CK biasa, buka Acuan Produksi, cari tombol **+ Acuan Baru**; lalu paksa `apiPckAcuanBaru` | Tombol tidak ada, dan server **menolak** panggilan paksa; `Master_Produk` tidak bertambah |
| 47 | 2 | [Owner] | Masuk dengan kode Owner/Manager, **+ Acuan Baru** nama contoh "UJI Produk", isi satu bahan, Simpan Draf, Aktifkan | `Master_Produk` bertambah satu baris `Jenis_Produk = Produksi`; ada versi 1 Aktif; nama kembar ditolak |
| 48 | 2 | [Owner] | Ketuk **pensil** Bumbu Kencur dua kali berturut-turut, ubah satu takaran di Draf, jangan Aktifkan; buka Log Bumbu Kencur baru | Hanya **satu** Draf; versi Aktif **tidak berubah**; Log baru masih memakai versi Aktif lama |
| 49 | 2 | [Owner] | Cari "gula" di daftar Acuan | Produk yang memakai bahan bernama gula muncul; baris menampilkan "A, B, +2 bahan" |
| 50 | 2 | [Owner] | Isi Log Bumbu Kencur, **Simpan Draf**, lihat `Log_Produksi`, `HPP_Aktual`; lalu **Lanjutkan** dan Simpan | Saat Draf: `Status_Dokumen = Draf`, **tidak ada** baris `HPP_Aktual` / `Margin_Aktual`; setelah Simpan: `Tersimpan` dan **tepat satu** baris `HPP_Aktual` |
| 51 | 2 | [Skrip lokal] | Fungsi baseline dengan 5 Log, satu di antaranya Draf | Log Draf **tidak dihitung** dalam median |
| 52 | 2 | [QA Codex] | Buka Daftar Log (DEV), atur rentang tanggal 3 hari, cari satu nama produk, ketuk ikon mata | Baris hanya dalam rentang dan sesuai kata; detail hanya-baca, **tanpa** angka biaya |
| 53 | 2 | [Skrip lokal] | Fungsi potong stok dengan Log berstatus Draf, lalu menjadi Tersimpan | Draf: **nol baris** `Kartu_Stok`; setelah Simpan: baris `Keluar_Produksi` **satu kali** |
| 54 | 2 | [Owner] | Di Rencana centang **tiga** produk (A, B, dan C), isi batch, PIC, prioritas masing-masing, Simpan; buka Log hari itu | Tiga baris isian muncul sebelum Simpan; Simpan ditolak bila baris C kosong; Log hari itu menampilkan **tiga** kartu |
| 55 | 2 | [Owner] | Simpan Log Produk A sampai **Tersimpan**, kembali ke kartu hari itu, ketuk kartu A, ubah hasil, Simpan | Kartu menampilkan "Ubah log" dan membuka **Log yang sama** (ID sama); setelah Simpan **tetap satu** Log olah A untuk rencana itu |
| 56 | 2 | [Skrip lokal] | Fungsi simpan Log olah dua kali untuk baris rencana yang sama | Kedua kali menghasilkan **satu** baris Log; yang kedua jadi pembaruan, bukan Log baru |
| 57 | 2 | [Owner] | Draf resep memuat satu bahan tanpa harga; Owner/Manager menekan Aktifkan | Ditolak dengan pesan yang menyebut nama bahan; Simpan Draf tetap berhasil; versi Aktif lama tidak berubah |
| 58 | 2 | [Owner] | Acuan Baru "UJI Produk" (nama, satuan, hasil standar saja), isi bahan berharga, Aktifkan | Aktif berhasil; HPP per batch terisi; HPP per porsi, per kemasan, dan margin tampil "—" |
| 59 | 2 | [Owner] | Buat Rencana, simpan Draf Log, ubah batch Rencana; lalu Simpan Log final dan coba ubah batch lagi | Saat baru Draf: ubah batch **berhasil**; setelah Tersimpan: **ditolak**, hanya Void yang tersedia |
| 60 | 2 | [Owner] | Simpan Draf Log dengan hasil, QC, dan catatan kosong; lalu Simpan final tanpa hasil | Draf berhasil; Simpan final **ditolak** dengan pesan hasil wajib; Draf yang sama juga berlaku di Lanjutan packing dan produk urgent |
| 61 | 1 | [Owner] | Buat Purchase Order baru, langsung **Simpan** (tanpa Draf), Ya, Simpan | Popup muncul dulu; nomor `PO-...` terbit; masuk halaman Detail Dokumen; status Menunggu |
| 62 | 1 | [Owner] | Faktur dari PO itu (Tepung 5 kg): Diterima 3, Simpan; lalu Faktur kedua: Diterima 3 | Faktur pertama: PO **Diproses**, Sudah diterima 3, Sisa 2. Faktur kedua: **ditolak** (melebihi sisa), Simpan nonaktif dengan petunjuk; Diterima 2 → PO **Diterima** |
| 63 | 1 | [Owner] | Simpan Faktur sebagai **Draf** saja | Status PO **tidak berubah**, stok tidak berubah |
| 64 | 1 | [Skrip lokal] | Fungsi harga modal: 100 @Rp10, +100 @Rp20, +100 @Rp30; lalu Void Faktur @Rp20 | Sebelum Void Rp20; sesudah Void **Rp20** (rata-rata 100 @Rp10 dan 100 @Rp30), bukan Rp10 |
| 65 | 1 | [Skrip lokal] | Fungsi harga modal saat saldo 0 dan saat saldo minus, lalu Faktur @Rp15 | Harga modal = **Rp15** (saldo lama tidak ikut dirata-rata) |
| 66 | 1 | [Owner] | Faktur bertanggal mundur (sebelum Faktur lain bahan yang sama) | Peringatan satu baris; harga modal dihitung ulang berurutan tanggal |
| 67 | 1 | [Owner] | Stok Terbuang manual 50.000 g padahal stok 188 g, Simpan; lalu Simpan Draf | Simpan final **ditolak**: "Stok ... tersedia 188 g, jumlah dibuang 50.000 g."; Draf berhasil |
| 68 | 1 | [Owner] | Stok Terbuang bertanggal mundur yang membuat saldo **sesudahnya** minus | **Ditolak** walau saldo pada tanggal dokumen cukup |
| 69 | 1 | [Owner] | Void Faktur yang barangnya sudah terpakai | **Ditolak**: "Stok <bahan> akan minus. Catat koreksinya dulu." |
| 70 | 1 | [Owner] | Void Stok Terbuang 120 g, buka Daftar Stok | Terbuang 120 → 0, Akhir +120, **Masuk tidak berubah** |
| 71 | 1 | [Owner] | Stok Opname tepung (sak 25 kg, kg, g): isi 1 sak + 2 kg + 3 g, Simpan Draf, buka lagi, Simpan | Total **27.003 g**; isian per satuan tampil lagi; Selisih bersatuan; saldo = 27.003 g |
| 72 | 1 | [QA Codex] | Masuk sebagai peran tanpa hak harga, buka Purchase Order, Faktur, Detail Stok | Harga, nilai, dan Harga Modal **tidak** ada di layar **maupun respons jaringan** |
| 73 | 1 | [Owner] | Tindakan → Cetak Purchase Order | Popup cetak lalu layout A4 berlogo Seblak Ngambek, tanpa diskon/pajak, baris kosong disembunyikan |
| 74 | 1 | [QA Codex] | Uji tampilan bagian 2.7 di 360, 768, 1364 px (isi `22222` → `22.222`, Kembali dari detail, pesan sukses lalu pindah halaman, geser Daftar Stok) | Format angka saat diketik; Kembali ke halaman asal dengan filter pulih; pesan hilang; kolom Nama Barang beku |
| 75 | 2 | [Owner] | Penjualan CK melebihi stok produk | Simpan final **ditolak**; Draf boleh |
| 76 | 2 | [Owner] | Packing 100 pack tgl 20, Penjualan 30 tgl 21-22, QC packing Tidak Lolos **20** pack tgl 23 | Stok Terbuang otomatis "Gagal QC" **20 pack** bertanggal 23; stok produk **50**; Daftar Log "Tidak Lolos · 20 pack" |
| 77 | 2 | [Owner] | Lanjutan skenario 76: ubah QC jadi Lolos | Dokumen Gagal QC jadi **Void**; stok kembali 70 |
| 78 | 2 | [Owner] | Olah Tidak Lolos, QC packing dibiarkan kosong | Seluruh hasil packing masuk Stok Terbuang otomatis; setelah QC packing diisi, isian packing yang dipakai |

**Memulihkan data DEV**: beri catatan "UJI" pada setiap baris uji, lalu hapus setelah selesai. File
DEV boleh dibuat ulang lewat Perbarui Sheet. **Jangan menyentuh file PROD.**

---

## 9. Keputusan owner

### 12 Nov 2026 (dari PRD lama, masih berlaku)

PRD disetujui · lanjutan packing masuk fase 1 (form Packing terpisah tetap fase 3) · kode CK baru plus
pilih nama pencatat · master diimpor **satu kali** lalu Sheet jadi sumber utama · rumus HPP per unit
mengikuti Excel (per porsi lalu × isi kemasan) · resep turunan ikut resep utama · **5 channel** harga
(Outlet, Retail Online, Retail Offline, Marketplace, Horeka) dan harga berbeda per channel memang
disengaja · riwayat `Produksi Harian` ikut diimpor · waste negatif boleh · kolom M tetap acuan hasil per
batch · Min/Max Stock diisi ulang (nilai Excel usang) · HPP varian Marketplace memakai HPP batch aktual ·
faktor porsi varian disimpan eksplisit per SKU · SKU Marketplace tanpa data dilewati · "Pecah Index.html"
dikerjakan lebih dulu (**sudah selesai dan dirilis**).

### 13 Nov 2026 (sesi ini)

| # | Keputusan |
|---|-----------|
| 1 | **HPP dan margin tidak tampil di Web App**, tetapi tetap dihitung dan disimpan di Sheet (Opsi 1) |
| 2 | Fase 1 dan 2 ditulis rinci; fase 3 dan 4 garis besar |
| 3 | Harga Marketplace jadi **fase 4** di dokumen ini, bukan modul terpisah |
| 4 | Tiga PRD lama dipindah ke `arsip/` |
| 5 | **SSN menggantikan fungsi stok Majoo**, cakupan **hanya CK**. Outlet tetap memakai Majoo sebagai kasir |
| 6 | Belum ada tanggal berhenti langganan; fase dibuka oleh kesiapan |
| 7 | Riwayat Majoo tidak dipindah; hanya **stok awal** dan **daftar pemasok** |
| 8 | Rilis **satu paket, sekali jalan**. **DIGANTIKAN keputusan 49 (16 Nov 2026)**: rilis dipecah |
| 9 | Resep di Majoo (Acuan Produksi Stok) belum dipakai, jadi sumber resep tetap `CK Stock (4).xlsx` |
| 10 | Keempat masalah sama pentingnya: waste per batch, HPP dan margin, rencana dan PIC, status/QC/lintas hari |
| 11 | Struktur Sheet **dipecah per urusan**, tidak meniru satu tabel lebar `HPP Database` |
| 12 | Harga jual memakai **satu tab panjang** (`ID_Produk, Channel, Tipe_Harga, Harga, Tanggal_Berlaku`) |
| 13 | Yang ikut dibangun: riwayat harga bahan, ketahanan pangan, plastik packing, **dan** harga pesaing |
| 14 | 11 tab resep bentuk bebas **tidak diimpor**, tetap di Excel |

### 14 Nov 2026 — aturan pemotongan stok bahan (US-2.2)

| # | Keputusan |
|---|-----------|
| 15 | **[Diubah keputusan 134]** **Stok tidak cukup tidak memblokir Simpan.** Saldo boleh minus, hanya diberi peringatan. Saldo minus dipakai sebagai alarm bahwa ada Terima Barang yang belum dicatat |
| 16 | **Sub-resep dipotong sampai bahan mentah**, bukan memotong stok produk sub-resepnya. Satu baris BOM hanya memotong satu kali. **DIGANTIKAN keputusan 34 (15 Nov 2026)**: untuk sub-resep yang diproduksi dulu (`Disimpan_Sebagai_Stok = Ya`, default) yang dipotong adalah stok sub-resepnya; penelusuran ke bahan mentah hanya untuk nilai `Tidak` |
| 17 | **Pemotongan terjadi saat Log Produksi disimpan**, tanpa reservasi di tahap Rencana. Owner menerima selisih maksimal satu hari karena log paling lambat disimpan keesokan harinya |
| 18 | **Log yang diubah menghasilkan baris selisih** di `Kartu_Stok`, bukan baris lama yang ditulis ulang. Alasan: `Kartu_Stok` adalah buku besar, dan aturan "saldo = jumlah seluruh baris" harus tetap bisa diperiksa |

### 14 Nov 2026 — sisa butir terbuka, disetujui sesuai usulan

Owner menyetujui seluruh usulan di bagian 10 versi sebelumnya, dengan tiga koreksi (no. 22, 27, 28).

| # | Keputusan |
|---|-----------|
| 19 | **Kiriman CK ke outlet**: fase 3 (Kirim) menghasilkan surat jalan; orang outlet yang memasukkannya ke Majoo |
| 20 | **Nomor rekening pemasok tidak disimpan**, kecuali nanti terbukti sistem memerlukannya |
| 21 | **Satuan cukup dua tingkat** (beli dan pakai). Tingkat ketiga pada 19 bahan ditulis di keterangan, tidak jadi kolom sendiri |
| 22 | **Peringatan stok dikirim lewat email** (koreksi owner — usulan saya "layar dulu" ditolak). Satu rangkuman harian lewat `stkPeriksaHarian`; alamat dari `PA_EmailStokCK`, DEV (alamat email, disimpan di pengaturan aplikasi), PROD (alamat email, disimpan di pengaturan aplikasi). Titik email ke-7 di SSN |
| 23 | **Arah UI mengikuti pola "Atur Barang" Majoo** (dekat ke arah B, katalog), karena tim sudah terbiasa |
| 24 | **Status boleh mundur** (mis. QC balik ke Packing), tercatat di `Diubah_Oleh` |
| 25 | **Rencana yang sudah punya log tidak bisa diubah** — hanya di-Void lalu dibuat baru |
| 26 | **Waste dihitung setelah Simpan** dengan angka dari server, supaya rumusnya tidak ada di dua tempat |
| 27 | **Nama produk tanpa awalan "CK-" hanya di tampilan**, disimpan apa adanya |
| 28 | **Pesan kode belum diisi dipendekkan** jadi "Kode Produksi CK belum diatur. Hubungi admin." Pesan lama menyebut nama tab Sheet dan menu Workbook ke staf biasa. Catatan: modul HRD, Logistik, dan Inventory masih memakai pesan panjang — penyeragamannya di luar PRD ini |
| 29 | **Ketahanan pangan dibalik saat impor** jadi satu baris per uji (di Excel produk jadi kolom) |
| 30 | **Angka "24 nama bahan tak cocok" tidak dipakai sebagai kriteria.** Yang dipakai adalah daftar yang dilaporkan impor |
| 31 | **Sub-resep yang disimpan sebagai stok**: kolom `Master_Produk.Disimpan_Sebagai_Stok` dibuat sekarang. Diputuskan di muka karena mengubahnya nanti berarti membongkar inti logika pemotongan stok. ⚠️ **Nilai default-nya dikoreksi di keputusan 34** menjadi "Ya" untuk produk yang dipakai sebagai sub-resep |
| 32 | **Omzet CK per channel** masuk fase 3 (tab `Penjualan_CK`), mencakup semua channel pembelian |
| 33 | **Proyeksi Kebutuhan** dihitung dari penjualan nyata per menu selama periode pilihan owner, memakai data yang sama dengan `Penjualan_CK`. Detail ditunda ke fase 3 atas permintaan owner |
| 34 | **KOREKSI keputusan 16 dan 31.** Sub-resep **diproduksi dulu sebagai batch tersendiri**, baru stoknya dipakai produk induk. Jadi `Disimpan_Sebagai_Stok` **default "Ya"** untuk produk yang dipakai sebagai sub-resep, bukan "Tidak". Keputusan 16 sebelumnya ("potong sampai bahan mentah") diambil dari pola riwayat `Produksi Harian`, dan riwayat itu ternyata tidak mencerminkan alur sebenarnya |
| 35 | **Produk tidak boleh diketik bebas.** Di semua layar produk dipilih dari daftar `Master_Produk`. Hanya kolom `Catatan` yang bebas diketik. Ini akar masalah yang membuat riwayat 114 baris sulit dipakai |
| 36 | **Impor riwayat memakai opsi A**: owner mengisi tabel padanan `Padanan_Riwayat` (±25 baris) sekali; impor mengupas "bikin"/"packing"/"N resep" lalu mencocokkan; yang tidak cocok tetap masuk dengan `ID_Produk` kosong dan dilaporkan |
| 37 | **Satu log olah boleh punya banyak baris Lanjutan_Packing** di hari berbeda. Dibuktikan riwayat: packing tercatat lebih sering daripada produksinya |
| 38 | **CK-Adonan Wonton wajib diberi angka Hasil Produksi.** Naik dari "HPP tidak bisa dihitung" jadi **penghalang**, karena sekarang ia harus bisa diproduksi sebagai batch tersendiri |

### 15 Nov 2026 — hasil produksi, menu Acuan, waste berlapis

| # | Keputusan |
|---|-----------|
| 39 | **Log Produksi tetap satu isian hasil: hasil real per batch** (`Hasil_Aktual`). Setup acuan produksi memakai **hasil standar yang dibuffer** (kolom M, dibulatkan ke bawah untuk menjaga waste dan kenaikan harga bahan). Menggantikan anggapan lama bahwa M adalah pembanding waste |
| 40 | **Dua HPP**: HPP **aktual** memakai `Hasil_Aktual`; HPP **standar/acuan** memakai M saat menyusun resep. Keduanya disimpan; margin dihitung untuk keduanya. HPP standar cocok dengan Excel |
| 41 | **Menu Acuan Produksi masuk fase 1, satu rilis.** Resep berversi, tiap Rencana dan Log mencatat versi yang dipakai. **Aktivasi versi dan tampilan HPP standar hanya untuk kode Owner/Manager**; pemegang kode CK biasa boleh menyusun Draf tanpa melihat angka biaya |
| 42 | **Waste berlapis**, bukan satu pembanding: (1) susut proses per bahan, (2) selisih terhadap standar (`Selisih_Standar = Hasil_Aktual − M × batch`), (3) tren median 5 batch terakhir dengan awalan angka real Excel lalu M. Menggantikan opsi "terhadap M saja" yang membuat waste tak pernah terlihat karena produksi normal selalu di atas M |
| 43 | **Susut proses** = faktor susut per bahan, **diatur di menu Acuan** dan diukur ulang berkala oleh owner; **bukan** isian tiap batch. Bahan yang ditimbang **ditandai owner sendiri** (`Ditimbang_Proses`). Informasi dan berat bersih; tidak mengubah HPP maupun potongan stok |
| 44 | **CK-Makaroni Pedas, CK-Basreng, CK-Dimsum MBG tidak diimpor** (data usang). Produk aktif yang diimpor jadi **52** |
| 45 | **Koreksi poin B "24 nama bahan tak cocok"**: dari 99 bahan resep produk aktif, **23 ada di Stock Master tetapi SKU kosong** (contoh Air Galon), 3 beda huruf/spasi, 9 baris "Liat Resep X diatas" (bukan bahan), dan hanya **1** yang benar-benar tak ada ("Kulit sisa produksi Minyak Bawang"). 23 + 1 = 24, jadi angka lama benar tetapi labelnya keliru. Maka: **semua 163 baris master diimpor**, `ID_Bahan` dibuat sistem (BHN-nnnn), **SKU jadi atribut opsional**, dan pencocokan memakai nama yang dinormalkan |
| 46 | **Harga Retail Online dan Marketplace diimpor apa adanya** (salinan Retail Offline), tiap baris bertanda `Sumber = Salinan Retail Offline, belum diperbarui`. Pengaturan harga yang menggantikannya menyusul |
| 47 | **14 baris resep turunan dikonfirmasi benar** oleh owner (daftar di `DATA-belum-lengkap.md` bagian D) |

### 16 Nov 2026 — M Adonan Wonton, pecah rilis, Design-Codex, tanggal mulai stok

| # | Keputusan |
|---|-----------|
| 48 | **CK-Adonan Wonton: hasil standar M = 24.000 g, diisi oleh kode impor, bukan diketik owner di Excel** (owner, 16 Nov 2026: "masukkan di code untuk proses import nanti"). Excel sumber tidak diubah; kode impor memuat satu **tabel koreksi impor** yang menanam nilai ini (lihat US-1.6). Dicek silang: 24.000 ÷ 15 g per pcs = **1.600** (sama dengan M CK-Wonton) dan 24.000 ÷ 30 g per pcs = **800** (sama dengan M CK-Dimsum Goreng Keju). Hasil real 24.375 g tetap `Hasil_Real_Awal`. Bukan penghalang lagi |
| 49 | **Rilis dipecah**: rilis 1 (v48) = fase 1 (12 tab), rilis 2 (v49) = fase 2 (7 tab), fase 3 dan 4 menyusul dan **tab-nya tidak dibuat lebih dulu**. Menggantikan keputusan 8 ("satu paket"). Alasannya pengujian dan risiko, **bukan** waktu: Perbarui Sheet sudah berjalan dalam putaran otomatis dan batas waktunya berlaku per langkah (R1). Pembuatan tab dipecah jadi langkah kecil `12ai`–`12am` (rilis 1) dan `12an`–`12ar` (rilis 2) |
| 50 | **Design-Codex menggantikan agent `ui`** untuk modul ini, dan bekerja di **pen.dev (MCP Pencil)**. Keluarannya frame di `SSN.pen`, **plus `UI.md` (kontrak teks untuk dev) dan PNG di `screenshot/`**, karena dev, qa, dan Claude tidak bisa membaca berkas `.pen`. Panduan kerjanya: `BRIEF-DESAIN-CODEX.md` |
| 51 | **Pemotongan stok hanya untuk Log bertanggal ≥ `Tanggal_Mulai_Stok`** (parameter diisi saat stok awal). Log lebih lama tidak pernah menyentuh stok, juga saat diedit atau di-Void. Tidak ada hitung mundur |
| 52 | **Berkas dokumen di-commit sebelum Design-Codex dijalankan**, karena mode Desain berjalan di worktree yang dibuat dari commit (`ALUR-KERJA` langkah 3). `SSN.pen` dan perubahan tab lain tidak ikut; tidak ada push |
| 53 | **Mode gelap dihapus dari dokumen dan tidak didesain atau diuji** untuk modul ini `[owner, 16 Nov 2026]`: owner akan menghapus mode gelap dari aplikasi ke depannya. Yang diubah: brief Design-Codex (tema terang saja, nama frame tanpa penanda tema), kriteria selesai bagian 7, dan skenario uji 14. **Kode tidak diubah**: `src/ui/css.html` masih memuat varian `data-tema="gelap"`, dan penghapusannya adalah pekerjaan terpisah di luar PRD ini |
| 54 | **Menu Acuan: tambah dan edit.** Tombol **+ Acuan Baru** (hanya `owner` / `mgr`) membuat produk baru + Draf versi 1; **ikon pensil** di daftar membuka Draf, atau membuat **Draf dari salinan versi Aktif**. Versi Aktif tidak pernah ditimpa, jadi versi tetap berfungsi (keputusan 41). Ditambah kotak **Cari** dan ringkasan bahan. Data produk (nama, satuan, takaran, kemasan) tetap lewat Sheet `[owner, 16 Nov 2026]`. Dari perbandingan dengan layar "Template Produksi Stok" Majoo. **Sengaja berbeda dari Majoo**: satu hasil per acuan, tanpa pilihan "Izinkan perubahan", tanpa kolom Outlet, harga hanya `owner` / `mgr` |
| 55 | **Daftar Log dan Simpan Draf Log** (US-1.9, US-1.2): layar riwayat dengan filter tanggal, Cari, ikon mata hanya-baca, tanpa biaya dan **tanpa ekspor** (data sudah di Sheet); Log boleh Simpan Draf (kolom `Status_Dokumen`) dan baru memotong stok serta menulis HPP saat Simpan. Dari perbandingan dengan "Daftar Produksi Stok" Majoo `[owner, 16 Nov 2026]`. Ekspor CSV dibatalkan `[owner, 16 Nov 2026]` |
| 56 | **Nomor rilis digeser** `[owner, 16 Nov 2026]`: v46 sudah dipakai `perbaikan-minor` (PROD @67) dan v47 dicadangkan `jam-ck`, jadi Produksi CK usulannya **v48 (fase 1)** dan **v49 (fase 2)**. Bagian lain keputusan 49 tidak berubah. Nomor final ditetapkan saat rilis; langkah `12ai`–`12ar` tetap bebas (v46 tidak memakainya) |
| 57 | **Rencana terkunci setelah Log Tersimpan**, bukan Draf (menjelaskan hubungan keputusan 25 dan 55). Void Log Draf membuka kunci `[owner, 16 Nov 2026]` |
| 58 | **Isi Simpan Draf Log**: hanya produk, tanggal, dan jumlah batch wajib; hasil real, QC, dan catatan boleh kosong dan diperiksa saat Simpan final. **Draf juga berlaku untuk Lanjutan packing dan produk di luar rencana** `[owner, 16 Nov 2026]` |
| 59 | **Aktivasi resep ditahan sampai semua bahan punya harga**; Simpan Draf tetap boleh `[owner, 16 Nov 2026]` |
| 60 | **Produk baru dari Acuan Baru boleh aktif** walau takaran per porsi dan konversi kemasan kosong; HPP per porsi, per kemasan, dan margin tampil "—" `[owner, 16 Nov 2026]` |
| 61 | **Pola Log final: halaman detail satu produk** (daftar hari produksi → ketuk produk), sama di HP, tablet, dan laptop; bukan panel samping `[owner, 16 Nov 2026]` |
| 62 | **Buka ulang Log Tersimpan** memakai Log yang sama dalam mode ubah, satu Log olah per baris rencana (aturan US-1.2); koreksi stok mengikuti US-2.2 `[owner menyetujui, 16 Nov 2026]` |
| 63 | **PRD disetujui owner, 16 Nov 2026**, termasuk enam usulan yang tadinya belum diputuskan: (1) satu Log olah per baris rencana dan kartu "Ubah log" (keputusan 62); (2) **Acuan Baru hanya `owner` / `mgr`**; (3) satu Draf per produk dan alasan perubahan wajib saat Aktifkan; (4) Daftar Log: default bulan berjalan, 10/25/50 baris, ~~Void tersembunyi~~ **Void tetap tampil sampai disaring filter Status (owner, 30 Nov 2026)**; (5) label skenario `[Skrip lokal]`; (6) nomor rilis v48 dan v49 (keputusan 56). Butir `[usulan]` lain berupa rincian teknis yang diputuskan `dev` dan `qa` saat bekerja |
| 64 | **Jawaban owner 20 Nov 2026 atas pertanyaan bagian K `DATA-belum-lengkap.md`:** `Takaran` di resep Excel adalah berat **sesudah** proses (hasil olah dari bahan yang dibeli), bukan berat beli. Akibatnya HPP bahan yang menyusut bisa terlalu rendah bila "HPP Satuan" dihitung dari berat beli; **pertanyaan lanjutan untuk owner** ada di `CHECKLIST-OWNER-SEBELUM-IMPOR.md` butir 4. Faktor susut tetap tidak mengubah HPP (keputusan 43). Pada hari yang sama owner meminta satu dokumen daftar tugas sebelum impor (`CHECKLIST-OWNER-SEBELUM-IMPOR.md`) dan usulan klasifikasi 19 produk serta tabel padanan |

### 23 Nov 2026 — Cakupan menu mengikuti Majoo (sumber: 34 screenshot di `referensi-majoo/`)

| # | Keputusan |
|---|-----------|
| 65 | **Cakupan diperluas, dibangun bertahap**: ditambah **Daftar Bahan Baku** (daftar, detail, tambah/ubah, impor, ekspor), **Daftar Pemasok**, **Pemesanan Stok (PO)**, dan **Faktur Pembelian**. Faktur Pembelian = **pengecekan barang datang** (kolom Dipesan, **Diterima**, **Sisa**, harga, nilai), menggantikan Terima Barang di US-2.1; **tanpa pembayaran** (tidak ada Lunas, Jatuh Tempo, Bayar Faktur). **Rekening pemasok tetap tidak disimpan** (keputusan 14 Nov). Menggantikan butir "tidak dibangun" di bagian 2.3 dan 2.6 `[owner, 23 Nov 2026]` |
| 66 | **Satuan bertingkat per bahan**: 1 sampai 3 satuan (mis. gram, Ons 100 g, Kg 1000 g), masing-masing dengan konversi ke satuan dasar, harga beli, dan SKU satuan (opsional). Dibuat sebagai tab baru **`Satuan_Bahan`** supaya sejajar dengan Sheet CK (`Stock Master-CK`: Satuan #1 sampai #3). **SKU bahan tetap opsional** (keputusan 45). Kolom "Daftar Outlet" Majoo **disembunyikan** karena CK satu lokasi `[owner menyetujui, 23 Nov 2026]` |
| 67 | **Penjualan CK ke Outlet**: satu menu, memilih **outlet** (hanya disebut "Outlet", **tanpa pembedaan** outlet sendiri atau mitra) **dengan harga per baris**; stok produk CK berkurang. Pola layar mengikuti **Kirim Stok** Majoo (screenshot 87 sampai 89). **Tanpa tagihan atau piutang.** Harga awal diambil dari `Harga_Jual` channel Outlet dan boleh diubah di baris `[owner, 23 Nov 2026; asal harga = usulan]` |
| 68 | **Rencana Produksi tetap ada** (mengoreksi jawaban sementara "hapus"): **PPIC membuat Rencana**, lalu data itu **muncul di menu tim produksi sebagai Log Produksi hari itu**. Alur US-1.1 dan US-1.2 tidak berubah `[owner, 23 Nov 2026]` |
| 69 | **Penyusutan proses di Log**: untuk **bahan yang ditandai "Ditimbang proses" di Acuan**, Log meminta **berat sebelum dan sesudah**; **susut aktual dihitung otomatis** dan **riwayat 5 data terakhir** menjadi acuan penyusutan berikutnya. Isian hasil produksi **tetap satu angka**. Ini merevisi aturan "tidak ada isian berat sebelum/sesudah di Log" di `BRIEF-DESAIN-CODEX.md` bagian 4 butir 1: sekarang ada, **hanya** untuk bahan bertanda `[owner, 23 Nov 2026]` |
| 70 | **Alur kerja baru**: PRD diringkas cukup untuk membuat UI/UX oleh Codex desain; **hasil review owner di prototipe memperbarui desain dan PRD sebelum agent Dev Codex mengerjakan**. Urutan rilis ditetapkan setelah review, bukan sekarang `[owner, 23 Nov 2026]` |
| 71 | **Faktur Pembelian boleh dibuat dari PO maupun langsung tanpa PO** (CK sering belanja langsung di pasar) `[owner, 23 Nov 2026]` |
| 72 | **Stok mencakup bahan dan produk** (sub-resep dan produk jadi): `Kartu_Stok` dan saldo diperluas dengan `Jenis_Item` + `ID_Item`; Daftar Stok punya filter **Jenis** berupa **dropdown** (Semua jenis / Produk / Bahan; bentuk tab diganti oleh keputusan 112). `Stok_Produk` yang tadinya fase 3 dimajukan `[owner, 23 Nov 2026]` |
| 73 | **Penjualan CK ke Outlet memakai satu harga jual untuk semua outlet** (dari `Harga_Jual` channel Outlet), tetap boleh diubah di tiap baris `[owner, 23 Nov 2026]` |
| 74 | **Penjualan CK bisa dicetak sebagai nota/surat jalan**, tanpa bentuk khusus dulu (stok outlet masih dicatat di Majoo, jadi orang outlet menginput ulang dari nota) `[owner, 23 Nov 2026]` |
| 75 | **Penyusutan proses diisi lewat berat sebelum dan sesudah** (bahan bertanda "Ditimbang proses"); susut dihitung otomatis `[owner, 23 Nov 2026]` |
| 76 | **Riwayat 5 data susut terakhir hanya menjadi acuan dan saran**: ditampilkan di Log dan Acuan, ditambah **saran faktor susut baru yang disetujui owner** sebelum resep berubah. **Resep tidak berubah otomatis** `[owner, 23 Nov 2026]` |
| 77 | **[Harga modal diubah keputusan 124: rata-rata tertimbang]** **Harga modal bahan hanya-baca**, terisi dari Faktur terakhir (`Harga_Satuan_HPP`); **harga beli** boleh diisi manual untuk bahan baru. Menu pembelian, stok, dan penjualan memakai **kode Produksi CK yang sama**, isi layar mengikuti peran `[owner, 23 Nov 2026; kode akses = usulan PM]` |
| 78 | **Fase 3 dan 4 dibatalkan**: kelompok "Mutu dan harga" (Packing terpisah, Ketahanan pangan, Master plastik, Penjualan & omzet, Proyeksi Kebutuhan, Dashboard produktivitas, Harga Marketplace) dihapus dari PRD dan desain. Isi lama dipindah ke **Lampiran D (ide nanti)**. Status "Packing" di Log dan rekap packing (di Log Produksi dan Daftar Log) tetap `[owner, 23 Nov 2026]` |
| 79 | **Rilis 2 fase**: **Fase 1** = Bahan Baku, Pemasok, Pemesanan Stok, Faktur Pembelian, Daftar Stok, Stok Opname, Stok Terbuang. **Fase 2** = Produksi dan Penjualan CK ke Outlet `[owner, 23 Nov 2026]` (menutup butir terbuka 23) |
| 80 | **Akses menu baru dan harga beli**: Inventory, Owner, dan Manager mengelola menu pembelian/stok dan melihat harga beli dan nilai PO/Faktur; pencatat produksi biasa tidak `[owner, 23 Nov 2026]` (menutup butir 24) |
| 81 | **Stok produk baru bisa dijual setelah masuk tahap Packing** (Hasil packing terisi), bukan menunggu QC atau Selesai `[owner, 23 Nov 2026]`. Efek bila QC kemudian Tidak Lolos: lihat butir terbuka 29 |
| 82 | **[Diubah keputusan 118: nomor terbit saat dokumen pertama kali disimpan, Draf atau final]** **Nomor dokumen terbit saat Draf disimpan**, unik dan tidak dipakai ulang; koreksi final lewat **Void dan dokumen pengganti** `[owner, 23 Nov 2026]` (menutup butir 27) |
| 83 | **Bahan Baku tanpa impor**: daftar bahan dari Sheet CK stok yang ada **ditampilkan** di web dan Sheet baru (`Master_Bahan`, `Satuan_Bahan`); **bahan baru ditambah lewat web** dan hasilnya tercatat di web dan Sheet baru. Ekspor tetap ada `[owner, 23 Nov 2026]` (menutup butir 26; mengubah keputusan 65 soal impor) |
| 84 | **Saran faktor susut memakai median persentase susut dari 5 pengukuran terakhir** (karena ukuran batch berubah-ubah); tetap saran yang harus disetujui Owner `[owner, 23 Nov 2026]` (menyempurnakan keputusan 76) |
| 85 | **Pemesanan Stok = PO inti** (pemasok, tanggal, barang, total, status, Simpan Draf, Void) dengan **Cetak** dan **Salin teks**; diskon, pajak, biaya lain, dan uang muka ditunda `[owner, 23 Nov 2026]` (menutup butir 25) |
| 86 | **Pencatat dikenali dari kode, bukan dipilih dari daftar**: layar "Pilih pencatat" dihapus. Satu kode per orang, nama dan peran tercatat dari kode. Peran dan kode tiap user diatur nanti lewat modul **user management** (PRD sendiri, belum dibuat); sampai itu dibangun, kode akses lama per peran di Parameter tidak diubah dan masalah kode Owner dan Manager kembar tetap harus dibedakan `[owner, 23 Nov 2026]` (menggantikan baris 357 dan risiko "nama pencatat tidak terverifikasi") |
| 87 | **Tanpa fitur ekspor di menu CK**, kecuali ekspor **Surat Jalan Penjualan CK ke Outlet**. Tombol Ekspor dan "Atur Barang untuk ekspor" dihapus; kolom Monitor di daftar Bahan Baku dihapus. Menu non-CK diseragamkan di Redesign tahap 2 `[owner, 23 Nov 2026]` |
| 88 | **Tombol Kembali di kiri atas**, sebelum judul, di semua layar CK (non-CK menyusul di Redesign tahap 2) `[owner, 23 Nov 2026]` |
| 89 | **Form Bahan Baku**: SKU bahan **wajib** dan unik; **Jenis bahan dihapus**; Kategori = dropdown dengan "+ Kategori baru" di bawah; **Max dihapus**; bila stok di bawah Min, email ke titik email baru **Inventory** setiap **12 jam** sampai stok kembali di atas Min (titik email ke-8, selain `PA_EmailStokCK`); **frekuensi opname bebas** seperti Google Calendar dalam bahasa Indonesia: ulangi setiap N hari/minggu/bulan plus pilihan hari, tanpa "Berakhir" `[owner, 23 Nov 2026]` |
| 90 | **Satuan Bahan 1 sampai 3 (bukan tetap 3)**, tabel mengikuti Majoo: Satuan, Konversi (relatif ke satuan pertama/dasar), Harga Modal (hanya baca), Harga Beli, SKU **wajib** tiap baris; tombol "Tambah Satuan" dan ikon hapus per baris `[owner, 23 Nov 2026]` (menggantikan "SKU satuan opsional" di keputusan 65 dan 83 bila bentrok) |
| 91 | **Menu Pemasok diganti nama menjadi Supplier** di semua teks yang terlihat di CK (menu, judul, "Supplier utama" di form Bahan Baku, PO, Faktur); tab Sheet `Master_Pemasok` menjadi **`Master_Supplier`**. Daftar Supplier hanya kolom **Nama, Telepon, Status** (tanpa Kota, Kode, Email, Bahan Terkait). Form dan detail: Nama supplier **wajib**, Telepon **wajib**, Alamat\*, Kota\*, Keterangan\* **opsional** (tanda \* + catatan "\* opsional"; Kota hanya di form dan detail, bukan di tabel), Status. **Kode Supplier dan Email dihapus** (ID_Supplier tetap dibuat sistem). Skema `Master_Supplier`: ID_Supplier, Nama, Telepon, Alamat, Kota, Keterangan, Status; kolom Kode dan Email dari Majoo dibuang saat impor `[owner, 23 Nov 2026]` |
| 92 | **Frekuensi opname bulanan**: bila bulan tidak punya tanggal atau urutan hari yang dipilih (mis. tanggal 31, Senin kelima), bulan itu **dilewati** `[owner, 23 Nov 2026]` |
| 93 | **Satuan dasar = satuan pertama**, **dikunci** setelah ditetapkan (bahan sudah disimpan atau dipakai stok atau resep). **Min** mengikuti satuan dasar dan ditampilkan satuannya di samping angka `[owner, 23 Nov 2026]` |
| 94 | **SKU bahan dan SKU semua satuan memakai satu daftar unik**: tidak boleh kembar antar bahan maupun antar satuan; galat menyebut bahan atau satuan yang sudah memakainya `[owner, 23 Nov 2026]` |
| 95 | **Nama Supplier wajib unik** (abaikan spasi ujung dan besar-kecil huruf); Telepon boleh sama `[owner, 23 Nov 2026]` |
| 96 | **[Diperluas keputusan 117, 128, 140: dokumen dibuka di halaman Detail Dokumen, bukan panel samping; kartu pertama di semua jenis halaman; kolom kiri beku saat tabel digulir]** **Pola tampilan baku semua menu CK**: kartu putih; tombol Kembali, judul, dan tombol Tambah **di dalam kartu**; **kepala form menyatu dengan kartu pertama**, kartu berikutnya terpisah; tabel daftar **tetap tabel di semua lebar** (saat panel detail dibuka kolom dipadatkan; di HP tabel panjang **digulir mendatar** dengan bayangan tepi, bukan kartu bertumpuk); detail lewat **ikon mata**: **panel samping** di tablet dan laptop, **halaman baru layar penuh** di HP (di bawah 768 px: Kembali kiri atas, judul, badge status di kanan judul); kolom **Aksi paling kanan** (mata, pensil); **bar aksi form menempel di dasar layar** (keputusan 110); **pagination baku** (Tampilkan 10/25/50/100, Ditampilkan x - y dari N data, nomor halaman, Sebelumnya/Selanjutnya, Ke Halaman); layar non-CK mengikuti di Redesign tahap 2 `[owner, 23 Nov 2026]` |
| 97 | **Komponen baku**: tombol Medium **32 px** (default) dan Large **40 px** (otomatis di layar sentuh); isian dan dropdown setinggi tombol, huruf 14 px; **lebar isian mengikuti isi** (angka 72-96, dropdown 120-160, kode 160-220, nama 280-360 px, alamat dan keterangan selebar kartu); isian terkait **satu baris**; dialog maksimal sekitar 480 px; isian **hanya-baca tidak bisa aktif** (tanpa fokus, kursor, Tab); **toggle ON/OFF** (ON hijau) untuk pengaturan hidup/mati, checkbox hanya untuk konfirmasi dan pilihan ganda `[owner, 23 Nov 2026]` |
| 98 | **Aturan tombol aksi**: tombol berbahaya di **ujung kiri** (garis merah; ikon tong sampah di bilah form, ikon dan teks di dialog); **Batal dan tombol utama berkelompok di ujung kanan**, tombol utama **paling kanan**; satu tombol utama per area; dialog dan form pendek **tanpa kotak, bayangan, atau efek hover** di area tombol; dialog informasi satu tombol "Tutup" di kanan `[owner, 23 Nov 2026]` |
| 99 | **Fitur Hapus untuk Bahan Baku dan Supplier**: hanya **Owner dan Manager**; "hapus" = **hilang dari daftar dan pilihan**, data dan riwayat transaksi tetap utuh; **ditolak selama masih dipakai aktif** (bahan: resep atau produk, PO draf, saldo stok tidak nol; supplier: PO draf atau Faktur belum final) dengan **popup daftar pemakaian** dan tautan Buka; **popup konfirmasi** bila bebas; koreksi atau Void yang mengubah saldo bahan terhapus dicatat otomatis sebagai **Stok Terbuang** `[owner, 23 Nov 2026]` |
| 100 | **Form Bahan Baku**: isian **Supplier utama dihapus** (Supplier dipilih di PO dan Faktur); **Monitor persediaan** berupa toggle ON/OFF, Min tampil saat ON `[owner, 23 Nov 2026]` |
| 101 | Nama grup menu **"Fondasi" menjadi "Data Stok"** `[owner, 23 Nov 2026]` |
| 102 | **Prototipe HTML: satu berkas untuk semua modul** (`mockup/prototipe-semua-fase/index.html`; modul baru ditambah ke berkas yang sama); **paritas 100% dengan PROD** (token, CSS, markup, ukuran, teks dari `src/ui`; sidebar Beranda, Produksi CK, Absensi, Pengajuan, Menu lain); lencana fase tidak di sidebar; daftar paritas dan selisih sengaja dicatat di README `[owner, 23 Nov 2026]` |
| 103 | **Perubahan PROD yang masuk Fase 1 CK**: nomor versi hanya **satu**, di kiri bawah sidebar (hapus yang di bawah konten); **kotak biru** "Semua pengajuan akan diperiksa HRD..." di Beranda CK dihapus; **layout Absensi** (semua layar absen: outlet, CK, freelance) dan **checkpoint Logistik** (Berangkat/Tiba): foto persegi di kiri, informasi di kanan, lebih ringkas (**di HP, di bawah 768 px, foto di atas dan informasi di bawahnya**); fungsi dan teks tidak berubah; **latar halaman abu-abu `#F2F3F5`** (keputusan 111) ikut sebagai perubahan PROD Fase 1 `[owner, 23-24 Nov 2026]` |
| 104 | **Pemilih rentang tanggal baku** untuk semua filter tanggal daftar CK (pengganti pasangan "Dari tanggal / Sampai tanggal"; acuan tampilan Majoo, warna merah SSN): tombol berikon kalender yang menampilkan rentang; popup berisi 8 pilihan cepat (Hari Ini, Kemarin, 7 Hari Terakhir, Minggu Ini, Minggu Lalu, 30 Hari Terakhir, Bulan Ini, Bulan Lalu), **dua bulan** di laptop dan **satu bulan + chip** di HP, nama bulan dan hari Bahasa Indonesia; footer: teks rentang, tombol sekunder **Hapus filter** di kiri (muncul hanya bila ada filter; satu klik kembali ke "Semua tanggal"), **Batal lalu Terapkan** di kanan. Kalender **dibuat sendiri inline** (±12 KB, tanpa CDN; Litepicker 2.0.12 dan easepick 1.2.1 dibandingkan, catatan HtmlService di DESIGN.md). **Rencana dan Log Produksi** tetap kalender **satu hari** (tindakan terkait tanggal tertentu); di Daftar Stok "Semua tanggal" = saldo dari seluruh mutasi `[owner, 23-24 Nov 2026]` |
| 105 | **Bar filter baku**: filter **tanpa judul di atas kotak** (placeholder di dalam: kaca pembesar + "Cari ...", dropdown menampilkan nilainya mis. "Semua status"; `aria-label` untuk pembaca layar); pencarian, tanggal, dan dropdown **satu baris** di dalam kartu (turun baris hanya bila tidak muat; di HP boleh bertumpuk); berlaku di semua daftar dan dialog `[owner, 23-24 Nov 2026]` |
| 106 | **Dialog pilih barang, bahan, dan produk** ("Atur Barang" dan sejenisnya): filter satu baris tanpa judul; daftar pilihan berupa **tabel** berkolom sesuai data (kotak centang, Nama, SKU, Kategori, Satuan), **kepala kolom tetap**, tinggi dibatasi dan **tabel digulir** bila lebih dari 10 baris; centang **bertahan** saat pencarian atau kategori berubah; jumlah terpilih ditampilkan `[owner, 23-24 Nov 2026]` |
| 107 | **Buang baris draf**: tabel baris barang yang masih draf (PO, Faktur, Stok Opname, Stok Terbuang, Acuan Produksi, Rencana, Penjualan CK) punya **ikon tong sampah di ujung kanan baris** (kolom Aksi); klik langsung membuang baris dari draf **tanpa konfirmasi** dan total dihitung ulang; dokumen final tidak punya ikon ini; **bukan** fitur Hapus data master (keputusan 99) `[owner, 23-24 Nov 2026]` |
| 108 | **Kondisi data kosong baku (pola A)**: dua keadaan. **Kosong sejak awal**: kepala kolom tetap tampil, ilustrasi garis halus buatan SSN (merah primer), judul spesifik ("Belum ada bahan baku"), satu keterangan, **satu aksi nyata** ("Tambah Bahan Baku", "Atur Barang"); tombol "Kembali ke data contoh" dihapus dari aplikasi. **Kosong karena filter**: judul "Tidak ada ... yang cocok dengan filter", kepala kolom dan bar filter tetap, tombol **Atur ulang filter** (ilustrasi abu netral). Di tabel dalam form dan dialog ilustrasi lebih kecil, pola sama. Opsi B (kartu) dan C (ringkas) dibuat lalu **tidak dipilih** `[owner, 24 Nov 2026]` |
| 109 | **Toggle ON/OFF halus** (menyempurnakan 97): trek ramping, teks ON/OFF 10 px bobot medium di dalam trek, ON hijau token sukses, OFF abu netral, bulatan putih berbayangan lembut, geser 170 ms (hormati kurangi-gerak), cincin fokus keyboard, `role="switch"` dan `aria-checked`, label samping tidak berubah mengikuti status, trek lebih besar di layar sentuh. **Dialog Frekuensi opname dirapikan**: label tidak terpotong, kolom label tetap; "Ulangi setiap [angka] [satuan]" satu baris, "Hari" dan "Urutan" berdampingan dan sejajar; keterangan dan contoh jadi satu blok kecil abu-abu; **ringkasan** ("Setiap 1 bulan pada Senin kedua.") di kotak lembut di atas tombol; Hapus jadwal kiri, Batal lalu Terapkan kanan `[owner, 23-24 Nov 2026]` |
| 110 | **Bar aksi form menempel di dasar layar** pada **semua form halaman penuh**, **berapa pun isi halaman** (isi sedikit tetap di dasar, bukan naik di bawah kartu): lebar mengikuti kolom konten dan **tidak menutupi sidebar**; ruang di bawah isi agar isian terakhir tak tertutup; di HP selebar layar, tombol 40 px, aman terhadap area bawah iPhone; dialog tidak berubah `[owner, 24 Nov 2026]` |
| 111 | **Latar halaman abu-abu `#F2F3F5`** di antara sidebar dan kartu konten; sidebar, header, dan kartu tetap putih (kartu terlihat terangkat). **Perubahan PROD Fase 1**: CSS PROD sekarang memakai putih di area itu, sehingga seluruh menu PROD ikut berubah; ditambahkan ke daftar keputusan 103. Tautan "Kembali ke ..." tidak bergaris bawah pada keadaan normal `[owner, 24 Nov 2026]` |
| 112 | **Daftar Stok: filter Jenis berupa dropdown** (Semua jenis / Produk / Bahan) di bar filter; **mengganti** tab Semua/Produk/Bahan pada keputusan 72 `[owner, 24 Nov 2026]` |
| 113 | **Isian berkaitan satu baris** (menyempurnakan 97): mulai 1024 px identitas **Bahan Baku** satu baris (Nama bahan, SKU bahan, Kategori, Status) dan identitas **Supplier** satu baris (Nama supplier, Telepon, Kota, Status); Nama paling lebar, Status paling sempit; tablet boleh dua baris, HP satu kolom; kelompok lain (Faktur: tanggal, sumber, rujukan; Log luar rencana: tanggal, produk, batch; Acuan Baru: nama, satuan hasil, hasil standar) juga dirapatkan; alamat dan keterangan selebar kartu `[owner, 23-24 Nov 2026]` |

### 24 Nov 2026 — Hasil review prototipe revisi 5 sampai 10

Sumber: `BRIEF-REVISI-5-*.md` sampai `BRIEF-REVISI-10-*.md` (berisi jawaban owner per butir) dan gambar `referensi-revisi-5/` sampai `referensi-revisi-10/`. Rincian tampilan ada di `DESIGN.md` prototipe (bagian 2.7).

| # | Keputusan |
|---|-----------|
| 114 | **Paging**: default **25**, pilihan **25/50/75/100**. Kontrol tetap tampil walau data kurang dari 25 (Sebelumnya/Selanjutnya nonaktif); hanya data kosong total yang memakai pola Data kosong. Di HP semua kontrol tetap ada, bertumpuk. Paging **hanya** di daftar utama dan tabel detail panjang (Detail Dokumen, Detail Stok); **dialog pilihan, Salin teks, Informasi Satuan, Riwayat status tanpa paging**, digulir dengan kepala tetap. **Centang semua** di dialog pilihan = semua baris yang sedang tampil sesuai filter; pilihan tersembunyi dipertahankan (menyempurnakan 96) `[owner, 24 Nov 2026]` |
| 115 | **Tombol buat/tambah berikon +** di kiri teks (Tambah Bahan Baku, Buat Purchase Order, Buat Faktur, dll.); tombol lain tanpa ikon plus `[owner, 24 Nov 2026]` |
| 116 | **"Pemesanan Stok" dan "PO" di semua teks layar menjadi "Purchase Order"** (menu, judul, kolom, dropdown sumber Faktur, cetak). Awalan nomor dokumen `PO/` tetap `[owner, 24 Nov 2026]` |
| 117 | **Halaman Detail Dokumen baku** untuk Purchase Order, Faktur Pembelian, Stok Opname, Stok Terbuang, dan Penjualan CK: kartu **Informasi** (label-nilai: Nomor, Supplier/Outlet, Tanggal, Dibuat Oleh, Status), kartu **Detail** (cari, tabel barang, paging, Total), **Riwayat status**, bar bawah **Void** merah di kiri, **Tindakan ▾** dan **Tutup** di kanan. Ikon mata di daftar dan hasil Simpan sama-sama membuka halaman ini (panel samping tidak dipakai untuk dokumen). Tindakan Purchase Order: **Cetak**, **Salin teks**, **Buat Faktur Pembelian**; Kirim Email dan Pengiriman Pembelian **tidak** dibuat. Dokumen tanpa aksi lanjutan tidak menampilkan Tindakan kosong `[owner, 24 Nov 2026]` |
| 118 | **Simpan final dengan popup konfirmasi** di kelima dokumen stok: validasi dulu, lalu "Simpan <dokumen>" / "<Dokumen> akan disimpan dan tidak bisa diubah lagi. Lanjutkan?", **Batal** (fokus awal) dan **Ya, Simpan**. **Simpan Draf** langsung tanpa popup. Dokumen baru **boleh langsung Simpan final** tanpa Draf. **Nomor terbit saat dokumen pertama kali disimpan** (Draf atau final), unik, tidak dipakai ulang (mengubah 82). Rencana, Log, dan Acuan tidak termasuk `[owner, 24 Nov 2026]` |
| 119 | **Cetak dokumen**: Tindakan → Cetak membuka popup "Cetak ..." (Batal, Ya, Lanjutkan), lalu layout **A4 portrait**: label dokumen di kiri atas, **logo Seblak Ngambek** (`docs/bahan-desain/logo-seblak-ngambek.png`, bukan logo SSN) di kanan atas, No./Tanggal Dibuat/Dibuat Oleh, kolom **Dibuat Oleh** (Central Kitchen) dan **Kepada** (Supplier tanpa email); tabel No., SKU, Produk, QTY, Satuan, Harga, Subtotal; **Subtotal n Barang** dan **Total**. Tanpa diskon, pajak, dan sisa tagihan. Baris data kosong disembunyikan; kepala tabel berulang antarhalaman `[owner, 24 Nov 2026]` |
| 120 | **Status Purchase Order hanya dari Faktur final**: **Menunggu** = belum ada Faktur final; **Diproses** = ada Faktur final tetapi masih ada sisa; **Diterima** = semua baris Sisa 0; ditambah Draf dan Void. Faktur Draf tidak mengubah status. Tombol "Tandai Diproses" **tidak ada** `[owner, 24 Nov 2026]` |
| 121 | **Faktur dari Purchase Order**: semua barang PO langsung tampil; **tanpa Atur Barang dan hapus baris**; baris yang sudah lengkap tampil terkunci "Lengkap". Kolom **Dipesan, Sudah diterima** (Faktur final sebelumnya), **Diterima**, **Sisa** = Dipesan − Sudah diterima − Diterima ini, **tidak pernah negatif** (galat bila melebihi). **Simpan aktif** bila ada minimal satu Diterima > 0 dan tidak ada yang melebihi sisa, dengan petunjuk bila nonaktif; Simpan Draf dan Batal selalu aktif. Faktur tanpa PO tetap memakai Atur Barang `[owner, 24 Nov 2026]` |
| 122 | **Dialog baku**: kepala berisi judul dan tombol X, garis pemisah, isi berjarak lega (ringkasan dokumen sebagai label-nilai, bukan teks mentah), kaki dengan tombol rata kanan. Void: kotak peringatan, **Alasan Void wajib**, "Void dokumen" merah di kiri. **Alert di dalam dialog** seukuran teks isi, padding rapat `[owner, 24 Nov 2026]` |
| 123 | **Checkbox halus** sesuai token SSN (kosong, hover, dicentang, sebagian, nonaktif, fokus, galat; area ketuk 44 px) di semua checkbox; **centang semua** di kepala tabel pilihan. Toggle ON/OFF tetap `[owner, 24 Nov 2026]` |
| 124 | **Harga modal bahan = rata-rata tertimbang** per satuan dasar (mengubah 77 dan US-2.1). Saat Faktur final: `harga_baru = (saldo_lama × harga_lama + jumlah_masuk × harga_faktur_per_satuan_dasar) ÷ (saldo_lama + jumlah_masuk)`; bila saldo lama ≤ 0 atau belum punya harga awal, harga baru = harga faktur. **Hanya Faktur final** yang mengubah harga modal; opname, terbuang, produksi, dan penjualan hanya mengubah jumlah. **Void Faktur** dan Faktur bertanggal mundur menghitung ulang dengan memutar seluruh mutasi berurutan (tanggal, lalu opname awal, lalu nomor); hasil Void = seolah Faktur itu tidak pernah ada; Faktur mundur diberi peringatan satu baris. Riwayat Harga Beli mencatat harga per faktur plus harga modal rata-rata sesudahnya. HPP yang sudah dibekukan (Acuan aktif, Log tersimpan) tidak berubah. HPP aktual tetap dihitung di server saat Log disimpan, tidak dibangun di prototipe `[owner, 24 Nov 2026]` |
| 125 | **Satuan tampil**: Daftar Stok dalam satuan dasar; baris Purchase Order dan Faktur dalam satuan pesanan; Pergerakan Stok menampilkan rujukan "2 kg → 2.000 g" `[owner, 24 Nov 2026]` |
| 126 | **Format angka di isian dan tampilan**: uang `Rp177.776` (tanpa spasi), angka `22.222` dan `1.250,5`; berformat **saat diketik** dan saat berisi nilai tersimpan; nilai yang dihitung dan disimpan tetap angka murni. Nol tampil `0`, tidak pernah `-0`. Angka berformat Inggris yang ditempel **tidak** dikonversi (disesuaikan di sumber). Isian Ke Halaman boleh angka polos. Berlaku di semua isian, tabel, kartu, popup, Salin teks, dan Cetak `[owner, 24 Nov 2026]` |
| 127 | **Kotak teks bebas** (Catatan, Alasan Void, catatan koreksi) setinggi sekitar **4 baris** (min 120 px), lebar penuh, bisa ditarik `[owner, 24 Nov 2026]` |
| 128 | **Kartu pertama di semua jenis halaman** (daftar, form, Detail Dokumen, Detail Stok, detail Acuan/Log, detail di HP): Kembali, judul, subjudul/nomor, pesan sistem, dan bagian pertama dalam **satu kartu**; tidak boleh ada kartu yang isinya hanya kepala halaman atau hanya pesan `[owner, 24 Nov 2026]` |
| 129 | **Daftar Stok**: cari, tanggal, Jenis, Kategori, Status, dan tombol **Kolom** dalam satu baris. Kolom panel sakelar (rata kanan, baris selebar panel); Nama Barang dan Aksi tidak bisa disembunyikan. Kolom Keluar dirinci: **Masuk, Pakai Produksi, Terbuang, Terjual, Selisih Opname**; `Akhir = Awal + Masuk − Pakai Produksi − Terbuang − Terjual ± Selisih Opname`. Void Stok Terbuang/Penjualan dan Koreksi Pemakaian yang menambah stok **mengurangi kolom asalnya** (bukan menambah Masuk); Void Faktur mengurangi Masuk `[owner, 24 Nov 2026]` |
| 130 | **Kartu Stok bukan menu sendiri**: ikon mata Daftar Stok membuka **Detail Stok** barang itu. Kartu **Informasi Stok**: Nama, SKU, Jenis, Kategori, satuan dasar dan konversi, **Stok Sekarang**, Min, Status, **Harga Modal Rata-rata per semua satuan terdaftar dalam satu baris** (mis. `Rp16/g · Rp16.000/kg · Rp400.000/sak`; hanya peran yang boleh melihat harga). Lalu **Pergerakan Stok** (kolom saldo berjalan bernama **Stok Setelah**) dan **Riwayat Harga Beli**, berpaging; ikon mata di keduanya langsung membuka Detail Dokumen rujukan. Koreksi Pemakaian dibuat dari halaman ini. Semua tautan lama ke Kartu Stok menuju Detail Stok `[owner, 24 Nov 2026]` |
| 131 | **Kembali ke halaman asal**, label menyebut halaman itu ("Kembali ke Daftar Stok"); filter, paging, dan posisi gulir dipulihkan (memperluas 88) `[owner, 24 Nov 2026]` |
| 132 | **Pesan sistem** (sukses, info, peringatan, galat) tampil di halaman tempat aksi selesai dan **hilang saat pindah halaman** (buka detail lalu kembali, Back browser, ganti menu). Galat isian tetap sampai diperbaiki `[owner, 24 Nov 2026]` |
| 133 | **Stok Opname per satuan**: tiap barang diisi per satuan terdaftar (terbesar ke terkecil, mis. `[1] sak [2] kg [3] g`), dijumlah otomatis ke satuan dasar (`= 27.003 g`). Disimpan: total satuan dasar **dan** rinciannya (tampil lagi di Draf dan Detail). Isian kosong = 0; baris yang semua kosong = belum dihitung. Kolom Satuan dihapus; **Stok sistem** berupa kotak baca saja bersatuan dasar; **Selisih** bersatuan. Di laptop satu baris sejajar Selisih, Catatan, Aksi; di HP boleh bersusun `[owner, 24 Nov 2026]` |
| 134 | **Stok minus hanya dari produksi** (mengubah 15): **boleh** minus dengan peringatan: Log Produksi, Stok Terbuang otomatis Gagal QC, Koreksi Pemakaian. **Ditolak saat Simpan final** bila saldo pada tanggal dokumen **atau tanggal sesudahnya** jadi minus: Stok Terbuang manual, Penjualan CK, dan transaksi lain; galat per baris menyebut stok tersedia dan jumlah diminta (satuan dasar dan satuan dipilih). Simpan Draf tetap boleh. **Void Faktur** yang membuat minus ditolak ("Stok <bahan> akan minus. Catat koreksinya dulu."); Void yang mengembalikan stok boleh. Ringkasan "x stok minus" di Daftar Stok tetap `[owner, 24 Nov 2026]`. **Void Opname** yang membuat saldo pada tanggal opname atau sesudahnya minus juga ditolak (`STOK_MINUS`); koreksinya: catat opname baru yang benar dulu, baru Void opname yang salah `[owner, 26 Nov 2026]` |
| 135 | **Huruf kapital tiap kata** untuk nama menu, judul halaman, judul bagian/kartu, judul dialog, dan label tombol; kata sambung pendek (dan, di, ke, dari, per, atau) kecil kecuali di awal; singkatan tetap (PO, SKU, CK, HPP, QC). Teks penjelasan, isi tabel, isi pesan, dan label isian tidak diubah `[owner, 24 Nov 2026]` |
| 136 | **Kolom tabel segaris**: judul kolom, isi sel, dan isian di dalamnya satu garis; kolom angka (baca saja maupun isian) rata kanan, teks dan dropdown rata kiri; isian mengisi lebar kolom `[owner, 24 Nov 2026]` |
| 137 | **Pengalih tabel bersegmen** (komponen `.seg` PROD, `aria-pressed`) bila satu halaman punya beberapa tabel; satu tabel tampil. Log Produksi: **Hari Ini (n)**, **Lanjutan (n)**, **Rekap Packing (n)**; default Hari Ini, bila kosong segmen pertama yang berisi; segmen kosong tetap bisa dipilih; pilihan, filter, paging, dan gulir pulih saat kembali dari detail `[owner, 24 Nov 2026]` |
| 138 | **QC Tidak Lolos bisa sebagian** (mengubah 29): bila QC packing = Tidak Lolos, isian wajib **Jumlah Tidak Lolos** (awal = seluruh hasil packing, > 0 dan ≤ hasil packing). Stok Terbuang otomatis "Gagal QC" sejumlah itu, **bertanggal keputusan QC** (paling awal tanggal packing). Mengubah jumlah memperbarui dokumen otomatis; QC berubah jadi Lolos membuat dokumen itu Void. Bila **QC Olah = Tidak Lolos dan QC packing kosong**, seluruh hasil packing ikut dibuang sampai QC packing diisi sendiri (QC packing menggantikan). Tampil di detail Log, Daftar Log ("Tidak Lolos · 20 pack"), dan Stok Terbuang. Contoh: packing 100 tgl 20, terjual 30, QC gagal 20 tgl 23 → dibuang 20 tgl 23, stok 50 `[owner, 24 Nov 2026]` |
| 139 | **Nomor dokumen** berupa kotak baca saja berlabel **Nomor** ("Otomatis saat disimpan" atau nomor terbit) di **ujung kanan baris isian** (sejajar Tanggal, Supplier) pada semua form dokumen dan Log; di HP boleh turun baris `[owner, 24 Nov 2026]` |
| 140 | **Kolom kiri beku** pada setiap tabel yang digulir mendatar: kolom acuan (dan kotak centang di sebelahnya bila ada) beserta judulnya tetap diam; latar solid; garis pemisah muncul setelah digeser; tabel yang muat tidak berubah (mengganti "bayangan tepi" di 96) `[owner, 24 Nov 2026]` |
| 141 | **Alur desain**: pen.dev (`SSN.pen`) **hanya untuk design system** (token dan komponen baku Paket A); layar dan alur langsung di prototipe HTML. **Prototipe dinyatakan beres oleh owner 24 Nov 2026** dan menjadi acuan tampilan dan perilaku untuk Dev, bukan kode siap pakai (bagian 2.7) `[owner, 24 Nov 2026]` |
| 142 | **Bahan "Item Lama" tidak diimpor** (mengubah "semua 163 baris diimpor", owner 15 Nov): 24 baris di bawah judul "Item Lama" (baris 144) tab `Stock Master-CK` dilewati; yang diimpor **139** bahan. Dicek PM: tidak ada resep dari 52 produk impor yang memakai bahan Item Lama (`CK-Saos tiram` di resep Chili Oil Dimsum adalah `CK-Saos Tiram` aktif, harga 55 per ml; dua bahan Kerry hanya dipakai "Bumbu Kuah Creamy Kerry" yang bukan produk impor). Baris ekspor Majoo yang hanya cocok ke bahan Item Lama dilewati dan dilaporkan. Harga modal awal dari kolom Harga HPP (dalam bentuk per satuan dasar = kolom J), dengan koreksi impor untuk CK-Mie Telur (750 per Pack) dan CK-Paket Botol 150ml (1.800 per botol); CK-Thai Tea memakai kolom J (18.500 per renceng) `[owner, 24 Nov 2026]`. Gambar: `referensi-brief-dev/113-item-lama.png` |
| 143 | **Impor bahan, lanjutan** (mengubah keputusan 83 soal satuan): (a) **17 baris produk CK** di `Stock Master-CK` baris 3 sampai 22 (CK-Bumbu Kencur, Premix Seblak Otentik Sunda, Premix Seblak Favorit Ngambek, Bumbu Kuning, Sambal Seblak, Chilli Oil, Minyak Bawang, Ayam Tabur, Wonton, Dimsum, Tahu Baso, Bakso, Snack Basreng, Snack Sus Coklat, Chilli Oil Dimsum, Saos Mentai, Tulangan Ayam) **bukan bahan** dan tidak diimpor ke `Master_Bahan`; detailnya produk ada di `HPP Database`. Jadi bahan yang diimpor **122**. Catatan fase 2: nama di master tidak semuanya sama persis dengan `HPP Database` (Chilli Oil Dimsum vs `CK-Chili Oil Dimsum`, Tahu Baso vs `CK-Tahu Bakso`; Chilli Oil, Bakso, Snack Basreng, Snack Sus Coklat tanpa padanan pasti), dan tiga dipakai sebagai sub-resep (Premix Seblak Otentik Sunda di Cilok dan Tahu Cirawang, Bumbu Kuning di Tulangan Ayam). (b) **Satuan #2 dan #3** diimpor bila konversinya terbaca; isian yang sama dengan Satuan #1 dilewati; Daun Pre, Putih Telur, Sereh, Kulit Dimsum, Minyak Goreng (tak terbaca atau beda jenis satuan) dikosongkan dan dilengkapi Inventory lewat web. (c) **SKU kosong** diisi sementara dengan `ID_Bahan`, bisa diganti. (d) **Min Stock tidak diimpor** (Monitor OFF). (e) Usulan PM: baris ekspor Majoo yang cocok ke produk dilewati dan dilaporkan; stok produk mulai 0 dan diisi lewat opname saat fase 2 `[owner, 24 Nov 2026]` |
| 144 | **Hasil hitung fisik opname = patokan** (mengubah perilaku prototipe): dokumen yang final atau di-Void dengan tanggal **sebelum** opname final bahan yang sama (Faktur, Stok Terbuang, Void) tidak mengubah saldo sesudah tanggal opname itu. Sistem menulis baris penyesuaian otomatis di tanggal opname (Kolom_Daftar = Selisih Opname, merujuk dokumen pemicunya), sehingga saldo pada tanggal opname tetap = stok fisik. Contoh: opname fisik 90 g (sistem 100, selisih −10), lalu Faktur +20 g bertanggal sebelum opname → penyesuaian −20, saldo tetap 90, selisih opname total −30. Harga modal tetap ikut Faktur itu (keputusan 124). **Stok awal (impor opname awal) tampil di kolom Awal** Daftar Stok, bukan Masuk atau Selisih Opname (Kolom_Daftar bertambah nilai `Awal`) `[owner, 24 Nov 2026]`. Turunan yang diputuskan PM: dokumen bertanggal sama dengan opname dianggap sebelum opname, **kecuali opname awal impor** (Faktur di hari stok awal menambah stok); cek minus berlaku juga sebelum penyesuaian di hari yang sama (Stok Terbuang melebihi stok saat itu ditolak); Void opname patokan ikut membalik penyesuaian otomatis yang merujuknya dan memindahkannya ke opname final berikutnya bila ada. Kategori penyesuaian otomatis diganti keputusan 145 (Dokumen Terlambat, bukan Selisih Opname) |
| 145 | **Daftar Stok: Masuk dan Keluar sebagai total** (mengubah keputusan 129). Urutan kolom: Nama Barang, Jenis, Kategori, Satuan, **Min** (pindah ke kanan Satuan), Awal, **Masuk**, **Keluar**, Akhir, Status, Aksi; `Akhir = Awal + Masuk − Keluar`. **Masuk** = Faktur (bahan) + Hasil Produksi (produk) + Surplus Opname + Dokumen Terlambat bertanda plus; **Keluar** = Terjual (produk) + Terbuang + Minus Opname + **Pakai Produksi (bahan dan produk sub-resep)** + Dokumen Terlambat bertanda minus. Rincian tersembunyi secara bawaan dan dinyalakan lewat panel **Kolom**; fase 1 hanya menampilkan rincian Faktur, Surplus Opname, Terbuang, Minus Opname, Dokumen Terlambat (Hasil Produksi, Terjual, Pakai Produksi menyusul fase 2). Selisih opname dipecah per baris menurut tanda (plus → Surplus, minus → Minus). Void dan koreksi tetap mengurangi kolom asalnya (129). **Penyesuaian otomatis keputusan 144 berkategori sendiri `Dokumen Terlambat`**, bukan Minus/Surplus Opname, supaya selisih karena telat input tidak terbaca sebagai kelalaian operasional (acuan `referensi-brief-dev/117-selisih-dokumen-terlambat.png`): Detail Dokumen opname menampilkan "Selisih saat hitung −10 g · Dokumen terlambat −20 g (1 dokumen) · Total −30 g"; Pergerakan Stok di Detail Stok berlabel "Penyesuaian dokumen terlambat" dengan rujukan dokumen pemicu serta tanggal dokumen dan tanggal input. Sistem tidak menilai apakah barang sudah datang sebelum dihitung; penilaian di Owner/SPV. **Popup Simpan final** Faktur dan Stok Terbuang yang tanggalnya sama dengan atau sebelum opname final terakhir salah satu barangnya menambah pesan info: "Tanggal dokumen sama dengan atau sebelum opname <tanggal> untuk <n> barang. Stok sesudah opname tidak berubah. Selisihnya dicatat sebagai Dokumen Terlambat." (prototipe revisi 11) `[owner, 24 Nov 2026]`. **Pengelompokan selisih dan nama Dokumen Terlambat diganti keputusan 146** |
| 146 | **Grup Selisih Opname + nama Telat Input** (mengubah 145, prototipe revisi 12). Kolom utama: Nama Barang, Jenis, Kategori, Satuan, Min, Awal, **Masuk**, **Keluar**, **Selisih Opname**, Akhir, Status, Aksi; `Akhir = Awal + Masuk − Keluar + Selisih Opname`. **Masuk** = Faktur + Hasil Produksi; **Keluar** = Terjual + Terbuang + Pakai Produksi; **Selisih Opname** (satu kolom bertanda, minus diberi `−`) = **Selisih Hitung** (fisik − sistem saat opname) + **Telat Input** (penyesuaian otomatis keputusan 144). Surplus/Minus Opname dan Dok. Terlambat +/− dihapus; rincian selalu pas dijumlah ke totalnya. "Dokumen Terlambat" diganti **Telat Input** di semua tempat (berlaku untuk semua jenis dokumen, bukan hanya Faktur): Detail Dokumen opname "Selisih saat hitung −10 g · Telat input −20 g (1 dokumen) · Total −30 g", Pergerakan Stok "Penyesuaian telat input", popup "... dicatat sebagai Telat Input." Bila minimal satu rincian dinyalakan, judul tabel **dua tingkat** (label grup MASUK / KELUAR / SELISIH OPNAME, garis pemisah antar grup, total grup tebal). Kapan Telat Input terisi: tabel bagian 6.4 `[owner, 24 Nov 2026]` |
| 147 | **Kunci kode salah per perangkat/browser, 5 kali, tombol mati 10 menit, untuk SEMUA pintu berkode** (mengubah aturan warisan "8 kali, per pintu untuk semua orang"): pintu HO, HRD, Logistik, Inventory, dan Produksi CK. Tiap browser diberi tanda acak saat pertama membuka halaman; penghitung kode salah disimpan di server **per tanda browser per pintu**. Kode salah ke-5 mengunci **browser itu saja** selama 10 menit; perangkat lain, browser lain, dan incognito tetap bisa masuk, supaya salah ketik satu orang tidak menghentikan produksi. Selama terkunci, tombol Periksa Kode (atau tombol masuk sejenis di pintu HO) **tidak aktif** dengan hitung mundur sisa waktu (mis. "Coba lagi dalam 9:41"), lalu aktif lagi saat kunci lepas; server tetap menolak walau halaman dimuat ulang dan memberi **sisa waktu sebenarnya**. **Tanpa rem darurat global** (pilihan owner 1 B): risiko yang diterima sadar, orang yang sengaja menebak bisa terus berganti browser/incognito; penangkalnya kode akses yang panjang (saran PM minimal 6 karakter, dicek owner di tab Parameter). Ikut rilis v48, jadi menu HO di PROD ikut berubah; PRD as-built `fondasi` dan `attendance` diperbarui saat rilis `[owner, 24 Nov 2026]` |
| 148 | **Tanpa ekspor Majoo: Supplier dan stok awal mulai kosong** (mengubah US-2.7, PRD 4.4 baris Majoo, keputusan 7, dan keputusan PM 6 brief Dev). Supplier ditambah lewat menu Supplier. Stok awal diisi lewat **Stok Opname awal** di sistem (menu Stok Opname, semua bahan) sebelum sistem dipakai penuh; sebelum itu semua stok 0. Aturan PM: opname final **pertama** sebuah barang yang belum punya baris `Kartu_Stok` sebelumnya dicatat `Kolom_Daftar = Awal` (bukan Selisih Hitung) dan mendapat pengecualian opname awal keputusan 144 (dokumen di hari yang sama tetap menambah/mengurangi stok). Barang yang terlewat di opname awal mendapat Awal di opname pertamanya kemudian. Urutan go-live: isi Supplier, opname awal, baru transaksi. Impor awal tinggal bahan + satuan + harga modal awal dari `CK Stock (4).xlsx` dan 52 produk; `Tanggal_Mulai_Stok` tidak dibutuhkan fase 1 `[owner, 24 Nov 2026]` |
| 149 | **Supplier awal diimpor dari daftar owner** (mengubah bagian Supplier keputusan 148): `data-sumber/supplier-awal.csv` (kolom Nama, Keterangan; 28 supplier, dirapikan PM dari daftar owner: duplikat dan baris kosong dibuang, "Univeler" jadi Unilever, "Indo/Alfa" dihapus, "Supplier Shifudo kamis" jadi Supplier Shifudo tanpa keterangan) ikut dialog impor P3. **Telepon boleh kosong hanya untuk hasil impor**; form Supplier tetap mewajibkan Telepon (keputusan 91), jadi saat supplier impor diedit, telepon harus diisi. Impor bisa diulang tanpa menggandakan (cocok per nama, tanpa membedakan huruf besar). Stok awal tetap lewat Stok Opname awal (148) `[owner, 24 Nov 2026]` |
| 150 | **Beranda Produksi CK dihapus**: item "Beranda Produksi CK" di menu samping dan halamannya dihapus. Setelah kode benar, langsung masuk **Daftar Stok**; tombol Kembali dari menu pertama menuju Beranda Central Kitchen `[owner, 25 Nov 2026]` |
| 151 | **Kecepatan pindah menu Produksi CK ≤ 0,5 detik**: saat kode benar, satu panggilan server memuat data semua daftar (Bahan Baku, Supplier, Purchase Order, Faktur, Daftar Stok, Stok Opname, Stok Terbuang) ke memori halaman (masuk pertama boleh 2–4 detik dengan pesan Memuat). Pindah menu dan kembali ke daftar memakai data di halaman tanpa menunggu server, lalu menyegarkan diam-diam di belakang; simpan/Void mengembalikan data terbaru. Server: baca-saja tanpa kunci simpan, nilai kode Parameter di cache. Data bisa tertinggal beberapa detik bila orang lain mengubahnya (diterima). Alasan: satu panggilan Apps Script `google.script.run` + baca Sheet paling cepat sekitar 1 detik `[owner, 25 Nov 2026]` |
| 152 | **Platform pindah**: CK fase 1 dihentikan di Apps Script; **Produksi CK keseluruhan (fase 1 dan 2) dibangun dari awal di stack baru**, modul HRD tetap di Apps Script (`docs/kajian-stack-v2.md`). Login Google per Gmail lewat undangan + peran; tampilan baru (2–3 pilihan); CK live sendiri begitu lolos. Aturan bisnis, keputusan 1 sampai 151, dan prototipe tetap berlaku; keputusan yang khusus kelemahan Apps Script (mis. 151 memori halaman, cache kode) diganti oleh desain stack baru. Cabang `ck-fase-1` hanya acuan logika dan uji `[owner, 25 Nov 2026]` |
| 153 | **Email stok menipis ditunda sampai setelah live CK fase 1**: P5 tidak mengirim email; Daftar Stok tetap menandai barang Menipis (status dan filter). Email dibangun setelah live bila masih dibutuhkan, dengan layanan kirim email yang dipilih saat itu `[owner, 27 Nov 2026]` |
| 154 | **Tombol per status dokumen** (mengubah 117 dan baris "draf boleh di-Void"): **Draf** = Hapus (hapus permanen dengan popup konfirmasi, nomor tidak dipakai ulang), Ubah, Simpan Final; **Final** = Void dengan alasan, plus Cetak dan Buat Faktur Pembelian untuk Purchase Order Menunggu/Diproses (Salin teks dihapus, lihat 156); **Void** = tanpa aksi (Cetak PO boleh). Void hanya untuk dokumen final, juga ditolak di database. Tombol **Tutup** dihapus di semua detail. Hapus Draf boleh oleh peran yang boleh Void (Owner, Manager, Inventory). Detail tersimpan baca saja, Catatan di kartu sendiri. Berlaku PO, Faktur, Stok Opname, Stok Terbuang dan dokumen berikutnya `[owner, 27 Nov 2026]` |
| 155 | **Nama bahan dan produk maksimal 30 karakter** untuk barang baru dan nama yang diubah, di form dan impor (alasan impor "Nama lebih dari 30 karakter"), dicek di fungsi database. Nama lama yang sudah ada tetap sah selama tidak diubah; **impor awal data lama** (database CK masih kosong) termasuk nama lama sehingga tidak dibatasi `[owner, 27 Nov 2026]` |
| 156 | **Salin teks Purchase Order dihapus** (mengubah 117 dan 154): tombol **Tindakan ▾** ikut hilang karena kosong; Cetak tetap tombol sendiri `[owner, 27 Nov 2026]` |
| 157 | **Stok Terbuang wajib 1 foto per barang**: tepat satu foto tiap baris; Draf boleh tanpa foto, **Simpan Final ditolak** (juga di database) bila ada baris tanpa foto. Di HP bisa kamera atau galeri. Foto dikecilkan di perangkat (sisi terpanjang 1280 px, JPEG ±150 KB), disimpan di Supabase Storage privat, hanya peran CK yang bisa melihat; detail menampilkan gambar kecil yang bisa diperbesar. Disimpan selamanya (±5 foto/hari ≈ 4 tahun dalam paket gratis 1 GB). Pengecualian: Stok Terbuang otomatis dari sistem (keputusan 99, saat Void mengembalikan saldo bahan terhapus) tidak perlu foto karena tidak ada barang fisik `[owner, 27 Nov 2026]` |
| 158 | **Kolom rincian Daftar Stok per grup**: menu Kolom berisi kolom biasa (centang per kolom) dan bagian **Rincian** dengan satu sakelar per grup (Masuk: Faktur, Hasil Produksi; Keluar: Terjual, Terbuang, Pakai Produksi; Selisih Opname: Selisih Hitung, Telat Input) plus "Tampilkan semua"; tanda ▸ di judul grup tabel membuka/menutup rincian yang sama. Bawaan: rincian tertutup. Baris tabel rapat. Acuan `referensi-owner-tinjauan-27nov-c/mockup-kolom-daftar-stok.html` `[owner, 27 Nov 2026]` |
| 159 | **Halaman pertama setelah login = Beranda Central Kitchen** (mengganti bagian "langsung masuk Daftar Stok" di 150, yang ditulis untuk login kode aplikasi lama). Daftar Stok satu ketukan dari menu samping `[owner, 28 Nov 2026]` |
| 160 | **Pengisi Rencana dan Log Produksi = peran Inventory** (bersama Owner dan Manager). Tidak ada peran baru PPIC/tim produksi: petugas PPIC memakai akun Inventory. ~~HPP dan margin tetap hanya untuk Owner/Manager~~ (diubah 169: HPP terlihat semua peran CK) `[owner, 28 Nov 2026]` |
| 161 | **PIC di Rencana Produksi = ketik nama bebas** (maks 40 karakter), karena sebagian besar tim CK tidak punya akun aplikasi. Pencatat Log tetap pengguna yang login `[owner, 28 Nov 2026]` |
| 162 | **Acuan Produksi: Sumber dan Hasil** (pola Majoo Stok Sumber → Stok Hasil). **Sumber** = Bahan Baku dan Produk lain. **Hasil** = Produk berjenis Produksi saja; Bahan Baku tidak bisa jadi hasil, supaya harga modal beli (rata-rata Faktur) dan HPP resep tidak saling menimpa dan resep tidak berputar. **+ Acuan Baru membuat data Produk** (jenis Produksi) sekaligus Draf versi 1. Kolom "Stok tersedia" tidak ada di acuan; dipindah ke Rencana dan Log Produksi `[owner, 28 Nov 2026]` |
| 163 | **Sub Produk dan hasil sampingan**. Produk yang dipakai sebagai Sumber di acuan lain otomatis berlabel **Sub Produk** (mis. Adonan Wonton), punya stok sendiri, dan bahan mentahnya terpotong sekali saat sub produk dibuat. Acuan boleh punya **hasil sampingan opsional** (mis. kulit sisa produksi Minyak Bawang): dicatat sebagai Sub Produk tanpa resep sendiri, **harga modal Rp0**, stok bertambah saat Log disimpan, bisa dipilih sebagai Sumber acuan lain, tidak muncul di Rencana. Hasil utama tetap satu `[owner, 28 Nov 2026]` |
| 164 | **Barang dagang = Bahan Baku** (diambil dari principal lalu dijual apa adanya ke outlet, mis. Cup Sablon, Aluminium Foil Tray, Squash, Sirup, Mie). Satu data di Bahan Baku dengan tanda **"Bisa dijual ke Outlet"** sehingga muncul di Penjualan ke Outlet; masuk lewat Faktur, keluar lewat Penjualan, stok tidak terbelah. Produk duplikat ber-M = 1 hasil impor (`ISIAN-OWNER-FASE2.md` B2–B15) **dinonaktifkan**. Jenis produk "Dagang" tidak dipakai lagi `[owner, 28 Nov 2026]` |
| 165 | **Produk kemasan dan packing** (mengganti pola "Lanjutan packing" dan jawaban PRD 10 butir 13). Acuan masak hanya berisi bahan masak. Tiap varian kemasan (mis. Minyak Bawang Botol 150 ml, Botol 250 ml, Refill 250 g) punya **Aturan kemasan** di Acuan produk induknya: isi (satuan dasar induk) + bahan kemasan (botol, segel, label, pouch) per 1 kemasan; menambah varian membuat Produk berjenis Kemasan_Ulang. **Satu Log Produksi** mencatat hasil masak (curah) lalu bagian **Packing** berisi banyak varian sekaligus; sisa yang tidak dipacking tetap jadi stok curah. **Packing dari stok** curah boleh kapan saja tanpa Log masak baru. Simpan: stok curah += hasil, curah −= isi × jumlah, stok varian += jumlah, bahan kemasan −= aturan × jumlah. **HPP curah per satuan** = (Σ bahan masak × (1 + biaya tambahan %)) ÷ hasil; standar memakai hasil standar, aktual memakai hasil real Log. **HPP per kemasan** = isi × HPP curah + Σ harga bahan kemasan; tanpa biaya tambahan khusus packing. HPP hanya Owner/Manager `[owner, 28 Nov 2026]` |
| 166 | **Acuan Packing menu sendiri** (melengkapi 165). Berisi varian kemasan per produk induk: isi + bahan kemasan per 1 kemasan, dan menampilkan **biaya kemasan** saja (tanpa HPP bahan mentah). HPP lengkap per kemasan dihitung otomatis dan masuk harga modal stok varian. **Resep untuk tim CK**: menu Acuan Produksi; Rencana dan Log menampilkan **kebutuhan bahan × batch**; tombol **Cetak kartu resep** (A4, tanpa harga) untuk ditempel di dapur `[owner, 28 Nov 2026]` |
| 167 | **Log Produksi bertahap dalam satu halaman** (mengganti Draf Log dan "Lanjutan packing" lama). Status **Dimasak** (hasil masak disimpan: stok curah masuk, bahan masak terpotong) → **Dipacking** (boleh beberapa kali, tiap packing bertanggal: stok varian masuk, curah dan bahan kemasan terpotong pada tanggal packing) → **Selesai** (setelah QC packing). Jumlah packing tidak boleh melebihi sisa curah Log itu. Mengubah angka yang sudah disimpan menulis baris koreksi di kartu stok. Tidak ada menu "Packing dari stok" `[owner, 28 Nov 2026]` |
| 168 | **Daftar Log digabung ke Log Produksi**. Satu menu berisi daftar Log (filter tanggal dan status, Cari) dengan bagian **Hari ini** berisi kartu dari Rencana. Menu grup Produksi: Acuan Produksi, Acuan Packing, Rencana Produksi, Log Produksi `[owner, 28 Nov 2026]` |
| 169 | **Harga dan HPP terlihat oleh semua peran yang boleh membuka menu CK** (Owner, Manager, Inventory), sama dengan fase 1 (`boleh_lihat_harga`). Pembatasan cukup lewat akses menu. Mengganti aturan lama "HPP hanya Owner/Manager" dan "tanpa HPP di Rencana/Log". Hak **Aktifkan resep** dan **Acuan Baru** tetap Owner/Manager `[owner, 28 Nov 2026]` |
| 170 | **Acuan Packing tanpa info produk** (mengubah 165 dan 166). Acuan Packing hanya berisi **nama packing** (mis. "Botol 150 ml", maks 40 karakter), satuan kemasan, **komposisi bahan packing** per 1 kemasan, dan **modal packing**; satu acuan bisa dipakai banyak produk. **Isi per kemasan** diatur sekali di Acuan Produksi produk induk, bagian **Kemasan jual** (pilih Acuan Packing + isi); dari situ terbentuk produk stok "<Produk> <Nama packing>" (jenis Kemasan_Ulang). Di Log, baris packing memilih Acuan Packing dari kemasan jual produk itu. Label "HPP curah" diganti **"Modal per gram (sebelum dikemas)"**. Acuan mockup: `referensi-fase2-owner/1-mockup-packing-kemasan.html` revisi 3 `[owner, 28 Nov 2026]` |
| 171 | **Waste dari kejadian nyata** (mengganti baseline "Tren/median batch" dan `Sumber_Baseline` lama). Waste Log = **kekurangan hasil real dibanding hasil standar resep versi yang dipakai** (bila hasil ≥ standar, 0) **+ jumlah gagal QC** (dalam satuan dasar, termasuk curah dibuang). **Toleransi waste per produk** diatur di Acuan (awal 5%); di atas toleransi diberi tanda dan catatan wajib. QC pindah ke tahap packing dan bisa **sebagian per kemasan** (kolom Tidak lolos QC; yang tidak lolos otomatis Stok Terbuang "Gagal QC" bertanggal packing; status QC Lolos / Lolos sebagian / Tidak lolos). Satuan modal di tampilan **per 100 g / 100 ml** (barang satuan per pcs) `[owner, 28 Nov 2026]` |
| 172 | **Bahan menyusut**. Bahan di acuan bisa ditandai **menyusut**. Di Log, kebutuhan bahan berkolom Stok tersedia, **Takaran sebelum ditimbang** (resep × batch) dan **Takaran setelah ditimbang** (hanya bisa diisi untuk bahan menyusut). **Stok yang terpotong = takaran sebelum ditimbang**; angka setelah ditimbang hanya untuk melihat persen susut `[owner, 28 Nov 2026]` |
| 173 | **Atur kategori** (Bahan Baku dan Acuan Produksi). Pilihan "+ Kategori baru" diganti "Atur kategori…" yang membuka popup: tambah, ubah nama (berlaku di semua item yang memakai), hapus. **Kategori yang masih dipakai tidak bisa dihapus** (termasuk oleh item nonaktif/terhapus), dengan keterangan jumlah pemakainya. Kategori Bahan Baku dan Produk tetap terpisah (`ck.kategori.jenis`). Acuan mockup `referensi-owner-p8r-b/mockup-ringkasan-kategori.html` `[owner, 28 Nov 2026]` |
| 174 | **Jenis produk: Produk dan Sub Produk** (mengganti label otomatis). Form Acuan Produksi berisi pilihan **Jenis: Produk / Sub Produk**. **Produk wajib punya minimal satu Kemasan jual** (varian packing); **Sub Produk tidak punya bagian Kemasan jual** (bahan setengah jadi, mis. Adonan Wonton). Keduanya boleh dipakai sebagai bahan resep lain. Di Log, Produk melewati tahap packing; Sub Produk langsung Selesaikan Log setelah hasil masak disimpan. Siapa yang bisa dijual ke Outlet dibahas di desain Penjualan ke Outlet `[owner, 29 Nov 2026]` |
| 175 | **Istilah "curah" diganti "belum dikemas"** di semua layar dan cetak (mis. "Sisa belum dikemas 5.450 g", "Modal per gram (sebelum dikemas)" tetap) `[owner, 29 Nov 2026]` |
| 176 | **Dibuang sebelum dikemas**: baris "Curah dibuang" di tabel packing diganti isian tersendiri di bawah tabel, **"Terbuang karena gagal QC (g)"** (owner 29 Nov, mengganti "Dibuang sebelum dikemas"); bila diisi, Catatan QC wajib. Tetap dihitung sebagai waste gagal QC (171). Keterangan isi di baris packing ditulis per kemasan + total, mis. "isi 150 g · total 750 g" `[owner, 29 Nov 2026]` |
| 177 | **Istilah berat bahan menyusut**: "Takaran sebelum/setelah ditimbang" (172) diganti **"Berat sebelum diproses"** dan **"Berat setelah diproses"** di semua layar dan cetak `[owner, 29 Nov 2026]` |
| 178 | **Hapus aman Acuan**. Acuan Packing bisa dihapus bila tidak dipakai di Kemasan jual resep mana pun (bila dipakai, ditolak "Dipakai di N resep"). Produk di Acuan Produksi bisa dihapus bila belum pernah dipakai (tidak ada di Rencana, Log, stok, Penjualan, dan bukan bahan resep lain); bila sudah pernah dipakai, Hapus ditolak dan diarahkan ke **Nonaktifkan** supaya riwayat dan stok aman. Selalu dengan konfirmasi. Draf versi yang belum aktif bisa dibuang tanpa menghapus produknya `[PM, 29 Nov 2026]` |
| 179 | **Atur satuan kemasan** di Acuan Packing memakai popup seperti Atur kategori (173): tambah, ubah, hapus hanya bila tidak dipakai `[owner, 29 Nov 2026]` |
| 180 | **Barang Penjualan ke Outlet**: Produk (per varian Kemasan jual) dan Bahan Baku bertanda "Bisa dijual ke Outlet". **Sub Produk tidak bisa dijual**. Barang yang dijual per satuan tetap memakai Acuan Packing nyata (mis. Wonton → "Plastik isi 10 pcs"), sesuai 174 `[owner, 29 Nov 2026]` |
| 181 | **Alur Penjualan ke Outlet**: Draf → Final (stok CK keluar) → Void (stok kembali). Tahap Dikirim → Diterima outlet ditambahkan saat modul inventory outlet dibuat `[owner, 29 Nov 2026]` |
| 182 | **Stok kurang saat Final Penjualan boleh** (stok menjadi minus) dengan peringatan berangka sebelum konfirmasi; dikoreksi lewat Log Produksi atau Stok Opname (mengecualikan larangan minus fase 1 khusus Penjualan ke Outlet) `[owner, 29 Nov 2026]` |
| 183 | **Grup menu Penjualan** dengan submenu **Harga Produk** dan **Penjualan ke Outlet** (mengubah 168 untuk letak Penjualan). Harga jual Outlet diatur di menu **Harga Produk** (bukan di form barang): daftar semua barang yang bisa dijual (180) dengan harga Outlet yang bisa diubah; **semua peran CK** boleh mengubah. Satu harga untuk semua outlet tetap berlaku (73) dan masih bisa diubah per baris di Penjualan `[owner, 29 Nov 2026]` |
| 184 | **Pembayaran dari outlet belum dicatat** (tanpa status Lunas/Belum lunas) sampai ada kebutuhan `[owner, 29 Nov 2026]` |
| 185 | ~~**Cetak Penjualan ke Outlet = satu Nota dengan harga**~~ (diubah 204: ditambah Surat Jalan) (tanpa Surat Jalan terpisah; menggantikan sebutan surat jalan di 74 dan 87) `[owner, 29 Nov 2026]` |
| 186 | **Pembeli dan menu Pembeli**. Isian "Outlet" di Penjualan diganti **Pembeli**, dipilih dari menu baru **Data Utama › Pembeli** (isian sama dengan Supplier: nama, telepon, alamat, kota, catatan, status). Outlet sendiri, outlet mitra, dan pembeli di luar outlet dibuat dulu di sana. Menu Pembeli langsung memakai database (pola Supplier). Hanya pembeli Aktif yang bisa dipilih; pembeli yang sudah punya Penjualan tidak bisa dihapus, cukup dinonaktifkan `[owner, 29 Nov 2026]` |
| 187 | **Nama menu dan harga** (mengubah 183): grup **Penjualan** berisi **Harga Produk** dan **Penjualan** (bukan "Penjualan ke Outlet"). Kolom harga bernama **Harga Jual**: satu harga untuk semua pembeli, masih bisa diubah per baris (73) `[owner, 29 Nov 2026]` |
| 188 | **Kop cetak Snara Food** dengan logo (`referensi-owner-p8f/logo-snara-food.png`) di **semua cetakan CK**: PO, kartu resep, Log Produksi, Nota Penjualan. Tanda tangan Nota cukup **Diserahkan** dan **Diterima** tanpa keterangan pihak `[owner, 29 Nov 2026]` |
| 189 | **Varian kemasan ditampilkan berkelompok per produk induk** (tampilan saja; database tetap: tiap varian barang stok sendiri, PRD 165/170). Baris kelompok abu berisi nama produk + jenis/kategori + jumlah varian, selalu terbuka (tanpa buka-tutup); baris varian menjorok dengan nama kemasan saja. Berlaku di **Harga Produk** (kolom Kategori pindah ke baris kelompok; Bahan Baku yang bisa dijual dikumpulkan di kelompok terakhir "Bahan Baku"), **Atur Barang di Penjualan** (baris kelompok tidak bisa dicentang; form dan Nota tetap nama lengkap), dan **Daftar Stok** (baris kelompok = stok belum dikemas produk induk, tetap bisa dibuka ke Detail Stok; Sub Produk dan Bahan satu baris biasa). Pencarian cocok ke nama produk atau kemasan dan judul kelompok selalu ikut tampil; kelompok yang terpotong halaman mengulang judul "(lanjutan)". Mockup: `referensi-owner-p8g/mockup-kelompok-varian.html` `[owner, 29 Nov 2026]` |
| 190 | **Filter Status berikon di semua menu**: pilihan di filter Status memakai lencana yang sama dengan kolom tabel (komponen `Status`: ikon + warna), dengan kotak centang dan jumlah per status, serta tombol "Hapus filter". Berlaku di semua filter status fase 1 dan 2. Mockup layar 1 `referensi-owner-p8g/mockup-filter-cetak-wa.html` `[owner, 29 Nov 2026]` |
| 191 | **Rencana packing per varian**: di form Rencana Produksi, tiap Produk menampilkan baris Kemasan jual dengan isian **jumlah kemasan** (boleh kosong). Total isi tidak boleh melebihi hasil standar (batch × hasil standar); sisanya tampil "Sisa belum dikemas". Sub Produk tanpa baris packing. **Bahan packing** (komposisi Acuan Packing × jumlah) ikut masuk Total Kebutuhan Bahan, dipisah dari bahan masak. Log Produksi dari Rencana mengisi awal baris packing dari rencana ini, tetap bisa diubah. **Cetak Rencana Produksi** A4 tanpa harga: kop Snara Food, tanggal produksi, dibuat oleh, waktu cetak; tabel Produk (batch, hasil, PIC, prioritas) dengan **tiap varian satu baris di bawah produknya**; Kebutuhan bahan dipisah Bahan masak / Bahan packing dengan kolom Stok CK dan Cek; tanda tangan Disiapkan · Diperiksa. Mockup layar 2a/2b `[owner, 29 Nov 2026]` |
| 192 | **Kirim ke WA** untuk dokumen yang bisa dicetak, tahap ini **PO, Nota Penjualan, Rencana Produksi** (Log dan kartu resep menyusul). Tindakan "Kirim ke WA" di bawah Cetak, membuka dialog: Penerima (nomor terisi dari Telepon Supplier/Pembeli, bisa diubah; Rencana kosong), Pesan bawaan yang bisa diubah, lampiran **PDF yang sama dengan hasil Cetak**. HP: menu bagikan bawaan (Web Share API, berkas PDF + teks), pengguna memilih WhatsApp dan kontak. Laptop: menu bagikan bila didukung; bila tidak, PDF diunduh dan WhatsApp Web (`wa.me`) terbuka ke nomor penerima dengan pesan terisi. Tanpa server/API WhatsApp berbayar. Mockup layar 3–5 `[owner, 29 Nov 2026]` |
| 193 | **Daftar berisi lebih dari satu item di tabel atau cetakan = satu baris per item**, tidak digabung koma dalam satu sel (mis. bahan packing per Kemasan jual di kartu resep: kemasan sebagai baris kelompok, tiap bahan packing satu sub-baris dengan jumlah dan satuan di kolom sendiri). Berlaku di semua layar dan cetak CK; agent memeriksa wilayahnya. Gambar `referensi-owner-p8g/03-kartu-resep-bahan-packing-satu-baris.png` `[owner, 29 Nov 2026]` |
| 194 | **Foto wajib saat gagal QC**: di kartu Catatan QC Log ada bagian **Foto QC** (ambil kamera atau pilih galeri, 1–3 foto, pratinjau kecil + hapus). Wajib minimal 1 foto bila "Terbuang karena gagal QC" diisi atau ada kemasan tidak lolos QC, sama seperti Catatan QC. Foto dikecilkan di perangkat (sisi terpanjang ±1600 px, JPEG ±200 KB) sebelum disimpan. Prototipe: foto hanya di memori halaman; saat integrasi database disimpan di Supabase Storage bucket privat dengan RLS. Detail Log menampilkan foto; cetak Log menulis jumlah foto. Gambar `referensi-owner-p8g/05-catatan-qc-foto.png` `[owner, 29 Nov 2026; detail PM]` |
| 195 | **Kartu resep: takaran cukup 1 batch** (mengganti kolom 1/2/3 batch): tabel bahan berisi No, Bahan, Takaran per 1 batch, Catatan. Tim CK yang menghitung kelipatannya. Gambar `referensi-owner-p8h/01-kartu-resep-cukup-1-batch.png` `[owner, 29 Nov 2026]` |
| 196 | **Kartu resep: Kemasan jual cukup daftar varian kemasan** (mengubah contoh di PRD 193 untuk kartu resep): satu baris per kemasan dengan nama kemasan dan isi per kemasan, tanpa rincian bahan packing. Rincian bahan packing ada di Acuan Packing. Gambar `referensi-owner-p8h/03-kartu-resep-kemasan-cukup-varian.png` `[owner, 29 Nov 2026]` |
| 197 | **Acuan Packing**: tombol **Hapus** juga tersedia saat detail dibuka dalam mode Ubah (dari ikon Ubah di tabel), dengan dialog konfirmasi yang sama. Ditambah tombol **Cetak** di detail: A4 dengan kop Snara Food, pola sama dengan kartu resep (informasi packing, tabel komposisi satu baris per bahan), **tanpa harga** seperti kartu resep dan Cetak Rencana. Gambar `referensi-owner-p8h/02-acuan-packing-ubah-tanpa-hapus.png` `[owner, 29 Nov 2026]` |
| 198 | **Kirim ke WA di laptop** (mengubah bagian Laptop di PRD 192): di laptop tidak memakai menu bagikan bawaan OS (macOS tidak menampilkan WhatsApp). PDF diunduh otomatis, lalu **WhatsApp Web** (`web.whatsapp.com`) terbuka dengan pesan terisi. Bila nomor penerima kosong, WhatsApp Web menampilkan pemilih chat; bila terisi, langsung ke chat nomor itu. Lampiran PDF dilampirkan manual oleh pengguna (browser tidak bisa melampirkan berkas ke WhatsApp Web). HP tetap memakai menu bagikan. Gambar `referensi-owner-p8h/04-kirim-wa-laptop-menu-bagikan.png` `[owner, 29 Nov 2026]` |
| 199 | **Hak ubah harga jual** (mengubah 183 "semua peran CK" dan 73 "boleh diubah di tiap baris"): **Harga Jual** di menu Harga Produk hanya bisa diubah **Owner**. **Harga per baris di Nota Penjualan** hanya bisa diubah **Owner dan Manager**; bagi Inventory harga baris terkunci mengikuti Harga Jual (hanya-baca). Manager dan Inventory tetap melihat daftar Harga Produk. Database fase 2: RLS menegakkan aturan yang sama `[owner, 29 Nov 2026]` |
| 200 | **Logout otomatis setelah 24 jam tidak dipakai** (berlaku seluruh aplikasi SSN, bukan hanya CK): bila aplikasi tidak dipakai (tidak ada ketukan, ketikan, atau pembukaan layar) selama **24 jam** di satu perangkat, pengguna dikeluarkan dan harus login Google lagi, dengan pesan "Sesi berakhir karena tidak dipakai 24 jam". Alasan: ada HP/laptop CK yang dipakai bergantian, sehingga catatan bisa tercatat atas nama orang lain (owner 1 B). Dibuat di aplikasi (gratis), bukan pengaturan Supabase berbayar. Menonaktifkan akses di menu Pengguna tetap langsung berlaku `[owner, 29 Nov 2026]` |
| 201 | **Opname hari ini dan terlewat**: target opname hari ini = bahan yang frekuensi opname-nya (Bahan Baku) jatuh hari ini; "sudah" = ada di Stok Opname final hari ini. **Terlewat** = bahan yang jadwal terakhirnya sebelum hari ini tidak punya opname final di hari jadwal itu. Peringatan terlewat **hilang saat jadwal berikutnya tiba** (bahan masuk target hari itu) atau saat bahan diopname; akibatnya bahan Harian tidak pernah tampil terlewat. Riwayat opname terlewat dihitung dari jadwal + riwayat opname (tanpa tabel baru) dan dipakai di topik audit `[owner, 29 Nov 2026]` |
| 202 | **Beranda Central Kitchen = papan tugas pagi** (mengganti isi contoh template), sesuai mockup `referensi-beranda-ck/mockup-beranda-ck.html` revisi 6 memakai komponen bawaan template. **Perlu tindakan hari ini**: kartu angka Perlu dibeli (kurang untuk rencana hari ini + besok, lalu di bawah Min/minus, barang ganda tampil sekali), Produksi hari ini (+ belum dikemas dari hari sebelumnya), Opname hari ini (sudah/target + terlewat, PRD 201), Telat Input 7 hari; masing-masing dengan kartu daftar. **Ringkasan CK**: Nilai stok, Penjualan bulan ini, Waste 7 hari, Produksi bulan ini, grafik Penjualan vs pembelian (7 hari/30 hari/3 bulan + total dan selisih), Harga bahan naik 30 hari, Waste per produk, dan satu tempat untuk kartu audit. Daftar maksimal 5 baris (laptop) / 4 (HP), lebih dari itu bergulir di dalam kartu; judul dan kaki kartu angka satu baris supaya sejajar. Urutan sama untuk semua peran `[owner, 29 Nov 2026]` |
| 203 | **Hak Acuan Packing**: membuat dan mengubah Acuan Packing (serta satuan kemasan) boleh **Owner, Manager, dan Inventory**. Hapus Acuan Packing tetap Owner/Manager (keputusan 99, PRD 178). Mengganti batas prototipe lama yang hanya Owner/Manager `[owner, 29 Nov 2026]` |
| 204 | **Surat Jalan 100 × 150 mm dari Penjualan** (mengubah 185: Penjualan kini punya dua keluaran dari transaksi yang sama). Cetak dan Kirim ke WA di Penjualan Final memberi pilihan **Nota Penjualan** (A4, dengan harga, tetap seperti sekarang, terpilih bawaan) atau **Surat Jalan** (struk 100 × 150 mm hitam-putih, **tanpa nominal apa pun**, untuk Xprinter XP-420B 203 dpi). Surat Jalan: kop logo Snara versi struk, nomor PJ dan tanggal di tiap lembar; Pembeli dan Dibuat oleh (peran pencatat) hanya di lembar pertama; kolom No/Barang (varian di bawahnya)/Jumlah+satuan; "Halaman x dari y", "Bersambung ke halaman …"; catatan pengiriman dan tanda tangan Diserahkan/Diterima di lembar terakhir. Cetak dari HP lewat menu bagikan PDF ke aplikasi printer. Acuan `referensi-surat-jalan/` (PDF v3 disetujui owner) `[owner, 1–2 Des 2026]` |
| 205 | **Tombol aksi seragam di semua menu CK** (owner uji P12f, grilling 2 Des). Halaman detail: tombol hanya di bilah bawah (menu "⋯ Tindakan" dihapus, tanpa tombol dobel atas/bawah). Urutan: berbahaya kiri (Void/Hapus, bingkai merah lembut ala Log Produksi) · pendukung (bingkai) · utama paling kanan (merah). Cetak jadi tombol utama bila tidak ada aksi utama lain. Ikon tetap per aksi (Void Ban, Hapus Trash2, Ubah Pencil, Cetak Printer, Kirim ke WA MessageCircle, Simpan Draf Save, Simpan Final/Simpan/Aktifkan/Selesaikan Check, Buat/Tambah Plus, Buat Faktur Receipt, Import Upload, Lihat Eye, Kolom Settings2); Batal tanpa ikon; menu ⋯ daftar ikut berikon. Kirim ke WA hanya PO, Penjualan, Rencana (detail + menu ⋯ daftar di baris yang punya Cetak). Label: "Simpan Final" untuk dokumen, "Buat dokumen", dialog "Void dokumen"/"Ya, hapus" (Log/Rencana tetap "Void Log"/"Void Rencana"). Acuan `referensi-tombol/` `[owner, 2 Des 2026]` |
| 206 | **Kartu "Opname hari ini" di Stok Opname** (temuan uji tim CK 3 Des, owner grilling Q1–Q19 + revisi mockup). Kartu lipat di atas daftar dokumen Stok Opname (tidak di Stok Terbuang), untuk semua peran yang bisa membuka menu. **Bawaan tertutup**, pilihan buka/tutup diingat per perangkat. Saat tertutup (satu baris di laptop): kiri "Opname hari ini · <tanggal>" + angka besar **sudah / target** + persen; tengah **garis bersegmen** per status (hijau Sudah, biru Draf, abu Belum, merah Terlewat) + legenda jumlah; kanan tombol **Opname sekarang · N barang** (bingkai, ukuran kecil) + ⌄. HP bertumpuk, tombol selebar kartu di bawah. Dibuka: tabel Barang · Kategori · Jadwal · Status (ikon status sama dengan legenda), urut Terlewat → Belum → Draf → Sudah lalu nama, maks 5 baris laptop / 4 HP lalu bergulir di dalam kartu, **tanpa stok sistem**. Target dan terlewat mengikuti PRD 201; Draf belum dihitung sudah. **Opname sekarang** membuka form Buat dokumen berisi semua barang Terlewat + Belum dalam satu dokumen (bahan dan produk), dengan toast "N barang dari jadwal hari ini ditambahkan"; bila sudah ada Draf hari ini tombol menjadi **Lanjutkan SO-…** yang membuka Draf itu dan menambahkan barang jadwal yang belum ada. Di form (baru dan Draf) tampil chip "N dari jadwal hari ini" dan tanda kecil **Terlewat** / **Jadwal hari ini** per barang; tidak tercetak dan tidak tampil di detail Tersimpan. Tidak ada jadwal: kartu satu baris "Tidak ada jadwal opname hari ini". Tampilan kartu: bayangan lembut + gradasi tipis, tanpa garis merah. Mockup `referensi-opname-hari-ini/mockup-opname-hari-ini.html` revisi 3 `[owner, 3 Des 2026]` |
| 207 | **Jadwal opname produk (Belum dikemas)** (mengubah 201: target opname kini bahan + produk). Hanya **produk induk jenis Produk**; varian kemasan dan Sub Produk tidak dijadwalkan (bahan packing tetap ikut jadwal Bahan Baku). Diatur di **Acuan Produksi** kartu Informasi produk, baris "Jadwal opname (Belum dikemas)" + tombol **Atur jadwal** dengan dialog sama persis dengan Frekuensi opname Bahan Baku. Disimpan di data produk (bukan versi resep): langsung tersimpan tanpa Draf/Aktifkan, tidak tercetak di kartu resep. **Hanya Owner dan Manager** yang bisa mengubah; Inventory melihat teks jadwal. Produk baru dan hasil impor hari-H "Belum dijadwalkan". Produk dihitung **Sudah** bila baris Belum dikemas-nya terisi di Stok Opname final hari itu; baris varian boleh kosong. Beranda (kartu angka + daftar Opname hari ini) ikut menghitung produk dengan aturan yang sama sehingga selalu klop dengan Stok Opname; keterangan menjadi "sesuai jadwal di Bahan Baku dan Acuan Produksi" `[owner, 3 Des 2026]` |
| 208 | **Kartu "Produksi hari ini" di Log Produksi + layar penuh dapur** (temuan uji tim CK 3 Des, owner grilling Q1–Q16 + revisi mockup). Kartu lipat di atas daftar Log, pola dan komponen sama dengan 206. Tertutup (satu baris laptop): kiri "Produksi hari ini · diperbarui HH.MM ↻" + angka besar **batch dicatat / batch Rencana** + persen; tengah garis bersegmen **per batch** (hijau Selesai, coklat-kuning Dipacking, biru Dimasak, abu Belum dicatat) + legenda; kanan **Layar penuh** + ⌄. HP bertumpuk dengan "+N di luar rencana" di legenda. Dibuka: tabel Produk · Batch x/y (garis kecil) · Status (lencana Log yang ada) · tombol; urut Dimasak → Dipacking → Belum dicatat → Selesai. Isi: produk Rencana Aktif hari ini (batch dikurangi batch Void), Log hari ini **di luar rencana** (tanda, tanpa target, tidak ikut total), dan **Belum dikemas dari hari sebelumnya** (kotak kuning, umur sisa, tombol). Tombol: masih ada batch belum dicatat → **Catat hasil masak**; sudah dimasak belum selesai dikemas → **Tambah packing** (membuka Log di form packing); Selesai → **Lihat LP-…**. Tanpa Rupiah. Data diperbarui otomatis **tiap 15 menit**, saat ↻, dan setelah tim menyimpan Log. **Layar penuh** (halaman monitor tanpa menu samping, alamat tetap untuk bookmark, hanya lihat): kepala (judul, tanggal, jam berjalan, diperbarui/berikutnya, Keluar/Esc) dan kartu ringkas batch **diam**; di bawahnya ubin Card per produk 4 kolom (nama, x/y batch + lencana, garis batch, kaki nomor Log; tepi kiri + gradasi tipis warna status) lalu bagian ubin Belum dikemas (tepi kuning); minimal **2 baris ubin utuh** di LCD; area ubin **bergulir otomatis pelan**, jeda ±5 detik di dasar lalu kembali ke atas, berhenti bila pengguna menggulir. Dipakai di laptop dapur + LCD dengan login biasa; saat sesi 24 jam (PRD 200) berakhir tampil "Sesi berakhir, silakan login lagi" + tombol login, lalu kembali ke layar penuh. Tanpa perubahan database. Mockup `referensi-produksi-hari-ini/mockup-produksi-hari-ini.html` revisi akhir `[owner, 3 Des 2026]` |
| 209 | **Halaman form/detail CK melebar penuh** (temuan owner cek Staging P13, 3 Des, grilling Q1–Q6 semua A). Form dan detail Stok Opname, Stok Terbuang, Inventori Stok (detail), Purchase Order, Faktur Pembelian, Bahan Baku, Supplier, Pembeli tidak lagi dibatasi 1.100 px (`max-w-invoice`): isi mengisi lebar seperti Penjualan dan menu fase 2, tanpa batas lebar baru; isian Informasi dan kolom tabel ikut melebar; saat menu samping dibuka/dikecilkan isi ikut bergerak seperti fase 2. HP, halaman daftar, dan hasil cetak tidak berubah. Tes penjaga: semua form/detail CK di 1280 px, menu samping terbuka dan kecil, tanpa ruang kosong di kanan. |
| 210 | **Kartu "PO belum difakturkan" di Faktur Pembelian** (temuan owner 3 Des, grilling Q1–Q10 + revisi mockup 1). Kartu lipat di atas daftar Faktur, komponen dan gaya sama dengan 206/208. Dihitung: PO status Menunggu + Diproses bertanggal 10 hari terakhir (hari ini + 9 hari sebelumnya, Asia/Jakarta); Draf/Void tidak. Angka besar = jumlah PO (tanpa pembagi, tanpa Rupiah). Segmen, tiap PO tepat satu, berurutan: Lama (merah, umur > 7 hari) → Ada Draf faktur (abu) → Diterima sebagian (biru) → Menunggu (kuning). Dibuka: Nomor PO · Supplier · Tanggal · Umur · Barang "x dari y diterima" · Status · tombol **Buat faktur** (form Faktur dari PO) / **Lanjutkan** (Draf faktur PO itu); urut paling lama di atas; maks 5 baris laptop/4 HP lalu bergulir; latar tabel netral. Baris "+N PO lebih dari 10 hari belum difakturkan · Lihat" (daftar PO tersaring Menunggu+Diproses). Kosong: "Semua PO sudah difakturkan". Bawaan tertutup, diingat per perangkat, semua peran yang punya menu Faktur. Mockup `referensi-po-belum-difaktur/`. |
| 211 | **Kartu ringkas tidak menggeser tabel saat dimuat** (temuan CI gabungan P13 3 Des, owner "1a"). Kartu Opname hari ini, Produksi hari ini, dan PO belum difakturkan menampilkan kerangka abu setinggi kartu tertutup (plus isi bila tersimpan terbuka) sejak halaman dibuka, sehingga tabel di bawahnya tidak terdorong turun saat data datang (selisih ≤ 2 px). Muat ulang tidak kembali ke kerangka. Diterapkan di komponen bersama. |

---

## 10. Masih terbuka

Pada 14 Nov 2026 owner menyetujui seluruh usulan di bagian ini; yang sudah diputuskan pindah ke
bagian 9. Yang tersisa di bawah **tidak menghalangi dev** memulai fase 1.

| # | Hal | Rencana |
|---|-----|---------|
| 1 | **Kiriman CK ke outlet** (R7). CK keluar Majoo, outlet tetap di Majoo, jadi barang kiriman harus tetap masuk stok Majoo outlet | Diputuskan: fase 3 (Kirim) menghasilkan surat jalan, orang outlet yang input ke Majoo. Yang belum: bentuk surat jalannya dan siapa yang bertanggung jawab di sisi outlet — dirinci saat fase 3 |
| 2 | **Penjualan & omzet CK per channel** (permintaan owner 14 Nov 2026) | Masuk fase 3, tab `Penjualan_CK`. Yang belum dirinci: dari mana angka tiap channel diambil (kiriman outlet dari `Log_Kirim`; marketplace dari ekspor Shopee/TikTok; Horeka dan Retail Offline kemungkinan manual) |
| 3 | **Proyeksi Kebutuhan dari penjualan per menu** (permintaan owner 14 Nov 2026) | Masuk fase 3, memakai data `Penjualan_CK`. Detail rumus dan panjang periode **sengaja ditunda** atas permintaan owner |
| 4 | **14 baris resep turunan**: daftar sudah dikonfirmasi benar (keputusan 47), tetapi **tiap baris masih dicocokkan satu per satu** ke produk induknya saat impor, terutama "CK-Dimsum Goreng Keju ← Adonan Wonton (tanpa daun Pre)" yang resepnya berbeda | Daftarnya di `DATA-belum-lengkap.md` bagian D. Dikerjakan tepat sebelum impor |
| 5 | **Dashboard produktivitas** (fase 3) | `TBD`, belum pernah dibahas |
| 6 | **Isi tab `Majoo_Omzet`** belum saya periksa | Diperiksa saat fase 3, kalau ternyata berguna untuk `Penjualan_CK` channel Outlet |
| 7 | **R8** penghitung kode salah per modul, bukan per orang | Dibiarkan. Perbaikannya mengubah perilaku menu HO juga, jadi keputusan lintas modul di luar PRD ini |
| 8 | **Simpan sementara di HP** saat sinyal hilang (R9) | Diukur dulu di DEV. Tidak dibangun sebelum terbukti perlu |
| 9 | **Hasil sampingan (by-product)**: "Kulit sisa produksi Minyak Bawang" dipakai sebagai bahan CK-Kulit Ayam Krispi, dan catatan Chili Oil Dimsum menyebut "Sisa Minyak Prod: 1000 g" | Fase 2: hasil sampingan dicatat sebagai **keluaran batch** sehingga masuk stok, lalu dipakai produk lain. Sekarang bahan itu satu-satunya yang dilaporkan tak cocok saat impor |
| 10 | **Disposisi produk QC Tidak Lolos** (rework, buang, tahan). Praktik industri; belum ada di fase 1 | Fase 2: "buang" otomatis menjadi `Stok_Terbuang`. Fase 1 cukup mencatat QC Tidak Lolos dan catatan |
| 11 | **Lot bahan masuk ↔ lot produksi** (genealogi, FEFO) untuk telusur tarik produk | Fase 2-3. `LP-YYYYMMDD-nnn` sudah bisa dipakai sebagai nomor lot di kemasan; lot bahan masuk belum direncanakan |
| 12 | **19 produk perlu klasifikasi `Jenis_Produk`**: 16 ber-M = 1 (kemungkinan barang dagang) + Minyak Goreng, Bubuk Chocholate, Bubuk Strawberry | Tugas owner (`DATA-belum-lengkap.md` bagian J). Selama kosong, produk tidak muncul di pilihan Rencana dan Log |
| 13 | **Produk kemasan ulang (10)** tidak punya hasil sendiri; bagaimana tepatnya mereka mengambil stok induk saat dikemas | Fase 3 (form Packing). Fase 1 hanya menyimpan penunjuk `ID_Produk_Induk` |
| 14 | **Pengaturan harga channel** yang menggantikan salinan Retail Offline | Menyusul; belum dirinci. Sampai itu jalan, margin Retail Online dan Marketplace memakai harga sementara |
| 15 | **Daftar bahan yang ditimbang proses** dan angka timbangan sebelum/sesudah | Tugas owner (`DATA-belum-lengkap.md` bagian K). Fitur siap walau daftarnya baru terisi sebagian |
| 16 | **Label skenario `[Skrip lokal]`** (uji fungsi murni dan `grep`) | Label baru yang diusulkan karena `ALUR-KERJA` 8e hanya punya `[QA Codex]` dan `[Owner]`. **Disetujui owner 16 Nov 2026** (keputusan 63). `ALUR-KERJA.md` 8e belum memuat label ini; menambahkannya adalah pekerjaan terpisah milik owner |
| 17 | **Struktur `SSN.pen` belum diketahui** (R17) | Design-Codex memeriksa dulu dan melapor di `UI.md`; tidak ditebak |
| 18 | **Ekspor PNG dari pen.dev ke `screenshot/`** belum terbukti bisa menulis ke folder itu dari sesi Codex | Bila tidak bisa, Design-Codex menulis daftar frame yang harus diekspor owner, lengkap dengan nama berkas yang diharapkan |
| 19 | **Pen.dev adalah layanan online**: desain bisa tersimpan di luar komputer owner | `AGENTS.md` melarang mengunggah desain ke layanan luar; pengecualian untuk pen.dev ditambahkan dengan **syarat data fiktif** (HPP, margin, biaya Marketplace, harga bahan, nama karyawan, dan kode akses tidak boleh masuk desain) |
| 20 | **Penghapusan mode gelap dari seluruh aplikasi** | Di luar PRD ini, belum dijadwalkan. Sampai itu dikerjakan, `css.html` masih memuat varian gelap dan dokumen modul lain (mis. `attendance/UI.md`) masih menyebutnya. Desain dan uji modul ini hanya tema terang |
| 21 | **Redesign tampilan seluruh SSN** (kerangka navbar sidebar **dan isi semua halaman**), cakupan ditetapkan owner 16 Nov 2026; Produksi CK memakainya (frame laptop 1364 px = sidebar 264 + konten 1100) | **Dipindah ke PRD tersendiri: `docs/modul/redesign-ui/PRD.md`** (draf). Layar Produksi CK dibangun di DEV di atas kerangka baru; **kapan CK dirilis ke PROD terhadap redesign** adalah butir terbuka di PRD itu (keputusan 9 PRD itu: **satu deployment** bersama redesign, owner 16 Nov 2026; syarat pengaman di R10). Sampai diputuskan, agent `dev` tidak mengubah kerangka navigasi dari PRD ini |
| 22 | **[Selesai 24 Nov 2026, disusun PM]** Skema bagian 4.3 disusun ulang per rilis (18 + 10 tab: Purchase Order, Faktur, Opname, Stok Terbuang, Penjualan berpola kepala + baris; `Kartu_Stok` bahan dan produk dengan `Kolom_Daftar`; `Stok_Saldo` dengan harga modal; `Riwayat_Status`); kriteria bagian 7 dan skenario bagian 8 mengikuti urutan fase keputusan 79 (skenario baru 61 sampai 78). Kolom bertanda `[usulan]` boleh disesuaikan Dev | Owner meninjau skema sebelum Dev mulai |
| 23 | **[Selesai 24 Nov 2026]** Komponen tabel A-24 (`gq6UC`) di `SSN.pen` kini memuat bagian **Kolom Kiri Beku** (posisi awal, setelah digeser, checkbox + Nama ikut beku) | - |

---

## Lampiran A — Majoo vs SSN

Dari 8 panduan pengguna Majoo yang dibaca 13 Nov 2026. **Ini acuan alur dan pola layar, bukan
spesifikasi** — panduannya berupa teks dan tangkapan layar, jadi tidak semua kolom tabelnya terbaca.

| Fungsi | Majoo | SSN menggantikan? |
|--------|-------|-------------------|
| Daftar Stok (produk + bahan baku, kolom Terbuang, Terproduksi, Transit, Keluar) | Ada | **Ya**, fase 2: `Stok_Bahan` + `Kartu_Stok` |
| Stok Opname (Atur Barang, Stok Aktual, Simpan Draf, impor template Excel) | Ada | **Ya**, fase 2: `Stok_Opname` |
| Stok Terbuang (nomor otomatis, Void) | Ada | **Ya**, fase 2: `Stok_Terbuang` |
| Faktur Pembelian (jumlah diterima, satuan, harga beli, toggle Terima Stock) | Ada | **Ya**, fase 2: `Terima_Barang` (tanpa faktur, pajak, termin) |
| Daftar Pemasok (kode, nama, kontak, rekening) | Ada | **Ya**, fase 2: `Master_Pemasok` |
| Pemesanan Stok / PO (diskon, pajak, uang muka, Draft/Menunggu) | Ada | **Tidak.** Pakai modul Inventory yang sudah ada |
| Acuan Produksi Stok (template sumber → hasil) | Ada, **belum dipakai** `[owner]` | **Ya**, fase 1: **menu Acuan Produksi** (US-1.8) di atas tab `Resep_Versi` dan `BOM`. Lebih kaya dari Majoo: sub-resep, add cost, faktor susut, **versi resep**, HPP standar, dan pembatasan peran. Pola "Atur Barang" dan "Simpan Draf" ditiru dari Majoo. Daftar, Cari, **+ Acuan Baru**, dan **pensil edit** ditiru (keputusan 54). **Sengaja berbeda**: satu hasil per acuan (Majoo boleh banyak), tanpa pilihan "Izinkan perubahan", tanpa kolom Outlet, edit lewat Draf berversi, harga hanya `owner` / `mgr` |
| Daftar Produksi Stok (sumber dipakai, hasil dihasilkan) | Ada | **Ya**, fase 1: `Log_Produksi` + **Daftar Log** (US-1.9: filter tanggal, Cari, ikon mata) + **Simpan Draf** (keputusan 55). **Sengaja berbeda**: satu produk per Log (bahan dari resep), bukan banyak sumber dan hasil dalam satu dokumen |
| **Rencana produksi** (besok, PIC, prioritas) | **Tidak ada** | Ya, fase 1 — ini salah satu alasan utama modul ini dibuat |
| **Waste per batch** (hasil diharapkan vs nyata) | **Tidak ada.** Stok Terbuang terpisah dan tidak terhubung ke batch | Ya, fase 1 |
| **HPP per batch dan Add Cost** | **Tidak ada** di panduan produksi | Ya, fase 1 |
| **Margin per channel** (5 channel) | **Tidak ada** | Ya, fase 1 |
| **Status 5 tingkat, QC, Sesuai resep** | **Tidak ada** | Ya, fase 1 |
| **Produk lintas hari** (olah hari ini, packing besok) | **Tidak ada** | Ya, fase 1 |
| **Ketahanan pangan** | **Tidak ada** | Ya, fase 3 |
| Kasir dan penjualan | Ada | **Tidak.** Outlet tetap memakai Majoo |
| Stok bahan di 5 outlet | Ada | **Tidak.** Hanya CK |

**Pola layar Majoo yang ditiru** (tim sudah terbiasa, jadi tidak perlu belajar hal baru):

| Pola | Dipakai untuk |
|------|---------------|
| **Atur Barang**: satu jendela untuk mencentang banyak item, lalu jumlah diisi di daftar | Pilih produk di Rencana; pilih bahan di Terima Barang dan Opname |
| **Simpan Draf** lalu Simpan | `Status_Rencana` = Draft; Stok Opname yang belum selesai |
| **Void**, bukan hapus | Semua baris yang sudah tersimpan |
| **Nomor otomatis bila dikosongkan**, urut direset harian, nomor terpakai tidak dipakai ulang | `RP-`, `LP-`, dan ID fase 2 |
| **Impor Data lewat template Excel** | Stok awal, daftar pemasok, opname massal |
| **Ya, Lanjutkan** sebagai konfirmasi aksi | Void dan Simpan Opname |

---

## Lampiran B — `CK Stock (4).xlsx` ke tab baru

Berkas asli punya **31 tab** (dicek 13 Nov 2026). Dokumen lama hanya menyebut 9.

| Tab Excel | Terlihat? | Isi | Jadi apa |
|-----------|-----------|-----|----------|
| `Stock Master-CK` | ya | 163 baris bernama, 110 ber-SKU, **53 tanpa SKU**, judul baris 2 | `Master_Bahan` (fase 1). **122 baris diimpor** (24 baris Item Lama dan 17 baris produk CK dilewati, keputusan 142 dan 143); `ID_Bahan` dibuat sistem |
| `HPP Database` | ya | 292 baris bahan, 61 produk `CK-` (52 diimpor), judul baris 2, selebar 32 kolom. Kolom **M** = hasil produksi standar (dibulatkan ke bawah); catatan **AB sampai AD** = hasil real | Dipecah: `Master_Produk` + `Resep_Versi` (M) + `BOM` + `Harga_Jual`; hasil real masuk `Hasil_Real_Awal` |
| `Produksi Harian` | ya | 114 baris, 69 ada Hasil Aktual, judul baris 3 | `Log_Produksi` bertipe `Riwayat_Impor` |
| `Harga Outlet` | ya | Takaran, Konversi, Kemasan, Harga Beli/Pack | `Harga_Jual`, channel Outlet |
| `Harga Retail Offline` | ya | Beli Putus, Titip Jual, Harga ke Customer | `Harga_Jual`, channel Retail Offline |
| `Harga Retail Online` | ya | Grosir, Eceran (di Excel salinan Retail Offline) | `Harga_Jual`, channel Retail Online, bertanda `Sumber = Salinan Retail Offline, belum diperbarui` |
| `Harga FnB` | ya | Grosir, Eceran | `Harga_Jual`, channel Horeka |
| `Harga Marketplace (NeedUpdate)` | ya | Salinan Retail Offline | **Diimpor apa adanya** bertanda `Sumber = Salinan Retail Offline, belum diperbarui` `[owner, 15 Nov 2026]`. Harga per varian yang sebenarnya ada di `Marketplace Stock.xlsx` (fase 4) |
| `Price List` | tidak | Harga Beli Satuan, **Isi per Pack**, Berat/Pcs, Berat/Pack | Kolom konversi dan berat masuk `Master_Bahan` dan `Master_Produk` |
| `Helper-Update Price` | tidak | Nominal Pembelian ÷ Quantity = Harga Satuan HPP | Jadi **rumus** form Terima Barang (fase 2) |
| `History-Stock Price` | tidak | 1.009 baris riwayat harga | `Riwayat_Harga_Bahan` (fase 2) |
| `History-HPP Price` | tidak | Harga lama, baru, selisih, %naik | `Riwayat_Harga_Bahan` (fase 2) |
| `Plastik Packing` | ya | 17 baris: jenis, ukuran, peruntukan | `Master_Packing` (fase 3) |
| `Katahan Pangan` | ya | 1.007 baris, **produk jadi kolom** | `Ketahanan_Pangan` (fase 3), dibalik saat impor |
| `Cek Katahan Pangan` | tidak | Versi kerja | **Tidak diimpor** |
| `Proyeksi Kebutuhan` | ya | 25 baris, matriks hari × outlet | `Proyeksi_Kebutuhan` (fase 3) |
| `Offline Comp` | ya | Harga pesaing | `Harga_Pesaing` (fase 4) |
| `Copy of Reseller` | tidak | Harga pesaing versi lama | **Tidak diimpor** |
| `HPP Database-Old`, `RIRIM HPP` | tidak | Salinan lama | **Tidak diimpor** |
| `Air Teh`, `Air Gula`, `Seblak`, `Kuah Basic`, `Kuah Kaldu`, `Kuah Dasar Seblak`, `Prepare Mie Jebew`, `DIMSUM MBG`, `HPP CK`, `R&R`, `Copy of Resep` | sebagian | 11 tab resep bentuk bebas, tiap tab beda bentuk | **Tidak diimpor**, tetap di Excel `[owner, 13 Nov 2026]` |

**Masalah bentuk yang sengaja tidak ditiru** (dan kenapa):

1. **Judul kolom tidak di baris 1** (baris 2 di `Stock Master-CK` dan `HPP Database`, baris 3 di
   `Produksi Harian`). Di Sheet baru semuanya baris 1, karena kode mencari kolom lewat judul.
2. **Satu tabel mencampur 4 urusan.** `HPP Database` memuat resep + HPP + harga Outlet + harga
   Reseller sampai kolom ke-32. Dipecah supaya menambah channel tidak berarti menambah kolom.
3. **Angka penting disimpan sebagai teks di kolom "Note"**: "Total Produksi: 25875 g",
   "Berat Adonan/pcs: 30 g", "Hasil Total: 862,5 pcs". Di Sheet baru jadi kolom sendiri, karena
   sistem tidak bisa membaca angka dari kalimat.
4. **Lima tab harga dengan kolom berbeda-beda.** Jadi satu tab panjang.
5. **Nama dipakai sebagai kunci**, sehingga `#N/A` berserakan di `Price List` dan `Stock Master-CK`.
   Di Sheet baru kuncinya ID dan SKU.





---

## Tambahan terbuka 23 Nov 2026 (dari crosscheck screenshot Majoo)

| # | Hal | Rencana |
|---|-----|---------|
| 22 | **[Diputuskan, keputusan 72]** **`Kartu_Stok` hanya berkunci `ID_Bahan`**, padahal keputusan 34 dan Penjualan CK (keputusan 67) membutuhkan **stok produk** (sub-resep dan produk jadi). `Stok_Produk` sebelumnya baru fase 3 | `Kartu_Stok` dan saldo diperluas ke bahan **dan** produk (`Jenis_Item` + `ID_Item`) |
| 23 | [Diputuskan, keputusan 79] **Urutan rilis** v48/v49/seterusnya (bahan dan pemasok lebih dulu sebagai fondasi?) | Ditetapkan setelah review UI/UX (keputusan 70) |
| 24 | [Diputuskan, keputusan 80] **Siapa boleh melihat harga beli dan nilai PO/Faktur** | Usul: Owner, Manager, dan Inventory; pencatat produksi biasa tidak |
| 25 | [Diputuskan, keputusan 85] **Cara menyampaikan PO ke pemasok**: Majoo mengirim email; SSN tidak menambah titik email baru | Usul: **Cetak** dan **Salin teks** (untuk dikirim lewat WhatsApp) |
| 26 | [Diputuskan, keputusan 83: tanpa impor bahan; satuan diisi lewat web] **Impor Satuan #2 dan #3**: dari 126 sel Excel, hanya 85 yang memuat angka konversi (mis. "Kg(1000gr)"); sisanya ("Pcs", "1000 gr", "0.5Kg") dan **Kategori** (hanya diisi di 5 baris blok) perlu aturan atau isian owner | Daftar baris tak terbaca dilaporkan saat impor |
| 27 | [Diputuskan, keputusan 82] **Nomor dokumen Majoo kembar antar-outlet** (mis. PO/261122/0001 muncul tiga kali) | SSN: nomor unik, tidak dipakai ulang |
| 28 | **[Harga: keputusan 73; nota: keputusan 74]** **Asal harga Penjualan CK ke Outlet**, dan apakah stok outlet tetap diketik ulang di Majoo (R7) | Dibahas saat review UI/UX |
| 29 | **[Diubah keputusan 138, 24 Nov 2026: QC Tidak Lolos bisa sebagian; dicatat pada tanggal keputusan QC]** **[Diputuskan 23 Nov 2026: usul disetujui owner]** **QC Tidak Lolos setelah stok produk masuk di tahap Packing** (keputusan 81): stok yang sudah terhitung dan mungkin sudah terjual | Disetujui: QC Tidak Lolos membuat entri Stok Terbuang otomatis **dengan keterangan khusus** (alasan "Gagal QC", terhubung ke ID Log, catatan QC terbawa; catatan wajib sudah berlaku saat QC Tidak Lolos) `[owner, 23 Nov 2026]` untuk jumlah itu; stok minus tetap diizinkan dengan peringatan |

---

## Lampiran C — Peta menu Majoo ke SSN (23 Nov 2026)

Screenshot ada di `referensi-majoo/` (34 berkas, nama berawalan nomor menu). Ini acuan alur dan pola layar `[majoo]`, bukan spesifikasi. Detail kolom dan aturan dirumuskan Codex desain di `UI.md` lalu dikoreksi owner saat review.

| # | Menu Majoo | Menu SSN | Dasar di PRD | Catatan |
|---|-----------|----------|--------------|---------|
| 1 | Daftar Bahan Baku (+ detail) | **Bahan Baku** | `Master_Bahan` + **`Satuan_Bahan`** (baru) | Keputusan 65, 66. Monitor persediaan = Min/Max. Kategori diisi turun saat impor |
| 2 | Pemesanan Stok (+ buat, atur barang) | **Purchase Order** (keputusan 116) | Baru (`Pesanan_Stok`) | Status Menunggu, Diproses, Diterima (dari Faktur final, keputusan 120), Draf, Void; diskon, pajak, biaya lain, uang muka **ditunda** |
| 3 | Faktur Pembelian (+ detail) | **Faktur Pembelian** | Menggantikan `Terima_Barang` (US-2.1) | Diterima vs Sisa; tanpa pembayaran |
| 4 | Daftar Stok | **Daftar Stok** | `Stok_Bahan`, `Kartu_Stok` | Awal, Masuk, Keluar, Akhir per periode; tanpa halaman detail |
| 5 | Stok Opname | **Stok Opname** | US-2.3 | Nomor dokumen per opname; Simpan Draf |
| 6 | Stok Terbuang | **Stok Terbuang** | US-2.4 | "Stok tersedia" hanya petunjuk, tidak memblokir |
| 7 | Template Produksi Stok | **Acuan Produksi** | US-1.8 | Sudah didesain; harga modal tetap tersembunyi dari pencatat biasa |
| 8 | Daftar Produksi Stok | **Log Produksi + Daftar Log** | US-1.2, US-1.9 | Rencana tetap (keputusan 68); penyusutan proses (keputusan 69) |
| 9 | Kirim Stok | **Penjualan CK ke Outlet** | Baru; menggantikan "Kirim" fase 3 | Keputusan 67 |
| 10 | Daftar Pemasok | **Supplier** (keputusan 91) | `Master_Supplier` | Tanpa rekening dan provinsi/negara |


---

## Lampiran D — Ide nanti (dibatalkan dari cakupan 23 Nov 2026, keputusan 78)

Disimpan apa adanya sebagai bahan bila nanti dihidupkan lagi. **Bukan bagian rilis, tidak ada jadwal.**

### 2.4 FASE 3 — Packing, kirim & mutu (garis besar)

| Yang dibangun | Kenapa | Catatan |
|---------------|--------|---------|
| Form **Packing** terpisah | Memisahkan orang yang mengolah dan yang packing | Menggantikan "Lanjutan packing" di fase 1 yang hanya tempelan. **Lebih dibutuhkan daripada perkiraan awal**: riwayat menunjukkan packing dicatat sebagai pekerjaan tersendiri dan lebih sering daripada produksinya `[berkas]` |
| Form **Kirim** ke outlet | CK mengirim barang ke 5 outlet | Lihat **R7**: stok outlet masih di Majoo, jadi ada yang mengetik dua kali |
| `Stok_Produk` | Saldo produk jadi di CK | Melengkapi `Stok_Bahan` dari fase 2 |
| **Ketahanan pangan** | Uji masa simpan per produk: kemasan, tanggal produksi, tanggal uji, packaging, variabel, durasi pengecekan | Sudah ada di Excel, tab `Katahan Pangan`, 1.007 baris, tidak disembunyikan `[berkas]` `[owner, 13 Nov 2026]`. **Catatan bentuk**: di Excel produk jadi **kolom**, bukan baris — jadi perlu dibalik saat impor |
| **Master plastik packing** | Jenis, ukuran, peruntukan, biaya | Dari tab `Plastik Packing`, 17 baris `[berkas]` `[owner, 13 Nov 2026]`. Juga dipakai fase 4 untuk biaya ops Marketplace |
| **Penjualan & omzet CK** | Mencatat barang CK yang **keluar dan terjual** per channel, lalu menjumlahkan omzetnya. Dipasangkan dengan `HPP_Aktual` supaya laba nyata per channel ketahuan, bukan hanya margin per batch | **Baru, permintaan owner 14 Nov 2026.** Tab `Penjualan_CK` (Tanggal, ID_Produk, Channel, Qty, Satuan, Harga_Satuan, Omzet, Sumber). Mencakup **semua channel**: Outlet, Retail Online, Retail Offline, Horeka, Marketplace. Sumber angkanya berbeda per channel (kiriman ke outlet dari `Log_Kirim`; marketplace dari ekspor Shopee/TikTok; sisanya manual) — dirinci saat fase 3 |
| **Proyeksi Kebutuhan** | Usulan jumlah batch di Rencana, dihitung dari **penjualan nyata per menu** selama periode yang dipilih owner | `[owner, 14 Nov 2026]`: lebih spesifik daripada proyeksi omzet per outlet seperti di Excel sekarang (matriks hari × outlet, 25 baris `[berkas]`). **Detailnya sengaja ditunda ke fase 3.** Sumber datanya sama dengan `Penjualan_CK` di atas, jadi satu data melayani dua kebutuhan |
| Dashboard produktivitas | Hasil per orang per hari | `TBD` |

### 2.5 FASE 4 — Harga Marketplace (garis besar)

Dari `Marketplace Stock.xlsx`, tab `List Item`: **53 SKU** dari 25 produk, tiap produk punya beberapa
varian (1kg, 500g, 250g, sachet 15g, 25pcs) `[berkas, dicek 12 Nov 2026]`.

| Yang dibangun | Isi |
|---------------|-----|
| `Master_Marketplace` | SKU, produk, varian, faktor porsi, min pembelian, jenis packing, harga after diskon, link Shopee, tanggal sumber harga |
| Perhitungan **Dana Cair** | `Harga After Diskon − Admin 6,75% − GO Xtra 6% − Promo Xtra 4,5% − Biaya Pemrosesan`. Biaya Pemrosesan = Rp1.250 per pesanan ÷ Min Pembelian. Terbukti dengan angka contoh: Bumbu Kencur 1kg, harga Rp60.762 → Dana Cair Rp49.030,56 |
| Laba dan margin | `Laba Kotor = Dana Cair − HPP varian`, target margin kotor **35%**. `Laba Bersih = Laba Kotor − Biaya Ops+Packing`, target **27%**. Pembaginya Harga After Diskon |
| Perencanaan harga dengan iklan | ROAS BEP dan target, PPN iklan 11%, ACOS, harga coret (+33,3%), diskon final 10%, berat kurir (volumetrik = P×L×T ÷ 6000) |
| `Harga_Pesaing` | Harga kompetitor dari tab `Offline Comp` dan `Copy of Reseller` `[owner, 13 Nov 2026]` |

Catatan yang sudah diputuskan: HPP varian di Log Produksi memakai **HPP batch aktual**, sedangkan HPP
acuan yang stabil dipakai di fase ini untuk menetapkan harga `[owner, 12 Nov 2026]`. Faktor porsi
varian non-gram (25pcs, 1Sachet) disimpan eksplisit per SKU. Tiga SKU tanpa data (SN-0029, SN-0047,
SN-0048) dilewati saat impor dan dilaporkan.

Keanehan yang sengaja tidak diperbaiki: di Excel, Biaya Pemrosesan memakai `MIN(harga × sel T2, 1.250)`
sedangkan sel T2 berisi 1.250 (bukan persen), sehingga hasilnya selalu Rp1.250 `[berkas]`. Sistem
meniru hasilnya, bukan memperbaiki rumusnya, supaya angkanya tetap cocok dengan perhitungan owner.
