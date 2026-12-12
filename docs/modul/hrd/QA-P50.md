# QA P50 · Pengaturan jadwal

## Hasil di Supabase dan browser lokal jalur 2

| Kriteria | Hasil dan bukti |
|---|---|
| Ambang, bulan kosong, dan pergantian tahun | Lulus. Tes domain menguji semua ambang termasuk Rp5,9 juta, acuan Desember untuk Januari, tanggal yang dikeluarkan, faktor sebelum tangga, dan CK. |
| Pengaturan disimpan sebagai satu kelompok dengan audit dan akses peran | Lulus. Dua berkas pgTAP memberi 41 cek, termasuk dua jadwal Google yang aktif di database `postgres`. SQL memeriksa versi tanggal lampau, penolakan revisi usang, validasi batas, perlindungan tabel, dan akses RPC. Playwright juga membuka data nyata jalur lokal sebagai Manager baca saja pada tab selain Jam Kerja. |
| Berkas Majoo dengan transaksi berulang, selisih, dan impor ulang | Lulus. Tes domain dan alur Excel fiktif menguji nomor transaksi berulang, selisih ringkasan dan format rusak. SQL menguji impor yang sama dua kali serta pembatalan satu kelompok saat satu berkas gagal. Abaikan tetap berlaku pada semua Outlet untuk tanggal yang sama. |
| Tidak ada data acuan | Lulus. Hari tanpa sampel tampil sebagai garis panjang. Outlet tanpa sampel mendapat status Belum ada data omzet dan CK di luar daftar. |
| Sinkron dan perubahan HRD | Lulus lokal. Umpan Google merespons HTTP 200 dan 26 tanggal tersimpan pada rentang uji. Pemicu dan penerima dijalankan manual dan dua jadwal tercatat. Tes SQL mengecek tambahan HRD mendapat kuota lebih dulu, tanggal yang dihapus tetap hilang saat sinkron ulang, dan sumber gagal menjaga hasil terakhir. |
| Jam Kerja dan perubahan satuan CK | SQL lulus 26 cek. Nilai awal CK Rp6.500/jam dan batas pulang cepat 0 berasal dari P46. HRD dapat menyimpan hari mendatang, Owner dapat mengatur Outlet baru hari ini, Manager dapat membuat dan merevisi versi, dan Crew ditolak dari layar pengaturan. Pembaca Absensi mempertahankan aturan lama sebelum tanggal berlaku, lalu membaca versi yang baru. Audit merekam perubahan tanggal yang sama dan pengulangan simpan tanpa duplikat. |

## Hasil perintah dan tangkapan

- `pnpm typecheck`, `pnpm lint`, `pnpm test`, dan build lewat `SSN_JALUR=2 pnpm jalur build` lulus. Lint memberi dua peringatan lama pada berkas mockup. Vitest lulus 358 tes dengan 2 dilewati. Pelacak cakupan domain mencatat 90,01% baris.
- `pnpm test:e2e:cepat tests/p50-pengaturan-jadwal.spec.ts` lulus 4 tes di Chromium 360. Matriks lokal lulus 12 skenario P50 dan dua pemeriksaan keseragaman daftar CK. Pemeriksaan CK untuk WebKit dilewati sesuai spec yang hanya memeriksa Chromium.
- Pengaturan jadwal dan Supplier dibuka berdampingan pada 360 dan 1280 px. Tepi kiri judul, bilah, dan tabel cocok dalam 2 px. Pengaturan jadwal menempatkan tab di antara bilah dan tabel. Pagination tersembunyi pada data tanggal merah yang pendek. Di 360 px, kolom Outlet tetap beku saat tabel Butuh digeser, tabel tetap di dalam layar, dan sel Denda tampil utuh di samping aksi.
- Dua belas keadaan layar pada dua lebar dengan tema terang tersimpan di [qa-screenshot/p50](qa-screenshot/p50/). Tangkapan bersumber dari data fiktif.

## Integrasi Jam Kerja

- Tiga berkas pgTAP P50 dan regresi Absensi P46 lulus 97 cek. Tes Faktur bersamaan dan Wallet tiruan lulus pada klon database yang memutar ulang migrasi P50 dengan nomor baru.
- Chromium 360 lulus 6 tes cepat. Chromium 360, Chromium 1280, dan WebKit 360 lulus 18 skenario P50. Tes memeriksa formulir CK, perubahan satuan dan tanggal, penolakan tanggal mundur, pembatalan perubahan, dan pembacaan data lokal oleh Manager.
- Tangkapan baru **jam-kerja**, **jam-kerja-outlet**, dan **jam-kerja-ck** disimpan dalam tema terang pada 360 dan 1280 px.

