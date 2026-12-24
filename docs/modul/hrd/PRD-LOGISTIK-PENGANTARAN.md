# PRD — Logistik: Checkpoint dan Pengantaran barang

- **Status**: **Revisi 2, di-ACC Owner 24 Des 2026**, termasuk butir `[usulan]`. Berubah dari revisi 1: Owner, Manager, dan Purchasing juga bisa mencatat (2.1, 2.2, US-7). Mockup boleh dibuat. Development tetap butuh mockup disetujui dan Lock.
- **Koreksi Owner setelah melihat mockup (24 Des)**: kartu "Perlu diambil hari ini" hanya ringkasan, kolom Barang dihapus dari tabel, dan daftar dokumen di popup Catat tiba dirapikan untuk isi yang banyak. Sudah ditulis di US-2 dan bagian 7.
- **Dasar**: permintaan Owner 24 Des (147 B) dan grill nomor 153–160.
- **Mengganti**: bagian "Ambil barang" di `PRD-M3.md` (letak menu dan titik selesai). Aturan rute, jadwal ulang, dan konfirmasi Tidak bisa diambil tetap memakai P91 dan P98.
- **Tanda sumber**: `[Owner]` keputusan · `[kode]` sudah berjalan di aplikasi · `[usulan]` ikut disetujui bila PRD ini di-ACC.
- Semua contoh di dokumen ini buatan.

## 1. Executive Summary

**Masalah.** Halaman Checkpoint berisi formulir, kartu rute, dan tabel ambil barang sekaligus, jadi padat di HP. Tugas ambil barang juga dianggap selesai begitu barang diambil `[kode]`, sehingga tidak ada bukti barang itu benar-benar sampai. Mutasi antar outlet belum punya tempat di pekerjaan Logistik.

**Solusi.** Checkpoint cukup berisi kartu rute. Ambil barang pindah ke submenu baru **Pengantaran barang**, dengan **dua kali bukti**: saat diambil dan saat diserahkan. Mutasi Outlet masuk ke daftar yang sama.

**Ukuran berhasil** `[usulan]`:

| # | Ukuran | Target |
|---|---|---|
| L1 | Tugas selesai yang punya bukti ambil dan bukti serah (di luar "Tanpa Logistik") | 100% |
| L2 | Foto tambahan yang diminta saat menyerahkan beberapa dokumen di satu outlet | 0, cukup foto tiba |
| L3 | Mutasi Final yang tidak muncul di Pengantaran barang | 0 |

## 2. User Experience & Functionality

### 2.1 Menu Logistik

| Submenu | Isi | Siapa |
|---|---|---|
| **Checkpoint Logistik** | Kartu Rute hari ini. Klik outlet membuka popup Catat tiba `[Owner]` | Owner, Manager, Logistik |
| **Pengantaran barang** (baru) | Kartu yang perlu diambil hari ini, tabel tugas, dan riwayat `[Owner]` | Owner, Manager, Purchasing, Logistik |
| Laporan CheckPoint, Atur rute | Tidak berubah | Owner, Manager |

- Logistik **tidak** melihat stok, harga, atau menu Outlet. Dari mutasi hanya terlihat nomor, outlet asal dan tujuan, tanggal, serta nama dan jumlah barang `[usulan]`.
- **Siapa boleh apa:**

| Aksi | Logistik | Purchasing | Manager | Owner |
|---|---|---|---|---|
| Mencatat Sudah diambil dan Tidak bisa diambil | ✓ | ✓ `[Owner]` | ✓ `[Owner]` | ✓ `[Owner]` |
| Mencatat Sudah diserahkan | ✓ | ✓ `[Owner]` | ✓ `[Owner]` | ✓ `[Owner]` |
| Mengonfirmasi Tidak bisa diambil | – | ✓, kecuali laporannya sendiri `[Owner]` | ✓, kecuali laporannya sendiri `[Owner]` | ✓, kecuali laporannya sendiri `[Owner]` |
| Koreksi status | – | – | ✓ `[kode]` | ✓ `[kode]` |

