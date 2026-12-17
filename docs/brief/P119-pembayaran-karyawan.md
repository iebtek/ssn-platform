# P119 · Pembayaran karyawan

**Tujuan:** Finance dan Owner langsung melihat tagihan periode berjalan, tetap dapat menemukan gaji bulan lalu yang belum dibayar, dan punya aksi yang jelas untuk mencatat pembayaran serta memilih bukti. Periode gaji menampilkan bagian yang saling terkait bersamaan.

**Status:** Locked oleh Owner 18 Des 2026 (`LOCK P119`).

## Dependensi

Tidak ada tugas pendahulu. P120 dan P123 menunggu P119.

## Keputusan Owner yang dipakai

Hasil grill 17–18 Des 2026.

- “Transfer karyawan” menjadi “Pembayaran karyawan” pada menu, judul dan teks yang merujuk ke layar ini. URL `/head-office/transfer-karyawan/` tetap. Tinjau juga teks seperti “Buka transfer”, judul aksesibel dan ekspektasi tes.
- “Unggah bukti” menjadi “Bayar”. Baris Freelance dengan nominal tepat Rp0 memperlihatkan tombol Bayar nonaktif dan alasan “Nominal Rp0”.
- #548. Kelima tab terbuka pada bulan berjalan. Tambahkan banner “N tagihan gaji bulan lalu belum dibayar” dengan hitungan dari data aplikasi.
- #536. Kartu dan tabel Periode gaji muncul bersamaan. Perubahan ini menyangkut pemuatan tampilan.
- #547. Ganti “Choose File” pada dialog bukti pembayaran dengan komponen bersama “Pilih berkas” sesuai mockup dan masukkan komponen ke Hub. Catat input berkas lain sebagai tindak lanjut.
- Hak akses, aturan perhitungan nominal dan data tetap memakai aturan yang berlaku.

## Yang dibuat

