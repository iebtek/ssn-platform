# DEV P98 · Tanggal ambil PO

## Tahap 1 — Diagnosis

Acuan kode `367885b8`. Uji memakai data sintetis di Supabase lokal jalur 2 dan respons jadwal terkontrol di form PO. Tes SQL membatalkan transaksi setelah selesai. Pembacaan kasus Owner di Staging terbatas pada cerita di brief.

### Terbukti secara lokal

| Jadwal pada Selasa, 22 Desember 2026 | Hasil |
| --- | --- |
| Reguler Selasa (`hari: [2]`), tanpa Jadwal Khusus | Tanggal dapat dipilih. Rute efektif punya outlet dan validasi SQL menerima tanggal. |
| Reguler Selasa + **Tidak jalan** atau **Diganti** | Form menampilkan “Pilih tanggal hari rute Logistik.” Rute efektif kosong dan SQL menolak dengan pesan yang sama. |
| Reguler Selasa + **Tambah rute** berisi outlet | Form dan SQL menerima tanggal. Rute efektif menggabungkan outlet reguler dan tambahan. |
| Form menerima `hari: []`, tanpa Jadwal Khusus | Form menolak dengan pesan yang sama. Di SQL, kondisi tanpa baris reguler dan tanpa rute tambahan juga membuat rute kosong dan ditolak. |
| `hari: []` + **Tambah rute** berisi outlet | Form dan SQL menerima tanggal. |

