# P88 · Revisi uji Alur 3 — absensi, akses Owner dan pagination

**Tujuan:** Owner dapat memeriksa absen dan menyelesaikan keputusan operasional dengan identitas sendiri, tanpa denda atribut yang belum berlaku atau kontrol tabel yang terpotong.

**Status:** Locked oleh Owner 14 Des 2026 · BUG-38 sampai BUG-44. Satu agent, `codex/p88`, satu commit per BUG, satu paket uji dan penggabungan ke Staging. Bukan izin Prod. Acuan audit awal `7dc9bf72`. Jangan masukkan desain Alur 1 Putaran 1 (termasuk #423) atau perubahan P86 yang masih ditinjau.

## Cara uji Owner

1. Di Staging sebagai Owner, buka Periksa foto. Bandingkan warna filter dengan baris, cek pilihan tunggal dan massal pada data uji yang boleh diputus. Uji alasan kosong dan Batal. Pastikan data yang sudah terkunci tidak berubah. Cek jejak keputusan pada contoh yang memang disediakan untuk pengujian.
2. Buka Rekap absen, pilih bulan, lihat rincian. Bandingkan angka dengan baris harian. Libur tetap ada di tabel. Cek pilihan 2024 hingga bulan berjalan. Periksa aksi keabsahan dan Freelance tanpa mengubah data yang tidak ditujukan untuk uji.
3. Di Pengaturan gaji, foto dan rekap periode terbuka pastikan tidak ada fitur atau denda atribut. Cocokkan contoh lama yang sudah ditutup dengan bukti sebelum revisi. Jangan tutup periode, transfer, bayar atau kirim pesan.
4. Coba daftar panjang di laptop pendek dan HP: kontrol halaman utuh, ukuran bisa diganti, bisa ke akhir dan kembali; buka tab dan kartu berisi tabel. Bila data uji kurang, tandai belum diuji, jangan mengisi ulang data contoh.

## Mockup

Detail Rekap Absen disetujui. Klik gambar untuk memperbesar. Contoh 10 hari bukan bukti pengujian pagination.

| Laptop | HP |
|---|---|
| [![Rincian laptop](../modul/hrd/referensi-mockup/p88/rincian-1280.png)](../modul/hrd/referensi-mockup/p88/rincian-1280.png) | [![Rincian HP](../modul/hrd/referensi-mockup/p88/rincian-360.png)](../modul/hrd/referensi-mockup/p88/rincian-360.png) |

## Tangkapan

Lampiran Owner #408, #409, #410, #412, #413, #414 tetap di luar repo publik. Tidak ada izin distribusi lampiran tersebut. Jangan menyalin sumber atau hasil samaran. Gambar di atas berasal dari mockup data sintetis, bukan tangkapan Owner.

## Lingkup dan bukti selesai

1. [BUG-38](bug/BUG-38-aksi-periksa-foto.md) · Aksi Periksa foto. Owner dan HRD dapat melihat pilihan dan memutus tunggal/massal yang sah di tabel dan dialog. Cocokkan layar dan `hrd_p48_putus_foto`. Cek campuran terkunci dan terbuka, alasan, pengiriman ganda dan data berubah sejak dibuka. Jejak mencatat pelaku sebenarnya.
2. [BUG-39](bug/BUG-39-tunda-atribut.md) · Hilangkan pemeriksaan, pilihan, filter, indikator dan pengaturan atribut dari alur aktif di semua modul termasuk Crew. Untuk periode terbuka, abaikan kejadian termasuk data lama dalam perhitungan yang masih dapat berubah. Tolak/abaikan payload atribut baru tanpa menimpa riwayat lama. Audit juga rekap, tarif, rincian, slip, ekspor dan hitung ulang di server. Jangan menghapus kolom/jejak, mengubah snapshot, slip resmi lama, TF yang sudah dibekukan atau nilai periode tertutup. Denda telat dan aturan lain tetap. Uji nilai lama nonnol, ambang ganda dan kombinasi denda telat; buktikan kesamaan historis sebelum/sesudah. Kebijakan baru di backlog.
3. [BUG-40](bug/BUG-40-status-foto.md) · Satu pemetaan bersama untuk filter dan baris: Menunggu HRD kuning, Selesai · OK hijau, Ditolak merah, ikon dan label. Jangan mengubah Perlu dicek atau seluruh status lain menjadi warna yang sama. Selaraskan contoh dan teks Hub yang masih menyebut Menunggu HRD ungu.
4. [BUG-41](bug/BUG-41-akses-owner.md) · Audit aplikasi lintas modul, perbaiki hambatan peran Owner untuk keputusan hari di daftar/rincian (`hrd_p48_putus_hari`), putusan dan isi pulang Freelance, Tunjangan/Penyesuaian serta koreksi alpa Seblak Berkah. Hak Owner selaku superadmin berlaku di aplikasi, bukan akses infrastruktur. Periksa juga kasus di bawah. Jangan mengubah fungsi pemeriksa secara global. Tidak memberi hak baru untuk peran lain, tidak membuat akun, mengubah peran atau melewati status, alasan, batas periode dan jejak audit.
5. [BUG-42](bug/BUG-42-ringkasan-rekap.md) · Ringkasan satu kartu persis mockup. Hadir mencakup Telat, tepat waktu = hadir − telat. Tampilkan jumlah telat dan menit, Alpa, Izin, Sakit, Total jam. Libur hanya keluar dari ringkasan. Jaga tabel harian, tab, filter, hitungan periode, kondisi kosong/memuat dan pembagi nol.
6. [BUG-43](bug/BUG-43-bulan-rekap.md) · Satu `PilihBulan` bersama pada Rekap, tanpa tahun ganda. 12 tombol 3×4, Januari 2024 sampai bulan berjalan WIB; jembatani format YYYY-MM dan YYYY-MM-01, jaga URL dan navigasi kembali. Uji Desember 2026 ke Januari 2027 WIB, pilihan masa depan nonaktif. Jangan membatasi opsi menu lain. Penyeragaman pemakai lain masuk Putaran 1.
7. [BUG-44](bug/BUG-44-pagination-lintas-menu.md) · Koreksi tata letak bersama dengan ruang nyata untuk navigasi halaman, bukan menambal satu layar. Pada daftar utama, tampilkan kontrol utuh saat dibuka dengan mengatur ruang tabel. Pada halaman panjang wajar, jangan putus satu bilah di tepi, sediakan gulir yang menjangkau seluruh kontrol dan jarak bawah 16 px. Pertahankan kepala, kolom beku, fokus dan semua aksi. Jangan menyembunyikan baris atau mengurangi pilihan untuk membuat tes lulus.

### Hasil audit akses awal dan batas implementasi

- Pemeriksaan statis, bukan uji akun. Periksa foto, hari absen dan Freelance bisa dibaca Owner tetapi keputusan dibatasi HRD pada UI dan RPC. Simpan tunjangan dan koreksi alpa juga dibatasi. Sebaliknya Verifikasi pengajuan sudah mengizinkan Owner (`hrd_m2_putuskan`). Jangan menyatakan seluruh Seblak Berkah atau seluruh Finance terblokir.
- Periksa juga Maintenance (tugas lapangan), Logistik (catat CheckPoint dan lapor Ambil barang), CK (pengambilan faktur terkait pembuat), Crew (absen, pengajuan, bukti, data pribadi). Buat matriks semua menu/peran, akses langsung, tombol, RPC, kebijakan baris dan penyimpanan privat. Pisahkan pemeriksaan peran dari syarat identitas, lokasi, perangkat, bukti dan kepemilikan. Untuk kasus terikat pelaku: audit dan laporkan saja bila belum ada jalur administratif yang disetujui. Jangan menyamar, memindahkan kepemilikan atau memalsukan aksi. Laporkan kekurangan tersisa, jangan klaim seluruh akses telah selesai.
- Uji lokal dengan peran sintetis positif dan negatif melalui layar dan server langsung; pastikan identitas aktual tercatat, tidak selalu diberi label HRD. Tidak mengoperasikan akun Owner.

### Bukti pagination dan antarmuka

- Inventaris seluruh pemakai termasuk tab, rincian, dialog, Finance, tabel tertanam dan kartu terbuka. Ulangi 25/26/117 atau ambang komponen dan bulan penuh yang valid, tiap layar serta peran relevan di 1280×720 dan 360×800. Sebelum klik/auto-scroll ukur tiap tombol dan pemilih terhadap viewport dan semua wadah pemotong; ulang sesudah gulir mentok, ubah ukuran, halaman akhir dan kembali. Bedakan sebagian terpotong, sepenuhnya di bawah layar, tak terjangkau dan tidak berlaku. Bukti tangkapan dan angka per kasus, bukan `scrollHeight`, `toBeVisible` atau jumlah rute. Tes otomatis gagal sebelum perbaikan dan lulus sesudahnya. Kasus tidak bisa diuji diberi alasan.
- `TabelCK`/`DaftarInduk` dan `Pagination` bersama; hanya tampil di atas ukuran terkecil. HP tabel horizontal termasuk rincian dan kartu terbuka, pertama beku, Status kedua bila ada, Aksi kanan, teks panjang satu baris dan lengkap saat diketuk. Satu hasil aksi satu pesan. Cek `docs/panduan/design-system/index.html`, `docs/panduan/desain-kartu-ringkasan.md`, contoh visual `docs/panduan/referensi-kartu/desain-kartu-ringkasan.html`. Perbarui Hub untuk perubahan di tugas ini. Tema aktual dari `packages/ui/src/theme.css` dan komponen aktif, bukan palet HTML lama. Bandingkan tangkapan terang/gelap HP/laptop berdampingan.

## Penyerahan

Migrasi baru terurut setelah `20261221008601` dan seluruh migrasi terkini. Koordinasikan urutan gabung dengan P86. Uji instalasi bersih dan peningkatan data lama, pgTAP, unit domain, tipe, lint, build, browser, regresi akses/gaji dan pagination. Tulis `docs/modul/hrd/DEV-P88.md` dan `QA-P88.md` (BUG → commit, bukti, status lulus/gagal/belum diuji, sisa). Data sintetis saja, tanpa identitas asli, kredensial atau gambar sumber. Tidak terhubung ke Staging/Prod, Wallet, pemberitahuan atau layanan pesan; jangan jalankan workflow data contoh. Push cabang setelah uji gabungan; CI hijau, tinjauan Orchestrator dan peninjau kedua pada revisi akhir sebelum gabung.