1. **Nama dan rute.** Pakai **Pembayaran karyawan** di menu Finance, beranda/pencarian menu, jalur navigasi, judul halaman, judul tabel dan nama aksesibel (termasuk toolbar dan tab), teks galat serta rujukan di Periode gaji dan Pengaturan Wallet. Petakan nama baru ke rute lama secara eksplisit di `menuPath`. Tautan **Buka Pembayaran karyawan** dari Periode gaji tetap membawa `bulan` dan `tahap`. Pertahankan tautan lama dengan `bulan`, `tab` atau `tahap` dan pengalihan dari Kompensasi. Pertahankan istilah transaksi yang punya arti sendiri, seperti **Tanggal TF**, **Batalkan transfer**, rekening tujuan transfer atau metode pembayaran **Transfer**. Di Wallet, selaraskan label jenis pada baris, judul dan filter agar pilihan baru tetap menyaring kelompok yang sama.
2. **Bayar dan Freelance Rp0.** Ubah label aksi baris, judul dialog dan tombol utama pembayaran baru menjadi **Bayar**. Aksi itu membuka formulir dengan penerima, nominal, Tanggal TF, Biaya admin dan Berkas bukti. Untuk baris Freelance belum dibayar dengan nominal tepat Rp0, tampilkan Bayar nonaktif dan **Nominal Rp0** langsung di kolom Aksi bagi peran yang berhak mencatat. Alasan tetap terbaca di HP dan tanpa hover atau membuka menu. Pertahankan syarat akun/rekening, nominal positif dan hak catat pada baris lain. **Lihat bukti**, **Ganti bukti** dengan aksi **Simpan**, pemulihan Wallet, riwayat dan pencegahan pengiriman ganda tetap mengikuti alur berjalan.
3. **Bulan dan tagihan gaji #548.** Tanpa parameter `bulan` yang sah, Gaji TF 1, Gaji TF 2, Freelance, Seblak Berkah dan Kompensasi memakai bulan berjalan menurut kalender aplikasi (WIB), termasuk saat berpindah dari tab tanpa pilihan bulan. Bila pengguna memilih bulan atau membuka tautan lama dengan bulan valid, pertahankan bulan itu saat berganti tab. Pada bulan berjalan tampilkan banner hanya bila hitungan bulan sebelumnya lebih dari nol. Hitung jumlah **baris tagihan gaji** TF 1 dan TF 2 yang benar-benar berstatus **Belum dibayar**, memakai sumber dan definisi status resmi daftar pembayaran. Jumlahkan lintas kedua tahap sebelum pencarian, filter atau pagination. Satu orang dapat punya dua tagihan. Hitung tagihan dengan nominal yang memang harus dibayar, termasuk yang belum siap karena rekening belum lengkap. Keluarkan tagihan resmi dibayar sekalipun Wallet masih gagal atau menunggu, serta Freelance, voucher dan Kompensasi. Pakai batas bulan kalender termasuk Januari ke Desember tahun sebelumnya. Jika data gaji bulan lalu gagal dimuat, perlakukan sebagai gagal muat dengan cara coba ulang yang sesuai. Tampilkan hitungan hanya setelah data tersedia dan segarkan saat status berubah. Tautan **Lihat [nama bulan]** mengikuti mockup, membuka bulan lalu dengan filter **Belum dibayar** pada tab gaji yang memiliki tagihan (pertahankan tab gaji aktif jika berisi tagihan, lalu TF 1 atau TF 2 menurut data). Bersihkan filter lain yang bisa menyembunyikan tagihan dan mulai dari halaman pertama.
4. **Periode gaji #536.** Kartu langkah aktif, Ringkasan periode dan tabel Temuan yang memakai data periode terpilih masuk dalam satu keadaan muat. Pada kunjungan awal atau ganti bulan, header dan pemilih bulan boleh langsung tampil. Saat data periode siap, kartu dan tabel langsung tampil bersama dengan data periode yang sama. Pertahankan penanganan galat dan coba ulang serta aksi tutup periode, rekap/rincian dan tautan yang sudah berlaku. Gunakan pemuatan bersama yang sudah ada sebagai titik awal. Tampilkan data kosong sesuai pola saat permintaan memang berhasil dengan hasil kosong.
5. **Pilih berkas #547.** Buat komponen bersama Hub dan pakai di `DialogUnggah` pada layar ini untuk Bayar serta Ganti bukti. Tombol sekunder berikon klip membuka pemilih berkas perangkat lewat input file yang tersembunyi. Tampilkan **Belum ada berkas**, nama pilihan satu baris yang bisa diketuk untuk membaca nama lengkap, dan **Hapus berkas** yang mengembalikan fokus ke **Pilih berkas**. Dukung keyboard, fokus terlihat, keadaan galat yang dapat dibaca pembaca layar dan keadaan nonaktif saat sibuk atau pemulihan. Pembatalan pemilih perangkat mempertahankan pilihan yang masih sah. Hapus dan pilih ulang berkas yang sama harus berfungsi. Format JPG, PNG, WebP atau PDF dan batas 4 MB mengikuti aplikasi. Untuk foto, pertahankan pengecilan sebelum pemeriksaan ukuran hasil. Tombol utama aktif sesudah berkas valid dan isian lain sah, mengikuti penjaga alur yang sudah ada. Cegah simpan ganda dan pertahankan pemulihan jika pembayaran tersimpan tetapi respons gagal. Gunakan komponen ini hanya pada dialog pembayaran karyawan untuk P119, termasuk seluruh tab yang membuka dialog yang sama.

## Tidak termasuk

- Tombol Absen #539/#540, menu atau alur Pembayaran Supplier P120 (termasuk pemindahan menu Laporan Pembayaran), dan warna segmen hitam P123.
- Adopsi komponen pemilih berkas pada dialog atau layar lain, perubahan metode transaksi, formula gaji/Freelance, akun atau data Wallet, hak peran, skema, migrasi, perubahan data asli dan Production.

## Skenario gagal sebelum dan lulus sesudah