- Nama dan peran yang tercatat selalu **orang yang benar-benar mencatat**, tidak ditulis sebagai Logistik `[Owner]`.
- Purchasing hanya mendapat submenu Pengantaran barang, bukan Checkpoint, Laporan CheckPoint, atau Atur rute `[usulan]`. Di Pengantaran barang semua akun Purchasing boleh melihat daftar dan foto bukti serta mencatat tugas lintas pembuat; rincian PO/Faktur dan jadwal ulang tetap terbatas pada `dibuat_oleh` sendiri `[Owner]`.
- Hak mencatat **Catat tiba** di Checkpoint tidak berubah. Owner, Manager, dan Purchasing yang menyerahkan barang mencatatnya di Pengantaran barang dengan foto `[usulan]`.
- Status pengantaran juga tampil di Purchase Order dan Kirim Mutasi `[usulan]`.
- Tautan lama ke daftar ambil barang di Checkpoint diarahkan ke Pengantaran barang `[usulan]`.

### 2.2 Status tugas

| Status | Arti |
|---|---|
| Menunggu, Tertunda, Terlewat, Perlu atur ulang | Belum diambil, sama seperti sekarang `[kode]` |
| Menunggu konfirmasi | Logistik melapor Tidak bisa diambil `[kode]` |
| **Dalam perjalanan** (baru) | Bukti pertama sudah ada, barang belum diserahkan |
| **Diserahkan** (baru) | Bukti kedua sudah ada. Tugas selesai |
| **Diterima, tanpa Logistik** (baru) | Penerima sudah menyimpan Terima Mutasi, tetapi Logistik tidak mencatat pengambilan |
| Tidak terambil, Dikecualikan, Dibatalkan | Sama seperti sekarang `[kode]` |

- Tugas lama yang sudah **Terambil** tetap dianggap selesai dan tidak diminta bukti kedua `[usulan]`.

### 2.3 User stories dan kriteria selesai

**US-1 Checkpoint ringkas.** Sebagai Logistik, saya ingin langsung melihat rute hari ini.
- Halaman awal hanya berisi kartu **Rute hari ini**, tanpa formulir dan tanpa tabel ambil barang `[Owner]`.
- Klik outlet yang belum dicatat membuka popup **Catat tiba**. Outlet yang sudah dicatat membuka rinciannya `[usulan]`.
- Isi popup sama dengan formulir sekarang: batas tiba, foto, penyebab telat, keterangan, dan lokasi `[kode]`.
- **Catat di luar jadwal** tetap ada dan memakai popup yang sama. Hari tanpa rute tetap menampilkan jadwal berikutnya `[usulan]`.
- Pencatatan saat offline tetap berjalan. Isian yang belum dikirim tidak hilang diam-diam saat popup ditutup `[usulan]`.
- Tab Pantau tetap ada untuk Owner dan Manager, tanpa riwayat ambil barang `[usulan]`.

**US-2 Daftar Pengantaran barang.** Sebagai Logistik, saya ingin tahu apa saja yang harus diambil dan ke mana.
- **Kartu "Perlu diambil hari ini"** hanya ringkasan: jumlah tugas, bilah, Belum diambil, dan Dalam perjalanan. Tanpa daftar tugas, karena daftarnya sudah ada di tabel `[Owner]`.
- Mencatat dilakukan dari tabel (Aksi atau rincian). Tugas tertunda dan hari ini tampil paling atas `[usulan]`.
- Kolom tabel: Dokumen, Status, Jenis (Supplier atau Mutasi), Ambil di, Ambil kapan, Antar ke. Tanpa kolom Barang supaya tinggi baris seragam; barang dilihat di rincian dan popup catat `[Owner]`.
- Tab **Catat** untuk tugas yang masih terbuka dan **Pantau** untuk riwayat, seperti sekarang `[kode]`.
- Tab Pantau punya kartu ringkasan sendiri, hanya rangkuman tanpa daftar `[Owner 24 Des]`. Isinya jumlah tugas menurut status, mengikuti saringan Periode dan Tujuan `[usulan]`.

**US-3 Bukti pertama: Sudah diambil.** Sebagai Logistik, saya ingin mencatat barang yang saya bawa.
- Foto wajib. Lokasi dicatat otomatis; bila tidak terbaca, alasan wajib dan tugas ditandai Perlu dicek `[kode]`.
- Berlaku untuk barang Supplier dan Mutasi `[Owner]`. Setelah disimpan, statusnya **Dalam perjalanan**.
- **Tidak bisa diambil** tetap ada dan dikonfirmasi Purchasing `[kode]`. Untuk mutasi, alasannya "Outlet tutup", "Barang belum siap", dan "Lainnya" `[usulan]`.

