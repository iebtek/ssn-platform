# P50 · M4 Pengaturan jadwal dan kebutuhan orang (cabang `codex/p50`)

**Tujuan:** HRD dapat memelihara aturan kerja dan menghitung kebutuhan orang dari omzet yang tervalidasi, sehingga perubahan punya sumber yang jelas untuk Jadwal, Absensi, dan Gaji.

Baca: `docs/brief/P46-P60-aturan-bersama.md`, antrean paket 5, mockup M4 final, keputusan review M4, `temuan-jadwal-apps-script.md`, `peta-migrasi.md` K20, `docs/modul/hrd/rumus-sheet/rumus-master-hr.txt` (Tangga, Majoo_Omzet, Analisis_Tim), dan `SN-Sistem/src/config/Spec Jadwal.js` dan `SN-Sistem/src/import/Import.js`.

## Butir (satu commit per butir)
1. **Domain + tes:** kebutuhan per Outlet dari rata-rata Sen–Min satu bulan penuh sebelum bulan target; singkirkan omzet 0, Abaikan dan tanggal merah. CK dikecualikan. Tangga awal Rp juta: <1,7 = 3; mulai 1,7 = 4, 2,4 = 5, 3,2 = 6, 4,0 = 7, 4,9 = 8, 5,9 tetap 8, ≥7,1 = 9. Untuk tanggal merah gunakan acuan omzet ×1,3 melalui tangga (17–21); uji batas, bulan kosong, dan pergantian tahun. Sepakati dengan PM bila data Sheet memakai dasar pengali berbeda.
2. **Database + RLS + RPC:** pengaturan efektif yang bisa diaudit untuk denda dan tangga/saklar, omzet harian per Outlet, status Abaikan dan tanggal merah (sumber Google atau HRD). Validasi server, uji peran, transaksi simpan kelompok pengaturan dan impor ulang tanpa data ganda. P46 memiliki tabel, nilai awal dan kontrak baca jam kerja; sepakati cara RPC edit P50 sebelum integrasi, jangan membuat tabel jam kedua. P49/P47/P53 membaca data efektif yang sama.
3. **`jadwal-atur`, `jadwal-atur-jam`, `jadwal-atur-jam-ck`** (ronde 4 no. 6, 76, 101, 106): enam tab garis bawah dengan satu tabel aktif. Jam kerja per Outlet memuat masuk/pulang, toleransi, batas pulang cepat dan lembur; ikon Ubah membuka dialog. Pilihan Per hari (nominal tetap) / Per jam (dihitung per menit), satuan nominal mengikuti pilihan, termasuk CK Rp6.500/jam dan batas pulang cepat 0.
4. **`jadwal-atur-denda`, `jadwal-atur-ubah`** (ronde 4 no. 6, ronde 12): Rp5.000 untuk 6–20 menit, Rp25.000 di atas 20 menit, seluruh denda bulan ×2 jika lebih dari 5 kali. Ubah di tabel dan Batal mengembalikan angka; P47/P53 memakai pengaturan, UI tidak menghitung denda gaji sendiri.
5. **`jadwal-atur-orang`, `jadwal-atur-ubah-orang`** (18, 21, 103): tangga global dapat diedit/tambah/hapus baris, pengali tanggal merah, saklar peringatan. Validasi urutan dan ambang ganda sesuai domain; cek Kasir mati sesuai keputusan ronde 2 no. 3.
6. **`jadwal-atur-omzet`, `jadwal-atur-butuh`** (17–20, 69): unggah beberapa Detail Penjualan Majoo `.xlsx`, satu file per Outlet. Hitung Total Penjualan sekali per No Transaksi di Outlet bersangkutan lalu jumlah per tanggal; pratinjau jumlah transaksi/total vs ringkasan file, tampilkan beda dan laporkan format tidak cocok sebelum simpan. Butuh per hari menampilkan Sen–Min; tanpa CK dan tanpa angka rekaan untuk Outlet tanpa data acuan.
7. **`jadwal-atur-merah`** (25, 62, 106): pilih bulan di bilah atas tab, hanya saat tab aktif. Sinkron otomatis bulanan dari kalender Google Hari Libur di Indonesia, tampilkan sumber dan beri HRD tambah/hapus tanggal khusus. Maks 10/bulan. Keputusan 125: tambahan manual HRD didahulukan, sisa kuota diisi dari sinkron; sinkron ulang tidak menimpa tambahan maupun penghapusan manual.

## Bergantung
- P46 memakai kontrak jam kerja yang sama dan membuat tabel/nilai awal; P50 dapat mengerjakan tab lain paralel. P47 memiliki fungsi aturan jam; P49 membaca hasil kebutuhan/tanggal merah dan saklar. Untuk pembuktian format Majoo dan angka PROD, gunakan contoh yang disamarkan atau data fiktif yang disetujui PM.

## Wilayah berkas
`apps/web/app/head-office/pengaturan-jadwal/**`, `apps/web/app/gaya/workspaces.ts` hanya Pengaturan jadwal, domain kebutuhan/impor/validasi pengaturan, migrasi rentang P50, pekerjaan sinkron khusus P50, tipe DB, tes dan DEV/QA P50.

## Selesai bila
- Impor berulang tidak menggandakan omzet, transaksi dengan banyak baris dihitung sekali, angka pratinjau bisa direkonsiliasi, dan bulan/Outlet tanpa data ditampilkan dengan jelas. Uji perubahan jam CK, validasi minimal/maksimal serta izin ubah, dan sinkron tanggal merah tanpa menghapus tanggal khusus HRD.
- Tabel bersama, pagination bersyarat, satu pesan per aksi, tabel HP geser dengan kolom identitas beku; ikuti panduan kartu ringkasan bila ada ringkasan.

## Cara uji Owner
Di laptop sebagai HRD, buka Pengaturan jadwal. Ubah jam CK dan cek satuan lembur, coba Batal pada denda, lalu unggah dua berkas Majoo fiktif dan cocokkan pratinjau. Di HP, pindah ke Butuh per hari dan Tanggal merah, pilih bulan dan coba tambah/hapus tanggal khusus.