| Skenario | Sebelum | Sesudah |
| --- | --- | --- |
| Buka Finance, cari menu, dan klik tautan tahap dari Periode gaji | Menu/layar bernama Transfer karyawan | Nama baru tampil di seluruh jalur. URL lama dan parameter tetap sampai ke halaman dan tab yang benar. |
| Buka setiap tab dari menu, tanpa bulan pilihan | TF 1 dan TF 2 memakai bulan lalu | Semua tab memakai bulan berjalan. Pilihan bulan manual dan tautan berparameter tetap berlaku. |
| Bulan sebelumnya berisi dua tagihan gaji belum dibayar dan satu gaji dibayar dengan Wallet gagal | Tidak ada ringkasan tagihan bulan lalu | Banner menunjukkan 2. Tautan membuka daftar bulan sebelumnya dengan filter Belum dibayar. Nol tagihan menyembunyikan banner. |
| Buka tab Freelance dengan baris Rp0 dan baris positif yang siap dibayar | Aksi Rp0 disembunyikan, baris positif memakai Unggah bukti | Pada Owner/Finance, baris Rp0 memperlihatkan Bayar nonaktif dan alasan. Baris positif membuka dialog Bayar. |
| Muat Periode gaji dengan respons data lambat atau ganti bulan | Kartu langkah aktif dapat dirender sebelum ringkasan dan tabel Temuan | Kartu dan tabel untuk bulan terpilih muncul pada keadaan siap yang sama. Galat dan coba ulang tetap berfungsi. |
| Buka dialog Bayar atau Ganti bukti | Input file bawaan tampil | Pilih berkas tampil lengkap dengan nama, hapus, galat dan keadaan nonaktif. Simpan hanya menerima bukti dan isian sah. |

## Cara uji Owner

Pakai Staging dengan data dan berkas sintetis. Siapkan dua tagihan gaji belum dibayar bulan lalu (pisah TF 1 dan TF 2), satu tagihan resmi dibayar dengan Wallet gagal, Freelance Rp0 dan positif, serta satu pembayaran yang sudah punya bukti. Untuk uji tulis gunakan transaksi sintetis dan simulasi Wallet yang tersedia. Jangan kirim pesan keluar atau transaksi nyata.

1. **Owner dan Finance.** Masuk **Head Office → Finance → Pembayaran karyawan**. Cek nama pada menu, daftar hasil pencarian dan judul layar. Buka juga langsung `/head-office/transfer-karyawan/`. Klik **Gaji TF 1**, **Gaji TF 2**, **Freelance**, **Seblak Berkah**, lalu **Kompensasi**. Cek semuanya tetap pada bulan berjalan. Klik pemilih **Bulan periode**, pilih bulan lain lalu ganti tab. Cek bulan pilihan bertahan. Pada tab kosong, lihat keadaan **Belum ada tagihan**.
2. **Owner dan Finance.** Kembali ke bulan berjalan. Cek banner menunjukkan **2 tagihan gaji bulan lalu belum dibayar** meski pencarian atau filter tabel diganti. Klik **Lihat [nama bulan]**. Cek bulan sebelumnya, tab gaji yang berisi tagihan dan filter **Belum dibayar**. Ulangi dengan data tanpa tagihan gaji bulan lalu. Banner tidak muncul.
3. **Owner dan Finance.** Klik **Freelance**. Pada baris Rp0, lihat Bayar redup dengan alasan **Nominal Rp0** dan pastikan klik tidak membuka dialog. Pada baris positif, buka **Aksi → Bayar**. Cek penerima, nominal, Tanggal TF dan Biaya admin. Klik **Pilih berkas**, batalkan pemilih perangkat, lalu coba berkas salah format. Cek pesan dan tombol Bayar nonaktif. Pilih berkas sah, ketuk nama panjang, klik **Hapus berkas**, lalu pilih ulang berkas yang sama. Selesaikan satu pembayaran sintetis. Cek status bayar dan buka **Lihat bukti**. Ulangi pemilihan lewat **Ganti bukti** pada pembayaran yang tercatat.
4. **Owner, Finance, Manager dan HRD.** Buka **Head Office → HRD → Gaji → Periode gaji**. Muat ulang dan ganti bulan. Amati bahwa kartu dan tabel muncul bersama. Pada periode dengan tahap TF aktif, Owner, Finance dan Manager klik **Buka Pembayaran karyawan** dan cek periode/tahap yang dituju. HRD tetap dapat melihat Periode gaji sesuai peran dan tidak mendapat tautan pembayaran yang dibatasi.
5. **Manager dan peran tanpa akses.** Manager buka menu Finance dan URL langsung, cek daftar bisa dibaca serta aksi pembatalan yang berlaku tetap ada. Aksi Bayar dan Ganti bukti tidak tersedia. HRD dan Crew buka URL langsung dan pastikan akses ditolak sesuai penjaga aplikasi. Pengujian server dan akses data dibuktikan terpisah di QA.

