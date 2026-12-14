# P91 · Alur 4: Checkpoint Logistik, Atur rute, Maintenance dan pengambilan barang

**Tujuan:** Logistik bisa mencatat antar dan ambil barang dalam satu halaman tanpa isian yang tidak perlu, Owner bisa menjalankan semua aksinya sendiri, dan pemeriksaan Maintenance mudah dibaca di laptop maupun HP.

**Status:** Locked. Owner menyetujui mockup V3 dan meminta brief serta penugasan pada 14 Des 2026. Mencakup BUG-52 sampai BUG-61. Satu agent, cabang `codex/p91`, satu commit per butir. Bukan izin Prod. Acuan awal `origin/main` `9985ea03`.

## Cara uji Owner

Di Staging dengan akun Owner, di laptop lalu HP:

1. **Atur rute:** buat atau ubah Jadwal Reguler untuk hari ini dengan tiga outlet. Isi jam tidak berurutan dan outlet ganda (harus ditolak di baris yang salah), pindahkan urutan, simpan. Coba Jadwal Khusus.
2. **Checkpoint Logistik:** catat tiba outlet kedua lebih dulu (batasnya tetap jam outlet itu). Tolak izin lokasi sekali: diminta alasan, hasilnya **Perlu dicek**. Coba hari tanpa jadwal dan **Catat di luar jadwal**.
3. **Purchase Order:** buat PO uji dengan **Diambil tim Logistik**. Simpan Draf (belum ada tugas), lalu Simpan Final (muncul satu tugas di Checkpoint Logistik). Laporkan **Sudah diambil**, lalu lihat tab Pantau. Faktur dari PO itu hanya menampilkan informasi pengambilan. PO uji akan ikut tampil di daftar Central Kitchen Staging.
4. **Maintenance** (data `CONTOH P90`): validasi satu laporan (jatuh tempo hanya tanggal), verifikasi satu laporan. Tidak ada kotak centang massal. Cek warna empat status dan foto bisa diperbesar bila ada.
5. **Lapor kerusakan:** menu ada untuk Owner, pilih outlet, kirim, lalu muncul di "Laporan outlet ini".

## Mockup

Klik gambar untuk memperbesar. Data contoh. Bilah "Kondisi simulasi", pilihan "Contoh tugas", teks "Pratinjau akses Owner", "Contoh lokal" dan halaman "Draf design hub" adalah alat mockup, bukan bagian aplikasi. Judul di mockup tertulis "CheckPoint Logistik"; pakai **Checkpoint Logistik** di menu, breadcrumb dan judul.

File sumber HTML: [alur4-v3.html](../modul/hrd/referensi-mockup/alur4/alur4-v3.html) (`#checkpoint`, `#rute`, `#maintenance`, `#validasi`, `#verifikasi`, `#tugas`, `#po`, `#faktur`, `#lapor`, `#komponen`; `?jadwal=kosong` atau `?jadwal=libur`). Keputusan: [keputusan-alur4.md](../modul/hrd/referensi-mockup/alur4/keputusan-alur4.md).

