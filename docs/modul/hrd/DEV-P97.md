# DEV P97 · Akses Crew dan Lapor kerusakan

## Butir 1 · Keputusan Orchestrator

Kedua keputusan dapat dibalik Owner.

- Q7 berlaku untuk Absen, Riwayat absen, dan Jadwal. Owner selalu melihat menu. Owner tanpa tautan melihat pesan “Akun ini belum tertaut ke data karyawan”. Manager dan HRD melihat Absensi dan Pengajuan bila tertaut. Akun yang baru mendapat akses mencatat absennya sendiri, dengan syarat outlet dan periode yang sudah berlaku. Jadwal untuk pengelola tertaut berisi baris jadwalnya sendiri di outlet yang terkait. Jadwal yang belum terbit tetap kosong.
- PRD M2 mendapat catatan bahwa Owner, Manager, dan HRD tertaut dapat melihat serta membuat Perizinan dan Banding sendiri. Daftar pribadi memakai lingkup eksplisit. Hak Kompensasi, batas Banding, bukti, dan alur persetujuan tetap mengikuti aturan yang berlaku.
- Temuan persetujuan diri sendiri. Server sebelumnya hanya memeriksa peran, status, dan aturan pengajuan. Setelah akses pengajuan pribadi diperluas, peran pemeriksa bisa menyetujui pengajuannya sendiri. RPC kini menolak persetujuan jika pengajuan terkait data karyawan milik akun pemeriksa atau jejak pengajuan mencatat akun itu sebagai pelaku. Sesudah peninjauan kedua, server juga menolak Manager yang mencoba menolak pengajuan sendiri. Pemeriksaan periode dan penanganan pengajuan orang lain mengikuti alur sebelumnya.

## Sapu akses Owner di Crew

| Menu | Sidebar, pencarian, dan tautan | Tombol, RPC, dan hak data |
|---|---|---|
| Absen | Menu bersumber dari `areaPeran`. Tautan membuka pesan untuk Owner tanpa tautan. | Absen masuk/pulang memakai karyawan tertaut dan akun sesi. Daftar wakil kosong untuk pengelola, server menolak absen atas nama orang lain. Kebijakan unggah foto memeriksa akun dan folder miliknya. |
| Riwayat absen | Tautan dan menu aktif melalui penjaga Crew. | RPC menurunkan identitas dari sesi. Banding dari baris tetap memakai tanggal terpilih dan aturan periode. |
| Jadwal | Tautan dan menu tersedia tanpa bergantung pada jadwal terbit. | RPC memakai karyawan yang tertaut. Jadwal milik sendiri mengikuti outlet asal atau roster efektif yang memasukkan karyawan itu. |
| Panduan | Grup terlihat untuk Owner. | Baca dan konfirmasi lewat akses komunikasi yang sudah berlaku. |
| Pengajuan saya, Perizinan, Banding | Tautan dan pencarian memakai grup Pengajuan. | Daftar pribadi dan formulir memakai karyawan dari sesi. Foto pribadi memakai kebijakan penyimpanan dan akun pengunggah. Tidak ada aksi massal di daftar Crew. Putusan individual tetap melalui fungsi verifikasi. |
| Kompensasi | Tetap mengikuti penanda `bolehKompensasi`. | Aturan Crew SPV/Wakil SPV dan pemilihan outlet tetap berlaku. |
| Lapor kerusakan | Owner dan Crew sesuai hak sebelumnya. | Detail per baris, laporan lewat fungsi P91, unggah memakai folder akun dan akses outlet di server. Tidak ada aksi massal. |
| Data diri dan Payslip saya | Menu terbuka untuk Owner dengan pesan ketika belum tertaut. | Data diri, permintaan perubahan, dan unduh payslip memakai identitas sesi. |

Freelance adalah tautan pendukung Crew yang memiliki penjaga peran tersendiri. Migrasi ini memakai pemeriksaan Absen yang terpisah dari fungsi yang juga dipakai Freelance, sehingga hak Freelance tetap sama.

## Butir 2 · Lapor kerusakan