## Mockup

**Laptop terang** · judul, daftar pembayaran dan banner bulan lalu.

[![Pembayaran karyawan dan banner bulan lalu](../modul/ui/referensi-mockup/batch-17des/draf/bukti/d-pembayaran-berbanner-laptop-terang.png)](../modul/ui/referensi-mockup/batch-17des/draf/bukti/d-pembayaran-berbanner-laptop-terang.png)

**HP terang** · aksi nonaktif dan alasan pada baris Freelance Rp0.

[![Baris Freelance dengan Nominal Rp0](../modul/ui/referensi-mockup/batch-17des/draf/bukti/d-pembayaran-freelance-hp-terang.png)](../modul/ui/referensi-mockup/batch-17des/draf/bukti/d-pembayaran-freelance-hp-terang.png)

**HP terang** · dialog Bayar dan kontrol Pilih berkas.

[![Dialog Bayar dengan pemilih berkas](../modul/ui/referensi-mockup/batch-17des/draf/bukti/d-pembayaran-dialog-bayar-hp-terang.png)](../modul/ui/referensi-mockup/batch-17des/draf/bukti/d-pembayaran-dialog-bayar-hp-terang.png)

Berkas sumber dan catatan desain: [Pembayaran karyawan](../modul/ui/referensi-mockup/batch-17des/draf/mockup-pembayaran-karyawan.html) · [Catatan Pembayaran karyawan](../modul/ui/referensi-mockup/batch-17des/draf/mockup-pembayaran-karyawan-catatan.md) · [Pilih berkas](../modul/ui/referensi-mockup/batch-17des/draf/komponen-pilih-berkas.html) · [Catatan Pilih berkas](../modul/ui/referensi-mockup/batch-17des/draf/komponen-pilih-berkas-catatan.md).

## Acuan kode dan dampak

Acuan diperiksa di worktree pada `a4501505`, sama dengan `origin/main` yang tersedia pada snapshot brief.