| Layar | Laptop | HP |
|---|---|---|
| Checkpoint, Catat | [![](../modul/hrd/referensi-mockup/alur4/tangkapan/01-checkpoint-catat-laptop.png)](../modul/hrd/referensi-mockup/alur4/tangkapan/01-checkpoint-catat-laptop.png) | [![](../modul/hrd/referensi-mockup/alur4/tangkapan/01-checkpoint-catat-hp.png)](../modul/hrd/referensi-mockup/alur4/tangkapan/01-checkpoint-catat-hp.png) |
| Checkpoint, Pantau | [![](../modul/hrd/referensi-mockup/alur4/tangkapan/02-checkpoint-pantau-laptop.png)](../modul/hrd/referensi-mockup/alur4/tangkapan/02-checkpoint-pantau-laptop.png) | [![](../modul/hrd/referensi-mockup/alur4/tangkapan/02-checkpoint-pantau-hp.png)](../modul/hrd/referensi-mockup/alur4/tangkapan/02-checkpoint-pantau-hp.png) |
| Hari tanpa jadwal | [![](../modul/hrd/referensi-mockup/alur4/tangkapan/03-checkpoint-tanpa-jadwal-laptop.png)](../modul/hrd/referensi-mockup/alur4/tangkapan/03-checkpoint-tanpa-jadwal-laptop.png) | [![](../modul/hrd/referensi-mockup/alur4/tangkapan/03-checkpoint-tanpa-jadwal-hp.png)](../modul/hrd/referensi-mockup/alur4/tangkapan/03-checkpoint-tanpa-jadwal-hp.png) |
| Alasan lokasi | [![](../modul/hrd/referensi-mockup/alur4/tangkapan/04-alasan-lokasi-laptop.png)](../modul/hrd/referensi-mockup/alur4/tangkapan/04-alasan-lokasi-laptop.png) | [![](../modul/hrd/referensi-mockup/alur4/tangkapan/04-alasan-lokasi-hp.png)](../modul/hrd/referensi-mockup/alur4/tangkapan/04-alasan-lokasi-hp.png) |
| Jadwal Reguler | [![](../modul/hrd/referensi-mockup/alur4/tangkapan/05-rute-reguler-laptop.png)](../modul/hrd/referensi-mockup/alur4/tangkapan/05-rute-reguler-laptop.png) | [![](../modul/hrd/referensi-mockup/alur4/tangkapan/05-rute-reguler-hp.png)](../modul/hrd/referensi-mockup/alur4/tangkapan/05-rute-reguler-hp.png) |
| Form rute | [![](../modul/hrd/referensi-mockup/alur4/tangkapan/06-rute-form-laptop.png)](../modul/hrd/referensi-mockup/alur4/tangkapan/06-rute-form-laptop.png) | [![](../modul/hrd/referensi-mockup/alur4/tangkapan/06-rute-form-hp.png)](../modul/hrd/referensi-mockup/alur4/tangkapan/06-rute-form-hp.png) |
| Pemilih jam | [![](../modul/hrd/referensi-mockup/alur4/tangkapan/07-pemilih-jam-laptop.png)](../modul/hrd/referensi-mockup/alur4/tangkapan/07-pemilih-jam-laptop.png) | [![](../modul/hrd/referensi-mockup/alur4/tangkapan/07-pemilih-jam-hp.png)](../modul/hrd/referensi-mockup/alur4/tangkapan/07-pemilih-jam-hp.png) |
| Maintenance | [![](../modul/hrd/referensi-mockup/alur4/tangkapan/08-maintenance-laptop.png)](../modul/hrd/referensi-mockup/alur4/tangkapan/08-maintenance-laptop.png) | [![](../modul/hrd/referensi-mockup/alur4/tangkapan/08-maintenance-hp.png)](../modul/hrd/referensi-mockup/alur4/tangkapan/08-maintenance-hp.png) |
| Validasi | [![](../modul/hrd/referensi-mockup/alur4/tangkapan/09-validasi-laptop.png)](../modul/hrd/referensi-mockup/alur4/tangkapan/09-validasi-laptop.png) | [![](../modul/hrd/referensi-mockup/alur4/tangkapan/09-validasi-hp.png)](../modul/hrd/referensi-mockup/alur4/tangkapan/09-validasi-hp.png) |
| Verifikasi | [![](../modul/hrd/referensi-mockup/alur4/tangkapan/10-verifikasi-laptop.png)](../modul/hrd/referensi-mockup/alur4/tangkapan/10-verifikasi-laptop.png) | [![](../modul/hrd/referensi-mockup/alur4/tangkapan/10-verifikasi-hp.png)](../modul/hrd/referensi-mockup/alur4/tangkapan/10-verifikasi-hp.png) |
| Tugas maintenance | [![](../modul/hrd/referensi-mockup/alur4/tangkapan/11-tugas-laptop.png)](../modul/hrd/referensi-mockup/alur4/tangkapan/11-tugas-laptop.png) | [![](../modul/hrd/referensi-mockup/alur4/tangkapan/11-tugas-hp.png)](../modul/hrd/referensi-mockup/alur4/tangkapan/11-tugas-hp.png) |
| Purchase Order | [![](../modul/hrd/referensi-mockup/alur4/tangkapan/12-po-laptop.png)](../modul/hrd/referensi-mockup/alur4/tangkapan/12-po-laptop.png) | [![](../modul/hrd/referensi-mockup/alur4/tangkapan/12-po-hp.png)](../modul/hrd/referensi-mockup/alur4/tangkapan/12-po-hp.png) |
| Faktur | [![](../modul/hrd/referensi-mockup/alur4/tangkapan/13-faktur-laptop.png)](../modul/hrd/referensi-mockup/alur4/tangkapan/13-faktur-laptop.png) | [![](../modul/hrd/referensi-mockup/alur4/tangkapan/13-faktur-hp.png)](../modul/hrd/referensi-mockup/alur4/tangkapan/13-faktur-hp.png) |
| Lapor kerusakan | [![](../modul/hrd/referensi-mockup/alur4/tangkapan/14-lapor-laptop.png)](../modul/hrd/referensi-mockup/alur4/tangkapan/14-lapor-laptop.png) | [![](../modul/hrd/referensi-mockup/alur4/tangkapan/14-lapor-hp.png)](../modul/hrd/referensi-mockup/alur4/tangkapan/14-lapor-hp.png) |
| Komponen | [![](../modul/hrd/referensi-mockup/alur4/tangkapan/15-komponen-laptop.png)](../modul/hrd/referensi-mockup/alur4/tangkapan/15-komponen-laptop.png) | [![](../modul/hrd/referensi-mockup/alur4/tangkapan/15-komponen-hp.png)](../modul/hrd/referensi-mockup/alur4/tangkapan/15-komponen-hp.png) |