**US-4 Bukti kedua: Sudah diserahkan.** Sebagai Logistik, saya ingin membuktikan barang sudah sampai tanpa memotret berkali-kali.
- Yang mencatat adalah **orang yang menyerahkan**: biasanya Logistik, bisa juga Owner, Manager, atau Purchasing `[Owner]`.
- Bila tujuannya **outlet**: popup Catat tiba menampilkan semua dokumen Dalam perjalanan untuk outlet itu. Logistik mencentang yang diserahkan, dan **satu foto tiba berlaku untuk semuanya** `[Owner]`.
- Dokumen yang tidak dicentang tetap Dalam perjalanan. Logistik memilih alasannya, dan dokumen itu bisa diserahkan nanti dari Pengantaran barang dengan foto `[usulan]`.
- Bila tujuannya **Central Kitchen atau alamat lain**: bukti kedua dicatat di Pengantaran barang dengan foto dan lokasi `[Owner]`.
- Centang ikut tersimpan bersama Catat tiba saat offline, lalu terkirim bersama `[usulan]`.

**US-5 Mutasi masuk otomatis.** Sebagai Purchasing, saya ingin mutasi langsung diketahui Logistik.
- **Semua** mutasi yang sudah Final otomatis masuk, tanpa pilihan mematikan `[Owner]`. Draf tidak masuk.
- Tanggal ambil mengikuti **rute terdekat ke outlet tujuan** dan bisa diganti manual oleh Purchasing `[Owner]`. Bila outlet asal tidak ada di rute hari itu, tugasnya ditandai "Asal di luar rute" `[usulan]`.
- **Dibawa sendiri oleh Crew**: tugas tertutup otomatis saat Terima Mutasi disimpan, dengan catatan "Tanpa Logistik" `[Owner]`.
- Bila barang sudah diambil Logistik lalu Terima Mutasi disimpan sebelum bukti kedua, tugas tertutup dengan tanda "Tanpa bukti serah" supaya Owner dan Manager bisa memeriksa `[usulan]`.
- Mutasi yang di-Void atau sisanya ditutup sebelum diambil: tugasnya **Dibatalkan** `[usulan]`.

**US-6 Penerima tetap menghitung.** Sebagai Owner, saya ingin jumlah barang dihitung oleh orang yang berbeda.
- Bukti dari Logistik **tidak mengubah stok**. Stok tujuan bertambah saat penerima menyimpan Faktur Pembelian atau Terima Mutasi `[Owner]`.
- Penerima tidak diminta foto tambahan.

**US-7 Memeriksa dan mengoreksi.** Sebagai Owner atau Manager, saya ingin melihat kedua bukti di satu tempat.
- Rincian tugas menampilkan foto, waktu, lokasi, dan pencatat untuk bukti pertama dan kedua.
- Koreksi status wajib beralasan dan masuk riwayat `[kode]`.
- Rincian menyebut nama dan peran pencatat tiap bukti, karena Owner, Manager, dan Purchasing juga bisa mencatat `[Owner]`.

### 2.4 Non-Goals

- Pelacakan posisi kendaraan langsung.
- Menghitung selisih jumlah di sisi Logistik.
- Nilai KPI Logistik. Mutasi dan tugas yang dicatat selain Logistik ditandai supaya bisa dihitung atau dikecualikan nanti; ditanyakan ke Owner saat modul KPI dibuat.
- Pengiriman penjualan CK ke outlet yang tidak berasal dari PO Supplier atau Mutasi.

## 3. AI System Requirements

Tidak berlaku.

## 4. Technical Specifications

- Titik selesai bergeser dari Terambil ke Diserahkan. Semua pemakai status lama ikut diperiksa: Pengantaran barang, kartu pengambilan di Purchase Order dan Faktur Pembelian, jadwal ulang, aturan 72 jam, koreksi, dan tes P91 serta P98.
- Data lama tidak diubah. Penanda versi alur membedakan tugas lama dari tugas dua bukti.
- Bukti kedua dari Checkpoint menunjuk ke catatan tiba yang sama, jadi foto tidak disimpan dua kali.
- Penutupan otomatis oleh Terima Mutasi berjalan di server dalam satu transaksi dengan penerimaannya.
- Hak diperiksa di menu, tautan langsung, tombol, dan server.
- Foto tetap mengikuti masa simpan 60 hari. Tanpa layanan berbayar baru.

## 5. Risks & Roadmap

| Tahap | Isi | Syarat |
|---|---|---|
| 1 | Mockup Checkpoint dan Pengantaran barang, termasuk contoh mutasi | ACC PRD ini |
| 2 | Pisahkan halaman dan dua bukti untuk barang Supplier `[Owner]` | Mockup disetujui dan Lock |
| 3 | Mutasi Outlet masuk daftar | Kirim dan Terima Mutasi (O1) sudah jadi |