| Pemakai | Acuan | Dampak |
| --- | --- | --- |
| Menu Finance, navigasi, pencarian dan penjaga URL | `apps/web/app/gaya/workspaces.ts:57,61–74,84–92`, `apps/web/app/gaya/navigation.tsx:41,200`, `apps/web/app/gaya/menu-search.tsx:54`, `apps/web/app/_kerangka/workspace-shell.tsx:165`, `apps/web/app/head-office/page.tsx:28`, `apps/web/app/masuk/akses.tsx:24–29`, `apps/web/app/head-office/kompensasi/page.tsx:8` | Nama dan URL perlu dipisahkan. `menuPath` sekarang membentuk URL dari nama. Breadcrumb, pencarian, akses langsung dan pengalihan Kompensasi perlu regresi. |
| Layar pembayaran | `apps/web/app/head-office/transfer-karyawan/page.tsx:51–57,73–74,103–105,145–165,203–225,241–245,277–290` | Default TF memakai bulan sebelumnya saat masuk dan bisa mengulanginya saat ganti tab. Ubah judul, label tabel/toolbar/tab dan aksi. Pertahankan judul tabel **Kompensasi**. |
| Sumber tagihan, status, galat dan izin | `apps/web/app/head-office/transfer-karyawan/data.ts:42–53,56–96,118–126`, `packages/domain/src/hrd/transfer-karyawan.ts:1–15` | `muatTransfer` menggabungkan bacaan pembayaran, gaji, dan Kompensasi. Gunakan tagihan resmi dan status `resmi` untuk hitungan TF, karena indikator tindakan Wallet juga mencakup kegagalan pada pembayaran yang sudah tercatat. Galat pemuatan gaji dapat hadir bersama daftar parsial. Sesuaikan teks galat lama. |
| Dialog Bayar/Ganti bukti | `apps/web/app/head-office/transfer-karyawan/dialog-unggah.tsx:18–30,34–84,96–117`, `apps/web/app/central-kitchen/_bersama/aksi-baris.tsx:10–13,27–64` | Dialog pembayaran aktual memuat input file dan fungsi unggah. Pakai komponen Hub di sini. Tampilkan alasan Rp0 di kolom Aksi tanpa merombak `AksiBaris` untuk semua pemakai. |
| Pratinjau bukti bersama | `apps/web/app/_finance/dialog-bukti.tsx:14–31,34–55`, pemanggil `apps/web/app/head-office/transfer-karyawan/page.tsx:283–284` | Sudah memakai judul umum **Bukti pembayaran**. Ini dialog lihat foto/PDF yang juga dipakai Supplier, tanpa input pemilih dan tanpa teks “Transfer karyawan”. Uji lewat Lihat bukti. |
| Laporan pembayaran Supplier | `apps/web/app/_finance/laporan-pembayaran.tsx:27–38,139–158,195–201` | Laporan Supplier memakai label metode **Transfer** dan `DialogBukti`. Tidak ada teks “Transfer karyawan”. Laporan ini di luar P119. |
| Periode gaji | `apps/web/app/head-office/periode-gaji/page.tsx:14–28`, `apps/web/app/head-office/periode-gaji/periode.tsx:41–50,67–98,124–142,181–185,194–214`, `apps/web/app/_hrd/gaji/data.ts:9–14` | Ganti nama di tabel Temuan, penjelasan TF, tautan dan nama aksesibelnya. Kartu langkah aktif dirender terpisah dari kondisi `data` yang membuka Ringkasan dan Temuan. Sinkronkan pada pemuatan yang sama. |
| Pengaturan Wallet | `apps/web/app/_finance/pengaturan-wallet.tsx:226,233,248,277` | Selaraskan teks kategori jenis karyawan di tabel/jenis filter dan judul akun. Pertahankan ID, aturan Wallet dan visibilitas menu per peran. |
| Basis data dan dokumen | `supabase/migrations/20261220005700_hrd_transfer_karyawan.sql:46–48`, `supabase/tests/p57_transfer_karyawan.test.sql`, `supabase/tests/p58_payslip.test.sql`, `docs/modul/hrd/PRD-M2.md:46,53`, `docs/modul/finance/PRD.md:32,91` | `transfer_karyawan` juga dipakai sebagai pengenal basis data. Pertahankan kontraknya. PRD HRD menjelaskan alur Kompensasi dengan istilah “Tandai Sudah TF”, sedangkan PRD Finance membahas faktur Supplier. Pemeriksaan `docs/modul/*/PRD*.md` tidak menemukan label persis “Transfer karyawan”. |

### Tindak lanjut pemakai input berkas

Inventaris `type="file"` selain dialog P119. Semua berikut masuk catatan tindak lanjut, tanpa adopsi pada P119. Kamera, banyak berkas, impor spreadsheet dan keluaran Supplier perlu dinilai sebagai alur masing-masing.

- Central Kitchen: `apps/web/app/central-kitchen/acuan-produksi/impor.tsx:87`, `bahan-baku/impor.tsx:43`, `faktur-pembelian/foto-nota.tsx:110,121`, `log-produksi/foto-qc.tsx:67`, `stok-terbuang/foto.tsx:86`, `supplier/metode.tsx:118`.
- Head Office: `apps/web/app/head-office/broadcast/page.tsx:122`, `checkpoint/bukti.tsx:54`, `data-karyawan/form-pengajuan.tsx:107`, `maintenance/tampilan.tsx:45`, `pembayaran-supplier/dialog-bayar.tsx:192–193`, `pengaturan-jadwal/omzet.tsx:166`.
- Outlet: `apps/web/app/outlet/pengajuan-saya/formulir.tsx:162`.