## Tangkapan

Temuan asal dari aplikasi Staging dengan data contoh, sudah disamarkan.

| | | |
|---|---|---|
| [![428](../modul/hrd/referensi-kumpulan-bug/alur4-428.png)](../modul/hrd/referensi-kumpulan-bug/alur4-428.png) 428 | [![429](../modul/hrd/referensi-kumpulan-bug/alur4-429.png)](../modul/hrd/referensi-kumpulan-bug/alur4-429.png) 429 | [![430](../modul/hrd/referensi-kumpulan-bug/alur4-430.png)](../modul/hrd/referensi-kumpulan-bug/alur4-430.png) 430 |
| [![431](../modul/hrd/referensi-kumpulan-bug/alur4-431.png)](../modul/hrd/referensi-kumpulan-bug/alur4-431.png) 431 | [![433](../modul/hrd/referensi-kumpulan-bug/alur4-433.png)](../modul/hrd/referensi-kumpulan-bug/alur4-433.png) 433 | [![434](../modul/hrd/referensi-kumpulan-bug/alur4-434.png)](../modul/hrd/referensi-kumpulan-bug/alur4-434.png) 434 |
| [![435](../modul/hrd/referensi-kumpulan-bug/alur4-435.png)](../modul/hrd/referensi-kumpulan-bug/alur4-435.png) 435 | [![437](../modul/hrd/referensi-kumpulan-bug/alur4-437.png)](../modul/hrd/referensi-kumpulan-bug/alur4-437.png) 437 | [![438](../modul/hrd/referensi-kumpulan-bug/alur4-438.png)](../modul/hrd/referensi-kumpulan-bug/alur4-438.png) 438 |
| [![439](../modul/hrd/referensi-kumpulan-bug/alur4-439.png)](../modul/hrd/referensi-kumpulan-bug/alur4-439.png) 439 | [![440](../modul/hrd/referensi-kumpulan-bug/alur4-440.png)](../modul/hrd/referensi-kumpulan-bug/alur4-440.png) 440 | [![441](../modul/hrd/referensi-kumpulan-bug/alur4-441.png)](../modul/hrd/referensi-kumpulan-bug/alur4-441.png) 441 |

## Tidak termasuk

Pengisian atau penghapusan data Staging, perubahan akun atau peran, Prod, pemberitahuan atau pesan keluar di luar lonceng yang sudah ada, layar Dokumen selain tombol Kelola kategori, dan penulisan ulang riwayat lama.

## Lingkup dan kriteria selesai

Satu commit per butir.

### 1. Akses Owner ([BUG-52](bug/BUG-52-akses-owner-logistik.md))

- Owner bisa Lapor kerusakan, mencatat Checkpoint, melaporkan ambil barang, mengonfirmasi atau menjadwal ulang pengambilan, dari menu, tautan langsung, tombol, RPC, kebijakan baris dan unggah foto privat.
- Peran lain tidak berubah: Logistik mencatat dan melihat riwayat; Owner dan Manager melihat dan mengoreksi pengambilan serta mengatur rute; Crew melapor kerusakan. Uji positif dan negatif lewat layar dan server.
- Akun Owner belum tentu tertaut ke karyawan. Owner memilih outlet di formulir, pelaku dicatat sebagai akun Owner yang sebenarnya. Jangan membuat karyawan bayangan atau menyamar sebagai peran lain.

### 2. Checkpoint Logistik ([BUG-58](bug/BUG-58-checkpoint-logistik.md), [BUG-57](bug/BUG-57-batas-checkpoint.md))