- Acuan kepala halaman dari Crew › Freelance dan acuan bilah filter, tabel, serta pagination dari Supplier. Popup mengikuti struktur \`dialog-keputusan.ts\` yang dipakai Setujui pengajuan. Keadaan kosong memakai \`IsiTabelKosong\` yang dipanggil \`TabelCK\`.
- Owner mulai dari outlet aktif pertama seperti mockup. Filter memilih satu outlet, dan outlet itu menjadi pilihan awal popup. Perubahan outlet di popup baru berpindah ke filter setelah laporan tersimpan. Crew melihat satu pilihan dengan nama outlet sesi dari hrd_outlet, sesuai penyajian nama di mockup. ID dipakai sebagai cadangan bila nama belum tersedia. Form Crew tetap memakai outlet yang dipilih server, tanpa menambah isian yang bisa diedit.
- Tampilan laporan menggunakan token tema dan status laporan yang sudah aktif. Detail tetap memakai halaman baca saja dan tautan kembali.

## Perbaikan hasil CI 49642940224

- P88 Payslip saya. Akun Owner bawaan tes tidak tertaut, sehingga halaman menampilkan pesan penautan sebelum meminta data payslip. Tes kini memberi respons hrd_team_outlet bernilai benar untuk skenario Owner dengan payslip sintetis. Seluruh asersi pagination tetap dijalankan. Skenario P97 terpisah masih memeriksa pesan Owner tanpa tautan.
- P51 Jadwal dan Freelance. Matriks lama tidak memasukkan Jadwal Crew untuk Owner, Manager, dan HRD yang sudah mendapat akses menurut Q7. Matriks sekarang memeriksa ketiga peran dengan dan tanpa tautan. Setelah ekspektasi Jadwal diperbarui, tes membuktikan bahwa membuka grup Absensi juga ikut mengizinkan URL Freelance. Penjaga rute sekarang memeriksa peran Crew secara terpisah. Tes browser mencoba URL Freelance langsung sebagai Owner dan Manager tertaut serta memeriksa penolakan.
- Log WebKit juga mencatat timeout pada pengiriman antrean Checkpoint dan satu skenario ganti akun yang lulus saat dicoba ulang oleh CI. Kedua skenario lulus pada pengulangan lokal dengan Chromium dan WebKit. Belum ada bukti bahwa timeout di CI terkait akses P97.

## Perbaikan hasil CI 49650091226

Satu tes gagal pada WebKit 3/3, yaitu pengiriman Checkpoint baru saat antrean lama tertahan. Fixture menulis ke IndexedDB dengan asumsi aplikasi sudah membuat tabel antrean. Jika fixture membuka penyimpanan kosong lebih dulu, IndexedDB membuat database tanpa tabel, panggilan transaksi melempar galat, dan tes menunggu hingga timeout. Dengan memaksa urutan tersebut, WebKit lokal menunjukkan timeout yang sama. Fixture kini membuat tabel beserta indeks jika membuka penyimpanan baru dan meneruskan galat transaksi. Tes menyiapkan antrean lama sebelum halaman Checkpoint dibuka, lalu menunggu konfirmasi pengiriman lama sebelum mengirim catatan baru. Seluruh pemeriksaan isi, pengiriman, dan dialog tetap berjalan.

## Keputusan Owner · keadaan kosong Absensi

Absen, Riwayat absen, dan Jadwal untuk akun Kantor Pusat memakai Card dan IsiTabelKosong yang sudah ada, dengan isi di tengah kartu. Absen memiliki tautan ke Pengajuan saya. Untuk akun tanpa tautan karyawan, kartu Absen hanya berisi ilustrasi dan judul. Komponen bersama dan aturan Design System tetap sama. Menu Absensi dan pemeriksaan akses server tetap berlaku seperti sebelumnya.

## Sinkronisasi tes P99 setelah gabung

CI main #49668373692 menguji P97 bersama P99. Tes Payslip saya menggunakan sesi Owner tanpa tautan, sehingga halaman berhenti di pesan penautan sebelum meminta daftar slip. Fixture P99 kini mensimulasikan Owner tertaut melalui `hrd_team_outlet`. Tes P97 tetap memeriksa Owner tanpa tautan.

Pada Lapor kerusakan, tes P99 masih mencari combobox Outlet dari formulir lama. P97 sudah menyediakan tombol Filter Outlet di tabel. Fixture kini menyediakan dua outlet dan menempatkan laporan di outlet kedua, sehingga tes menegaskan perpindahan outlet sebelum memeriksa keadaan kosong, pencarian, dan pagination. Kode aplikasi tetap sama.

## Sisa untuk PM

Tinjauan ini berfokus pada ruang kerja Crew. Belum ada temuan di luar Crew yang cukup terverifikasi untuk diusulkan sebagai kartu BUG baru.

Usulan tindak lanjut peninjauan P97. Pemberitahuan Pengajuan baru juga dikirim ke peran si pengaju. Tinjau penerima pemberitahuan pada tugas terpisah.