## Design System Hub

- Perbarui `docs/panduan/design-system/index.html` (bagian `#transfer-karyawan`, pertahankan jangkar yang sudah dirujuk) dan tautkan contoh komponen **Pilih berkas** dari indeks Hub. Dokumentasikan banner, aksi Bayar dan Rp0, serta keadaan awal/terpilih/galat/nonaktif, label dan fokus untuk pemilih berkas. Ikuti `docs/panduan/design-system/tombol-aksi.html`. Tombol pilih berkas adalah sekunder 36 px, radius 8 px, teks 13 px, ikon 14 px, `shadow-xs`.
- Gunakan footer dialog sesuai Hub dan mockup (Batal tetap langsung), bukan bilah halaman di dalam dialog. Untuk aksi halaman pakai `BilahAksi`/`TombolAksi` sesuai Hub. Bilah menempel di dasar, tindakan sekunder di kiri dan satu tombol utama merah di kanan. Pada HP, kelompok aksi sekunder masuk **Lainnya** sesuai aturan Hub, dengan alur Batal dialog mengikuti mockup dan aturan dialog Hub. Aksi per baris memakai `AksiBaris` dengan pengecualian tampilan langsung untuk Rp0 sesuai mockup.
- Gunakan `TabelCK`/`DaftarInduk` dan pola tabel kartu bersama; `IsiTabelKosong`, `TeksSel`, `ProductFilter`, `Status`, `PilihBulan` dan `PilihTanggal`. Di HP tabel bergeser mendatar, kolom Nama/kolom pertama beku, Status atau padanannya di kolom kedua, Aksi di kanan bila ada, dan teks panjang lengkap saat diketuk. Pagination hanya saat jumlah baris melebihi ukuran halaman terkecil. Satu hasil aksi menghasilkan satu pesan. Rujuk `docs/panduan/desain-kartu-ringkasan.md` untuk pemeriksaan kartu Periode gaji.

## Tes dan bukti wajib

- Perbarui Playwright pada `tests/area.spec.ts`, `tests/p35-menu.spec.ts`, `tests/p101-komponen-gaji.spec.ts`, `tests/p102-wallet-menu.spec.ts`, `tests/p54-periode-gaji.spec.ts`, `tests/p57-transfer-karyawan.spec.ts`, `tests/p88-pagination.spec.ts` dan `tests/p89-matriks-bulan.spec.ts` untuk label, nama aksesibel, rute dan parameter yang relevan. `tests/p40-kompensasi-wallet.spec.ts:82–84` juga memakai aksi/judul **Unggah bukti** dan input file. Perbarui kontrak tampilannya. Tinjau deskripsi vitest `packages/domain/src/hrd/transfer-karyawan.test.ts:4` dan pertahankan pengujian aturan bisnisnya. Cek kembali hasil pencarian saat implementasi selesai.
- Tambah regresi di `tests/p57-transfer-karyawan.spec.ts` untuk lima tab, perpindahan tab tanpa dan dengan bulan pilihan, tautan bulan/tahap, pergantian tahun, banner positif/nol/galat dan filter, perbedaan status bayar dan Wallet, Freelance Rp0 nonaktif, pemilih berkas dan Bayar/Ganti bukti. Uji berkas sah, salah format, PDF melebihi batas, foto dengan ukuran hasil pengecilan, hapus/pilih ulang, batal, fokus, keadaan sibuk, dan kegagalan yang bisa dicoba ulang. Gunakan `tests/p54-periode-gaji.spec.ts` untuk regresi respons tertunda dan ganti bulan dengan bukti tidak ada keadaan kartu sudah tampil sementara tabel menunggu. Uji skenario yang gagal padanan sebelum dan lulus sesudah perbaikan.
- Uji menu, URL langsung, tombol, fungsi server dan akses data sesuai peran. Owner sebagai superadmin harus dapat membaca, mencatat/mengganti bukti dan membatalkan sesuai keadaan transaksi. Finance dapat membaca dan mencatat, Manager dapat membaca dan membatalkan, sedangkan peran lain tetap terbatas. Gunakan cakupan pgTAP P57 dan P58 untuk kontrak server/data yang sudah ada. Tidak ada migrasi yang direncanakan.
- Lampirkan tangkapan layar aplikasi laptop 1280×720 dan HP 360×800, tema terang dan gelap, per layar/peran yang terdampak. Cakup menu dan breadcrumb, semua tab yang relevan, banner ada/tidak, Rp0, dialog Bayar/Ganti bukti dan pemilih berkas (kosong, terpilih, galat, sibuk), Periode gaji serta label/filter Wallet. Cek dialog di HP pendek 360×520, keyboard/fokus dan akses ke tombol setelah gulir. Untuk tabel terdampak, buktikan pagination pada ambang, ambang+1 dan data panjang, termasuk halaman terakhir dan jarak bawah 16 px. Bandingkan bagian demi bagian dengan mockup dan Hub pada kedua tema. Pisahkan emulasi dari uji HP asli Owner.
- Catat implementasi, keputusan teknis dan tindak lanjut di `docs/modul/finance/DEV-P119.md`. Catat perintah, data uji sintetis, hasil/skema peran, bukti visual, perbedaan dan batas pengujian di `docs/modul/finance/QA-P119.md`. Lampirkan CI hijau untuk SHA cabang yang diajukan.