## Keputusan akses Owner 12 Des

Uji khusus perubahan ini lulus di jalur 2. Ada 67 cek SQL, 6 tes unit, dan 18 skenario Playwright di Chromium 360, Chromium 1280, serta WebKit 360.

- Owner, HRD, dan Manager boleh mengubah Jam Kerja. Tes Playwright dengan sesi Manager membuka editor CK, mengubah nominal, dan melihat tombol Simpan aktif. Tes SQL membuktikan penyimpanan dan revisi oleh Manager serta RLS pada tabel jam dan audit.
- Manager tetap baca saja pada tab lain. Tes SQL menolak simpan denda, tangga dan saklar, impor Majoo, perubahan Abaikan, dan perubahan tanggal merah. Playwright memeriksa kontrol ubah, saklar, impor, dan tambah tanggal.
- Versi baru dapat disimpan tanpa kunci revisi. Perubahan pada versi yang sudah ada tetap memerlukan revisi yang cocok.

## Cara uji sebagai HRD

1. Buka **Head Office › HRD › Pengaturan jadwal**. Pada **Jam kerja**, pilih ikon Ubah di CK. Periksa Rp6.500/jam dan batas pulang cepat 0. Ganti pilihan Per hari untuk memeriksa satuan isian. Pilih tanggal mendatang, isi alasan uji, dan simpan. Pastikan versi itu berstatus Terjadwal, sementara aturan hari ini tetap Aktif. Coba tanggal kemarin dan pastikan Simpan dinonaktifkan.
2. Pada **Denda telat**, pilih ikon Ubah dan ganti nominal. Pilih **Batal › Buang**. Pastikan nominal lama kembali.
3. Pada **Kebutuhan orang**, buka Ubah, masukkan ambang yang sama dengan baris sebelumnya, lalu pilih **Simpan**. Periksa pesan validasi. Coba ubah saklar dan simpan dengan ambang yang sah.
4. Pada **Omzet Majoo**, pilih dua berkas Excel fiktif untuk dua Outlet. Cocokkan kolom hitung dan file, simpan, lalu unggah berkas yang sama. Pastikan rincian tanggal tidak ganda dan tanda **Abaikan** masih berlaku.
5. Di HP, buka **Butuh per hari** dan geser tabel ke kanan. Nama Outlet tetap di tempat. Buka **Tanggal merah**, pilih bulan, tambahkan tanggal uji, periksa sumber **HRD**, lalu hapus melalui ikon tempat sampah.

## Perbaikan CI 48830755097

Klon uji transaksi menolak pemasangan `pg_cron`. Migrasi penjadwal sekarang mendaftarkan dua tugas hanya di `postgres`. `node scripts/ck/uji-bersamaan.mjs supabase_db_ssn-ck-jalur-2` lulus dengan status keluar 0, termasuk transaksi Faktur bersamaan dan antrean Wallet tiruan. Kedua jadwal dibuat ulang di dalam transaksi lokal yang kemudian dibatalkan. Seluruh 37 cek SQL P50 dan pemeriksaan repo lulus sesudah perbaikan.

## Perbaikan CI 48839172651

Penjaga bilah aksi membuka Pengaturan jadwal melalui **Ubah Telat ringan** dan mengukur bilah setelah Batal serta Simpan muncul. Sebelumnya jalur bawaan mencari tombol Buat dokumen di halaman itu. Chromium 360 dan 1280 lulus 10 tes gabungan penjaga bilah P50 dan alur P50. WebKit 360 lulus 10 tes gabungan P50, Faktur, dan Rencana. Dua skenario CK yang gagal di runner lulus lagi masing-masing dua kali di jalur 2. Aplikasi dan tes CK tetap memakai kode yang sama. `memuat-ck.spec.ts:18` berstatus lulus pada log CI tersebut. Typecheck, lint, tes repo, dan build lulus lokal.

## Belum terbukti

- Berkas Majoo produksi yang disamarkan dan uji mundur periode gaji K20. Uji parser dan layar memakai berkas fiktif.
- Login Google sungguhan, HP fisik, penerapan migrasi terhadap Staging, serta jadwal bulanan berjalan dengan sendirinya di Staging.