- **Di form**, [`pengambilan.tsx:45–52`](../../../apps/web/app/central-kitchen/faktur-pembelian/pengambilan.tsx#L45-L52) menolak pengecualian **Tidak jalan** dan **Diganti** sebelum memeriksa hari reguler. [Baris 159–165](../../../apps/web/app/central-kitchen/faktur-pembelian/pengambilan.tsx#L159-L165) menampilkan penolakan langsung saat tanggal dipilih. `hrd_pengambilan_po` meneruskan opsi dari `hrd.opsi_ambil`, yang membaca nomor hari dari `hrd.rute_param` dan jenis Jadwal Khusus dari `hrd.rute_pengecualian`. [RPC opsi PO, migrasi 09108:28–47](../../../supabase/migrations/20261221009108_hrd_hak_bukti_pengambilan.sql#L28-L47) · [Penyusun opsi, migrasi 09103:171–179](../../../supabase/migrations/20261221009103_hrd_pengambilan_po.sql#L171-L179).
- **Saat simpan**, [`ck_simpan_po`, migrasi 09103:34–40](../../../supabase/migrations/20261221009103_hrd_pengambilan_po.sql#L34-L40) memanggil [`hrd.periksa_tanggal_ambil`, migrasi 09102:106–115](../../../supabase/migrations/20261221009102_hrd_jam_rute_per_outlet.sql#L106-L115). Fungsi ini mensyaratkan minimal satu outlet dalam rute efektif. Definisi terbaru `hrd.rute_logistik` di [migrasi 09115:2–31](../../../supabase/migrations/20261221009115_hrd_pertahankan_batas_khusus.sql#L2-L31) mengosongkan outlet untuk **Tidak jalan** atau **Diganti**. Migrasi 09116 dan 09117 mengubah baca/tulis Atur rute dan jam, jadi validasi ini tetap memakai definisi 09115.
- **Zona waktu.** Form menguji tanggal kalender sebagai UTC dan mendapat nomor hari 2. Uji browser memakai Asia/Jakarta. SQL memakai `extract(isodow from tanggal)` dan juga mendapat 2, meski sesi PostgreSQL memakai zona Amerika/Los_Angeles. Batas pergantian hari untuk validasi memakai WIB. Senin pukul 17.00 UTC sudah Selasa pukul 00.00 WIB. Rute reguler dan opsi `[2]` konsisten dengan pemetaan tersebut.

### Masih dugaan pada kejadian Owner

Data dan waktu munculnya pesan di Staging belum diketahui. Owner dapat membuka **Atur rute → Jadwal Khusus** lalu melihat apakah **22 Des 2026** memiliki entri **Tidak jalan** atau **Diganti**. Keduanya menjelaskan pesan itu bila memang tercatat, sesuai aturan pembatalan rute. Bila tanggal itu tanpa pengecualian pembatal, konfirmasi **Jadwal Reguler → Selasa** punya outlet dan catat apakah pesan muncul saat memilih tanggal atau baru saat menyimpan. Respons `hari: []` terbukti dapat memicu pesan pada form, tetapi percobaan itu tidak membuktikan bahwa respons Staging kosong atau usang.

### Usulan perbaikan untuk tinjauan PM

- Pakai hasil **rute efektif** sebagai acuan pilihan Otomatis dan Manual. Tampilkan alasan khusus saat tanggal dibatalkan oleh Jadwal Khusus. Untuk tanggal tanpa rute, jelaskan bahwa jadwalnya kosong dan tampilkan akses melihat atau memuat ulang jadwal. Simpan tetap memeriksa rute efektif di server untuk menangani perubahan jadwal sejak form dibuka.
- Jadikan **Checkpoint Logistik → Catat → Ambil barang** tempat kerja utama, dengan **Pantau → Riwayat ambil barang** untuk pemantauan. Daftar saat ini berasal dari RPC `hrd_daftar_ambil`. SQL menurunkan status **Tidak terambil** dari tanggal, dan Catat masih dapat menampilkan tugas lama yang belum dilaporkan bila boleh dilaporkan. Tahap 2 perlu menghitung tanggal efektif dan status baru di server, memastikan keduanya tetap dapat ditemukan di tabel bersama, dan mempertahankan hak Jadwalkan ulang pada jalur yang berwenang. [Status dan RPC daftar, migrasi 09103:123–146](../../../supabase/migrations/20261221009103_hrd_pengambilan_po.sql#L123-L146) · [Filter Catat, layar Ambil barang:165–197](../../../apps/web/app/head-office/ambil-barang/layar.tsx#L165-L197).
- Tahap 2 menunggu tinjauan PM atas diagnosis ini. Proses verifikasi dan batasnya dicatat di [QA-P98](QA-P98.md).

## Tahap 2 — Jadwal PO dan daftar Ambil barang

### Kalender efektif dan pesan

- [Migrasi kalender](../../../supabase/migrations/20261221010400_hrd_rute_efektif_ambil.sql) mencari rute pertama yang benar-benar punya outlet lewat `hrd.rute_logistik`. Jadwal **Tidak jalan** dan **Diganti** dilewati. Jadwal tambahan dengan outlet tetap tersedia meski tidak ada jadwal reguler. Perhitungan memakai tanggal WIB dan mencakup hari ini jika rutenya masih berlaku menurut kalender. Jam dan batas tiba tetap mengikuti Atur rute.
- Form Manual menggunakan hari reguler dan pengecualian efektif dari RPC yang sama. Form dan SQL membedakan Tidak jalan, Diganti, tanggal bukan hari rute, dan jadwal kosong. Penyimpanan tetap mengecek jadwal terbaru di server. Bila jadwal berubah setelah form terbuka, layar PO menampilkan alasan penolakan SQL yang dikenali.
- Manual menjadi pilihan awal ketika sakelar pengambilan dinyalakan. Otomatis menampilkan tanggal hasil server. Saat Draf menjadi Final, tanggal Otomatis dihitung lagi agar perubahan kalender sejak Draf ikut berlaku. Draf menghasilkan satu tugas saat Final. Baris dan JSON PO lama diperlakukan sebagai Manual lewat pembacaan dengan nilai bawaan.

### Status, hak, dan riwayat

- [Migrasi keputusan Owner B](../../../supabase/migrations/20261221010402_hrd_jadwal_ulang_ambil_ditolak.sql) memusatkan keputusan penjadwalan ulang setelah penolakan di `hrd.geser_setelah_laporan_ditolak`. Jika laporan **Tidak bisa diambil** pada PO Otomatis ditolak, percobaan ditutup dengan hasil **Tidak terambil** di riwayat dan tugas yang sama kembali **Tertunda**. Tanggal baru dicari setelah tanggal percobaan dan mulai dari hari ini bila konfirmasi terlambat. Tanggal asal rangkaian tetap dipakai pada label **Tertunda dari**. Jika belum ada rute, tugas tetap terlihat tanpa tanggal efektif sampai rute kembali tersedia. PO Otomatis tanpa laporan tetap bergeser sesuai kalender.
- Penolakan dan pemindahan tugas tersimpan dalam satu transaksi. Riwayat Konfirmasi P91 menyimpan akun, peran, keputusan, waktu, dan salinan lengkap laporan, termasuk referensi foto. Tanggal percobaan serta peran penolak terlihat di rincian PO dan Checkpoint. Saat penolakan diulang dari rincian lama, waktu laporan yang dikirim dari form harus cocok dengan laporan yang sedang menunggu. Percobaan berikutnya tidak bisa diputuskan dari dialog lama. Peran penolak pada catatan lama tanpa data peran tidak diperkirakan.
- Tugas Manual yang melewati tanggal tampil **Terlewat**. Catat tetap menyediakan laporan di luar tanggal untuk tugas yang boleh dilaporkan. Owner atau Purchasing pembuat bisa menjadwalkan ulang dari detail sumber. Jika laporan PO Manual ditolak, hasil P91 **Tidak terambil** tetap tercatat dan penjadwalan ulang dilakukan dengan memilih tanggal Manual. Percobaan Faktur lama tetap memakai alur P91.
- **Checkpoint Logistik → Catat → Ambil barang** menampilkan **Tertunda** dan **Terlewat**. **Pantau → Riwayat ambil barang** menampilkan status dan filter yang sama. Aksi **Jadwalkan ulang** di tabel membuka PO yang bersangkutan, sesuai izin dari server. Label Tertunda di tabel memakai tanggal singkat agar muat bersama tombol aksi HP. Rincian PO memakai tanggal lengkap.

### Pola tampilan dan cakupan

- Pilihan Otomatis/Manual mengikuti tombol pilihan tunggal dari dialog laporan Checkpoint. Form tetap memakai `PilihTanggal`, kartu dan posisi isian PO P91. Daftar Catat dan Pantau tetap memakai `TabelCK`, `Pagination`, `Status` dan `AksiBaris` yang ada. Tabel HP tetap bisa digeser dan kepala kolom Status tetap kedua. Rincian percobaan memakai `RiwayatStatus` seperti detail Maintenance. Daftar Ambil barang memakai pengaturan halaman dan aturan design hub yang sama.
- Aturan kalender dan status berasal dari SQL. Pengujian form memeriksa cara browser memakai respons rute yang sama. Perubahan ini tidak menambah aturan jadwal murni di TypeScript.
- Data penerimaan sebagian di Faktur tidak dipakai untuk menyimpulkan hasil jemput. Logistik tetap mencatat pengambilan di tingkat tugas PO. Penyebab persis kejadian 22 Des di Staging juga masih belum dikonfirmasi.

### Tindak lanjut CI 49649571839

Chrome 360 di runner Ubuntu menemukan tepi label **Tertunda dari** di x=256 px pada data 25, 26, dan 117 tugas. Kolom **Aksi** mulai di x=253 px. Dua percobaan memberi hasil sama. Label di tabel Ambil barang kini memakai ruang dalam dan sela ikon yang lebih rapat pada HP. Teks, tanggal, dan dua aksi tetap bisa dibaca. Pemadatan mengikuti pola pembungkus responsif pada isian PO dan hanya diterapkan pada label Tertunda di tabel ini. Tes menunggu font siap lalu mengukur jarak kosong minimal 4 px dari label ke kolom Aksi. Cabang juga sudah menyusul perubahan Checkpoint P99 dari `origin/main`.

### Tinjauan kedua

1. Tanggal percobaan berasal dari waktu laporan server dalam WIB. Tanggal rute disimpan terpisah. Penolakan mencari rute dari hari sesudah percobaan, atau mulai hari ini jika keputusan terlambat. Fixture sebelumnya mengunci +14 hari karena memakai rute terjadwal +7 sebagai tanggal percobaan. Laporan sebenarnya dibuat hari ini, jadi rute +7 masih sah. [Migrasi tanggal percobaan](../../../supabase/migrations/20261221010403_hrd_tanggal_percobaan_ambil.sql)
2. Catat menyediakan aksi laporan saat server mengizinkan tugas Tertunda. Form meminta konfirmasi bila pengambilan dicatat di luar tanggal jadwal, termasuk Rabu setelah rute Selasa.
3. Koreksi **Tidak terambil** pada PO Otomatis menghentikan pergeseran. Owner atau Purchasing pembuat PO bisa memilih tanggal **Manual** melalui Jadwalkan ulang. Manager tetap berhak mengoreksi. Jadwal baru mengarsipkan koreksi lama beserta pelaku, waktu, alasan, dan laporan bila ada. [Migrasi jadwal ulang setelah koreksi](../../../supabase/migrations/20261221010404_hrd_atur_ulang_setelah_koreksi_ambil.sql)
4. Lebar maksimum Nomor di HP kembali ke token `max-w-20`. Status Tertunda di tabel HP menampilkan hari dan bulan pada satu baris bersama ikon. Ketuk status untuk membaca tanggal asal lengkap lewat pemuncul yang sama dengan pemilih isian PO. Di laptop, teks **Tertunda dari** tetap terlihat langsung.
5. Tes Owner dengan PO Manual Terlewat memeriksa tiga pilihan di satu menu pada Catat dan Pantau. Tes mengukur jarak label Status ke kolom Aksi dan memastikan pilihan Jadwalkan ulang menuju PO yang tepat.

### Keputusan Owner · PO tetap tersedia

- **Catat** membuka daftar Ambil barang dengan pencarian kosong. Daftar kini memuat PO aktif berstatus Menunggu (termasuk tanggal mendatang), Tertunda (termasuk tanpa tanggal efektif), Terlewat, Perlu atur ulang, Tidak terambil, Dikecualikan, dan Menunggu konfirmasi. **Pantau** tetap menampilkan riwayat dengan filter periode, tujuan, dan status yang awalnya kosong. API memuat tugas PO sejak finalisasi. Periode, tujuan, dan status hanya menyaring saat dipilih pengguna.
- **Terima** dari Purchasing atau Owner menghasilkan Dikecualikan dan PO tetap tersedia di Catat. Koreksi berstatus Dibatalkan pada tugas juga tetap tampil selama dokumen PO aktif. PO yang di-Void lewat dokumen tersimpan sebagai Dibatalkan di Pantau, sedangkan penghapusan PO ikut menghapus tugasnya lewat relasi database. PO Terambil dapat dilihat di Pantau.
- Logistik dan Owner dapat mencatat **Sudah diambil** selama PO aktif dan belum berstatus Terambil. Tanggal lampau, mendatang, atau tanggal efektif kosong memakai konfirmasi di luar jadwal. Hak membuat laporan gagal tetap mengikuti alur P91 untuk percobaan yang terbuka. Laporan, keputusan, bukti, dan Koreksi lama disimpan sebelum hasil baru dicatat. Aksi lihat bukti tetap tersedia melalui AksiBaris.
- Form PO dan penyimpanan menghitung Otomatis melalui `hrd.tanggal_otomatis_ambil`. Pada tanggal efektif WIB, jam yang sama dengan batas tiba terakhir masih termasuk rute hari itu. Sesudahnya Otomatis memilih tanggal rute berikutnya dan PO final langsung masuk daftar. Jadwal Khusus ikut menentukan batas terakhir. [Migrasi](../../../supabase/migrations/20261221010405_hrd_po_tetap_tersedia.sql)

### Keputusan Owner · Laporan PO tanpa keputusan selama 72 jam

- Batasnya dihitung sejak waktu laporan di server. `hrd.laporan_po_lewat_72_jam` memusatkan syarat untuk PO Manual maupun Otomatis. Tepat 72 jam, tugas tampil sebagai **Tertunda dari <tanggal asal>**. Tanggal baru mengikuti rute efektif yang masih tersedia dan batas tiba WIB. Bila rute kosong, tugas tetap tampil dan tanggal efektif muncul saat rute tersedia lagi. Aturan Faktur lama tetap mengikuti P91.
- Status dan tanggal baru dihitung saat daftar atau rincian dimuat, tanpa membuat tugas baru. Purchasing tidak bisa menerima atau menolak percobaan yang sudah lewat tenggat. Logistik bisa mencatat percobaan berikutnya. Saat laporan baru masuk, database menyalin laporan sebelumnya, waktu percobaan, dan buktinya ke riwayat dalam transaksi yang sama. Rincian menunjukkan **72 jam tanpa konfirmasi Purchasing** tanpa mencatat penolakan manusia. Keputusan Terima dan Tolak sebelum tenggat tetap mengikuti alur yang berlaku. [Migrasi](../../../supabase/migrations/20261221010406_hrd_ulang_ambil_setelah_72_jam.sql)

### Tindak lanjut CI 49668134251

Daftar Ambil barang sekarang dapat memuat PO bertanggal lampau dengan label **Perlu dicek** pada halaman yang sama dengan form **Catat di luar jadwal**. Tes P91 sebelumnya mencari label itu di seluruh halaman. Tes kini menyiapkan satu PO sintetis dengan label tersebut dan memeriksa label serta isian di dalam form yang dibuka. [Log CI](https://github.com/iebtek/ssn-platform/actions/runs/49668134251/attempts/1)

### Urutan migrasi setelah P103

Tujuh migrasi P98 memakai nomor `20261221010400`–`20261221010406`. Rentang ini mengikuti migrasi P103 `20261221010300` dan mempertahankan urutan internal P98. Perbandingan berkas memastikan isi SQL identik. Perbaikan tes Payslip saya dan Laporan outlet ini ikut masuk lewat merge `origin/main`. [Commit tes dari main](https://github.com/iebtek/ssn-platform/commit/23c83260)

### Perilaku yang dipertahankan setelah tinjauan kedua

- **Batas hari untuk Tertunda dan Terlewat.** Jadwal yang masih efektif dianggap lewat saat tanggalnya lebih kecil dari hari ini dalam WIB. PO Otomatis yang belum terambil tetap berstatus Menunggu setelah batas tiba terakhir pada hari yang sama, lalu menjadi Tertunda sejak tengah malam WIB. Perubahan Jadwal Khusus dan tenggat laporan 72 jam mengikuti aturan masing-masing.
- **Tanggal Otomatis di form.** Form menampilkan tanggal hasil RPC saat dibuka. Server menghitung ulang saat simpan, termasuk saat Draf difinalisasi, sehingga tanggal tersimpan bisa berbeda bila batas tiba atau jadwal efektif berubah setelah form dibuka.
- **Laporan sukses setelah Koreksi Manager.** Logistik dapat mencatat pengambilan sukses pada PO aktif yang Koreksinya menyatakan hasil selain Terambil. Server menyimpan Koreksi lama beserta pelaku, alasan, waktu, dan bukti yang ada di arsip percobaan, lalu menjadikan pengambilan sukses sebagai hasil aktif.
- **PO Void.** PO yang di-Void keluar dari tab Catat dan tetap dapat dilihat sebagai Dibatalkan di Pantau.