- Satu halaman, tab **Catat** dan **Pantau**. Catat berisi "Antar ke outlet" (kartu progres dan daftar tujuan berstatus, kartu "Catat tiba" dengan tombol di dalam kartu) lalu "Ambil barang". Di HP, formulir tiba di atas sesuai mockup.
- **Berangkat dihapus** dari layar, formulir, Atur rute dan Laporan CheckPoint (layar dan ekspor bila ada). Data lama tetap tersimpan. Berangkat tercatat sebagai komponen KPI Logistik (bobot 15, [PRD M3](../modul/hrd/PRD-M3.md)); modul KPI belum dibangun. **Keputusan Owner 14 Des (1 C):** tetap dihapus sekarang, pembagian bobot 15 diputuskan saat modul KPI dibuat. Jangan menambah perhitungan KPI dan jangan mengubah SN-Sistem.
- Batas tiba **melekat pada outlet**, bukan urutan kunjungan. Samakan di daftar, formulir, aksi, server, laporan dan antrean offline. Catatan lama tidak dihitung ulang.
- Lokasi diambil otomatis saat kirim, tanpa tombol "Ambil lokasi" (juga di ambil barang). Gagal dibaca atau di luar radius: popup alasan wajib, tetap terkirim, ditandai **Perlu dicek**.
- Tampilkan alasan saat tombol belum aktif. Antrean offline dibedakan jelas dari yang sudah tercatat, dan antrean lama di perangkat tetap bisa terkirim.
- **Hari tanpa jadwal** (bukan hari reguler atau Jadwal Khusus tidak jalan): keadaan kosong dengan alasan, "Jadwal berikutnya: tanggal · jumlah outlet", tombol **Catat di luar jadwal** dan **Atur rute** (Owner/Manager). Antar di luar jadwal tetap bisa, ditandai Perlu dicek seperti sekarang. Ambil barang menampilkan keadaan kosong hanya bila memang tidak ada tugas.

### 3. Atur rute ([BUG-56](bug/BUG-56-jam-rute.md))

- Tab **Jadwal Reguler** dan **Jadwal Khusus** (nama lama "Hari rute" dan "Pengecualian rute"); jenis Jadwal Khusus yang sudah ada dipertahankan.
- Baris Outlet + Jam tiba, urutan diatur manual (naik, turun, hapus, tambah). Semua jam wajib dan harus naik ketat; outlet tidak boleh ganda. Pesan salah muncul pada barisnya. Tanpa jam berangkat.
- Server menolak data yang sama tidak sahnya. Semua pemeriksaan "ada jadwal" yang bergantung pada jam berangkat diganti menjadi "ada jadwal pada tanggal itu". Jadwal lama tetap berfungsi setelah migrasi.

### 4. Ambil barang dan Purchase Order ([BUG-60](bug/BUG-60-pengambilan-faktur.md))

- Menu **Ambil barang dihapus**; alamat lama `/head-office/ambil-barang` mengarah ke Checkpoint Logistik (ekspor statis). Tab Catat menampilkan tugas hari ini dan tugas lama yang belum dilaporkan dan masih boleh dilaporkan. Riwayat (cari, Periode, Tujuan, Status, Kolom, Lihat, Koreksi) ada di Pantau.
- **Jadwal pengambilan hanya diatur di Purchase Order** (keputusan Owner): sakelar "Diambil tim Logistik", Ambil kapan (hari ini atau sesudahnya, harus ada jadwal), Diantar ke (pilihan tujuan yang sekarang, termasuk alamat lain), Catatan untuk Logistik.
- Draf tidak membuat tugas. Simpan Final membuat **tepat satu** tugas; simpan ulang atau membuat Faktur tidak menggandakan. PO Void membatalkan tugas. Daftar barang memakai jumlah di PO.
- Logistik atau Owner bisa melapor sejak PO final, **tanpa menunggu Faktur Diterima**.
- "Tidak bisa diambil" tetap Menunggu konfirmasi: pembuat PO (Purchasing) atau Owner memutuskan dari rincian PO, lonceng mengarah ke PO, aturan 72 jam dan atur ulang tetap berlaku.
- Faktur dari PO hanya membaca informasi dan status, dengan tautan "Lihat tugas". Faktur tanpa PO tidak lagi punya sakelar pengambilan.
- Tugas lama yang tertaut ke Faktur tetap tampil dan bisa diselesaikan dengan aturan lamanya. Uji peningkatan data lama.
- Tidak boleh mengubah stok, nota, status bayar atau daftar Finance.

### 5. Detail Maintenance dan Tugas maintenance ([BUG-53](bug/BUG-53-detail-maintenance.md), [BUG-59](bug/BUG-59-detail-tugas-maintenance.md))