## Aturan setelah di-Lock

- Gunakan data uji sintetis. Jangan sertakan data pribadi, alamat email, kunci atau isi `.env` pada berkas, tangkapan dan log. Jangan menyentuh Production atau melakukan aksi eksternal nyata saat pengujian.
- Sebelum commit, periksa identitas author dan committer publik proyek (`noreply`) di worktree secara privat. Periksa kembali metadata commit sebelum push. Agent hanya commit dan push cabang tugas. Gabung dan rilis mengikuti gerbang Orchestrator.

## Temuan penulis brief

- Mockup merapikan urutan Finance dan memindahkan Laporan Pembayaran ke Pembayaran Supplier. Bukti gambar menunjukkan rancangan itu sebagai konteks. P119 mempertahankan susunan selain rename karena perubahan Supplier masuk P120. Warna segmen hitam pada mockup juga menunggu P123.
- Mockup pemilih berkas mengecek ukuran berkas asli. Aplikasi saat ini mengecilkan foto sebelum memeriksa batas ukuran hasil. Ikuti tampilan mockup dan pertahankan urutan validasi aplikasi agar foto yang sebelumnya sah tetap dapat dipakai.
- Cuplikan Periode gaji pada mockup memberi konteks tautan. Kode menunjukkan kondisi render yang terpisah untuk kartu langkah aktif dan Ringkasan/Temuan. Konfirmasi perilaku selama respons lambat melalui regresi layar. Brief ini memeriksa kode dan mockup, sedangkan bukti runtime aplikasi menjadi bagian DEV/QA P119.

## Batas kerja bersama

Ikuti `AGENTS.md`. Jangan sunting brief, PRD, aturan proyek atau STATUS. Laporkan koreksi dokumen tersebut di DEV kepada Orchestrator. Jangan menimpa perubahan tugas lain saat menyelaraskan cabang. Gunakan data sintetis lokal tanpa aksi eksternal nyata. Laporkan nomor CI final dengan SHA lewat laporan akhir, tanpa membuat commit baru hanya untuk mencatat CI.
Untuk tabel terdampak termasuk kartu terbuka, ukur kontrol dan wadah pemotong sebelum klik otomatis, setelah gulir mentok, ganti ukuran dan halaman terakhir. Gunakan ambang, ambang+1 dan data panjang; cek ruang bawah 16 px. Catat terpotong saat awal dan tidak terjangkau secara terpisah.