| Risiko | Penanganan |
|---|---|
| Logistik lupa mencatat penyerahan | Tugas Dalam perjalanan tetap dihitung di kartu, ada di tabel, dan tampil di popup Catat tiba |
| Semua mutasi masuk, padahal sering dibawa sendiri, sehingga daftar penuh | Tertutup otomatis saat Terima Mutasi disimpan |
| Centang offline terkirim setelah dokumennya dibatalkan | Server menolak dokumen itu saja; catatan tiba tetap tersimpan |
| Pelapor melaporkan gagal lalu menyetujui laporannya sendiri | Hanya akun pelapor sendiri yang dilarang mengonfirmasi; akun Purchasing lain, Manager, atau Owner boleh mengonfirmasi |
| Satu foto tidak memperlihatkan semua barang | Keterangan bisa ditambah; jumlah tetap dihitung penerima |

## 6. Layar untuk mockup

HP dan laptop, terang dan gelap, memakai komponen yang ada.

1. Checkpoint: kartu rute, popup Catat tiba dengan centang dokumen, di luar jadwal, tanpa jadwal, dan offline.
2. Pengantaran barang: kartu hari ini, tabel Catat dan Pantau, serta keadaan kosong.
3. Popup Sudah diambil, Sudah diserahkan, dan Tidak bisa diambil.
4. Rincian tugas dengan dua bukti, dan Koreksi.

## 7. Keputusan Owner yang dipakai (24 Des 2026)

| No | Keputusan |
|---|---|
| 147 B | Checkpoint hanya kartu dengan popup; submenu baru Pengantaran barang beserta kartunya; mutasi otomatis masuk |
| 153 B | Semua mutasi Final masuk tanpa kecuali |
| 154 A | Tanggal ambil ikut rute terdekat, bisa diganti |
| 155 B | Dua bukti, saat diambil dan saat sampai; berlaku juga untuk barang Supplier |
| 156 A | ~~Kartu berisi daftar yang perlu diambil hari ini, bisa diklik~~ (diganti koreksi mockup 24 Des) |
| 157 A | Halaman dipisah dulu, mutasi menyusul bersama modul Outlet |
| 158 A | Bukti kedua difoto Logistik saat menyerahkan |
| 159 A | Satu foto tiba untuk beberapa dokumen, dokumennya dicentang |
| 160 A | Mutasi yang dibawa sendiri tertutup otomatis saat Terima Mutasi disimpan |
| Tambahan 24 Des | Owner, Manager, dan Purchasing juga bisa mencatat pengambilan dan penyerahan, dengan nama sendiri |
| Koreksi mockup 24 Des | Mengganti 156 A: kartu Pengantaran barang cukup ringkasan, tanpa daftar. Kolom Barang dihapus dari tabel. Daftar dokumen dan barang di popup Catat tiba tetap terbaca saat isinya banyak. Kartu dokumennya tetap putih dengan garis tepi (latar abu dicoba lalu dibatalkan Owner) |
| Persetujuan 24 Des | Mockup Checkpoint Logistik dan Pengantaran barang (tab Catat dan Pantau, termasuk kartu ringkasan Pantau) disetujui Owner. Belum izin development |
| LOCK P139, 24 Des | Development tahap 2 (halaman dipisah, dua bukti barang Supplier) diizinkan sampai Staging, setelah P137. Mutasi tetap menunggu O1 |
| Jawaban 4 pertanyaan P139, 24 Des | (1) **Opsi A**: di Pengantaran barang semua akun Purchasing boleh melihat daftar dan foto bukti serta mencatat tugas lintas pembuat; rincian PO/Faktur dan jadwal ulang tetap terbatas pada `dibuat_oleh` sendiri. (2) **Opsi B**: hanya akun pelapor sendiri yang tidak boleh mengonfirmasi laporan "Tidak bisa diambil"; akun Purchasing lain, Manager, dan Owner boleh. (3) **Opsi A**: tampilkan tanda "Tanpa bukti serah" pada Koreksi ke Diserahkan tanpa bukti serah. (4) **Opsi A**: semua tugas, termasuk Faktur lama, boleh mengirim `alasan_lokasi` saat GPS tidak terbaca dan ditandai Perlu dicek |

## 8. Pertanyaan terbuka

Tidak ada yang menahan ACC PRD.