Informasi laporan di kiri, validasi atau hasil di kanan, riwayat di bawah; HP satu kolom. Tanpa kartu besar kosong saat tidak ada foto. Foto berupa gambar kecil yang bisa diketuk untuk diperbesar. Pertahankan beda aksi pelaksana dan pemeriksa; hasil terverifikasi hanya baca untuk pelaksana.

### 6. Daftar dan status Maintenance ([BUG-54](bug/BUG-54-status-maintenance.md))

Perlu validasi kuning tua + ikon jam, Perlu verifikasi ungu + clipboard centang, Terverifikasi hijau, Belum sesuai merah, lewat komponen Status bersama di semua tempat (daftar, kartu, filter, rincian, Tugas, Lapor kerusakan). Kotak centang dan verifikasi massal dihapus; verifikasi satu per satu.

### 7. Jatuh tempo cukup tanggal ([BUG-55](bug/BUG-55-tanggal-maintenance.md))

Hapus input jam. Tepat waktu sampai akhir tanggal itu (WIB). Samakan server, domain dan layar. Riwayat dan periode Final tidak diubah.

### 8. Pemilih jam bersama

Komponen baru di design hub: bisa diketik (menit berapa pun) atau dipilih (pilihan menit per 5), Escape hanya menutup pemilih. Ganti semua `input type="time"` di aplikasi (Atur rute, Pengaturan jadwal/jam kerja, Freelance, Pengajuan saya; yang di Maintenance hilang lewat butir 7). Dropdown dan tanggal tetap memakai komponen bersama, tidak ada kontrol bawaan browser.

### 9. Rapikan ([BUG-61](bug/BUG-61-ikon-kelola-kategori.md))

- Tombol Kelola kategori: outline dengan ikon `Settings2` di kiri, seperti Pengaturan jadwal.
- Tabel tanpa garis pemisah vertikal. **Kecuali** garis kelompok kolom Inventori Stok, yang dipertahankan.
- "Laporan outlet ini" di Lapor kerusakan tetap ada.

## Aturan antarmuka dan bukti

- Daftar memakai `TabelCK`/`DaftarInduk` dan `Pagination` bersama (hanya tampil di atas ukuran terkecil); satu hasil aksi satu pesan; lonceng tetap untuk semua akun. HP: tabel melebar ke samping, kolom pertama beku, Status kedua, Aksi kanan, teks panjang satu baris dan lengkap saat diketuk, termasuk tabel di dalam kartu.
- Bukti pagination per daftar yang diubah (Ambil barang, Riwayat ambil barang, Atur rute, Maintenance, Tugas, Laporan outlet ini, Laporan CheckPoint) dengan 25/26/117 baris sintetis di 1280×720 dan lebar 360: ukur tiap tombol terhadap tepi layar sebelum klik otomatis, sesudah gulir mentok, ganti ukuran dan halaman akhir, jarak bawah 16 px.
- Kartu ringkasan mengikuti `docs/panduan/desain-kartu-ringkasan.md`. Warna dari `packages/ui/src/theme.css` dan komponen aktif, terang dan gelap.
- Perbarui `docs/panduan/design-system/index.html` di tugas ini: pilihan, tanggal, pemilih jam, warna status Maintenance, aturan garis tabel.
- Bandingkan tiap layar dengan gambar Mockup bagian demi bagian dan tulis daftar bedanya di QA.

## Penyerahan

- Migrasi baru bernomor **`20261221009100` ke atas** (P88 memakai `009001`, P89 `009002`). Jangan mengubah migrasi yang sudah ada di `main`.
- P88 dan P89 belum digabung saat brief ini dibuat dan menyentuh komponen bersama. P91 digabung **sesudah keduanya**: ambil `origin/main` terbaru sebelum menyerahkan, selesaikan konflik, uji ulang.
- Tes gagal sebelum perbaikan dan lulus sesudahnya. Jalankan instalasi bersih dan peningkatan data lama, pgTAP, unit domain, tipe, lint, build, browser. Tes baru harus benar-benar dijalankan CI.
- Tulis `docs/modul/hrd/DEV-P91.md` dan `QA-P91.md` (butir → commit, bukti, lulus/gagal/belum diuji, sisa). Data sintetis saja. Tidak terhubung ke Staging atau Prod, tidak menjalankan workflow data contoh.
- Commit dan push cabang, jangan gabung. Bila butuh keputusan bisnis atau tampilan di luar brief ini, berhenti dan tanyakan.
