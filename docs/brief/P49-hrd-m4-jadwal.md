# P49 · M4 Jadwal Outlet dan Central Kitchen (cabang `codex/p49`)

**Tujuan:** HRD dapat menata hari kerja dan melihat kekurangan orang, sementara Crew melihat jadwal Outlet sendiri dan absensi memakai jadwal yang berlaku pada tanggal kejadian.

Baca: `docs/brief/P46-P60-aturan-bersama.md`, antrean paket 4, mockup M4 final, keputusan review M4, `temuan-jadwal-apps-script.md`, `peta-migrasi.md` K20, `SN-Sistem/src/attendance/{Jadwal,Pasang Jadwal,Jadwal Tambahan}.js`, dan `SN-Sistem/src/config/Spec Jadwal.js`.

## Butir (satu commit per butir)
1. **Domain + tes:** pola Masuk/Libur Sen–Min, pemilihan versi berdasarkan tanggal berlaku, hitung Terjadwal tanpa orang nonaktif/freelance, ideal 5 hari = jumlah Butuh Sen–Min dibagi 5 dibulatkan ke atas (ronde 2 no. 1–3, 19–20, 61, 77). Bawa peringatan Sheet per orang (ID bermasalah, SPV/Wakil akhir pekan, lebih dari 6 hari, libur berurutan opsional) dan per Outlet (kurang SPV/Wakil, hari tanpa SPV/Wakil, Jumat tanpa perempuan jika roster mencakup perempuan, kurang orang); info status, jenis kelamin kosong, Outlet asal beda dan 6 hari. Cek Kasir tetap mati. Simpan tetap bisa dilakukan dengan peringatan.
2. **Database + RLS + RPC:** versi per Outlet berisi roster dan pola, tanggal berlaku hari ini/nanti, alasan wajib, audit siapa/kapan/apa. Simpan atomik dan jaga riwayat; uji akses Crew hanya baca Outlet sendiri dan akses pengelola sesuai peran. Sediakan pembaca jadwal efektif per orang, Outlet dan tanggal untuk P46/P47/P48, termasuk penambahan lintas Outlet tanpa memindah Data Karyawan. Sepakati perilaku versi yang tanggalnya sama atau mendahului versi masa depan dengan PM.
3. **`jadwal`** (ronde 2 no. 2–4, 17–21, 106, 110): cari di atas tab Outlet; di HP tab dapat digeser. Ubah Masuk/Libur dengan ketuk sel, tampilkan Peringatan, Terjadwal lalu Butuh (merah kurang, kuning lebih); perbarui perbandingan saat draf diedit. Kartu Analisa dapat dibuka dan menampilkan rata-rata omzet Sen–Min, Butuh vs Terjadwal, serta orang ideal vs aktif. Ambil hasil P50, termasuk kebutuhan tanggal merah pada tanggal relevan; atur tambahan orang lewat Lembur, pola tetap.
4. **`jadwal-ck`, `jadwal-to`** (28, 77, ronde 12): CK tab 00, pola awal Masuk Sen–Sab dan Libur Minggu, dapat diedit; tanpa Analisa/Butuh. Team Outlet lihat Masuk/Libur dan jam Outlet sendiri saja; tidak ada edit, tab Outlet, Analisa/Butuh atau riwayat versi.
5. **`jadwal-tambah`, `jadwal-tambah-cek`** (61): cari karyawan aktif semua Outlet yang belum ada di roster; konfirmasi Outlet asal yang berbeda; isi pola awal ke draf. Masuk di dua Outlet tanggal yang sama muncul sebagai peringatan, tanpa mengubah Outlet asal karyawan.
6. **`jadwal-pola`, `jadwal-versi`** (ronde 2 no. 2): pilihan pola 3–9 orang merujuk `Template_Pola` Sheet/Spec (mockup berisi ilustrasi); ubah kotak, pertahankan nama dan posisi, simpan hanya setelah Berlaku mulai + Alasan. Riwayat satu baris/Simpan versi, aksi mata membuka snapshot baca saja.
7. **Navigasi:** tambah Jadwal di Head Office dan Team Outlet, lalu tautkan Pengaturan jadwal P50 dari halaman HRD. Jaga perubahan menu bersama tetap terbatas pada dua entri Jadwal.

## Bergantung
- P50 memberi tangga kebutuhan, agregat Majoo, tanggal merah dan saklar peringatan; P46 memberi tabel jam. Tanpa omzet acuan, tampilkan Belum ada data omzet. P49 tidak mengimpor ulang omzet, mengedit jam, atau menghitung ulang rumus kebutuhan P50.
- P46/P47/P48 membaca versi efektif P49. Saat versi belum tersedia, jangan mengisi status berdasarkan pola contoh.

## Wilayah berkas
`apps/web/app/{head-office,outlet}/jadwal/**`, `apps/web/app/gaya/workspaces.ts` hanya entri Jadwal, domain versi/roster/peringatan, migrasi rentang P49, tipe DB, tes dan DEV/QA P49.

## Selesai bila
- Jadwal terbit pada tanggal yang dipilih, riwayat lama terbaca, tambah lintas Outlet dan peringatan tetap bisa disimpan, Crew hanya mendapat jadwal Outlet sendiri. CK tanpa hitungan omzet.
- Daftar memakai tabel bersama, pagination bersyarat dan satu pesan per aksi. Di HP tabel geser dengan Nama beku, termasuk tabel dalam kartu Analisa. Kotak Masuk/Libur HRD mengikuti tabel isian sesuai aturan bersama; pakai panduan kartu ringkasan.

## Cara uji Owner
Di laptop sebagai HRD, buka Jadwal, pindah Outlet, buka Analisa, pakai pola contoh, tambah satu karyawan lintas Outlet dan simpan versi dengan alasan. Buka Riwayat versi. Di HP sebagai Crew, buka Absensi → Jadwal, geser ke hari terakhir dan cek hanya jadwal Outlet sendiri yang tampil.

## Mockup

Tangkapan dari mockup desain asli dengan data contoh, bukan dari Staging. Klik gambar untuk memperbesar.

### Jadwal Outlet — HRD

[![Mockup Jadwal Outlet di laptop: analisa kebutuhan tim, tabel mingguan, dan simpan versi](../modul/hrd/referensi-mockup/p49/jadwal.png)](../modul/hrd/referensi-mockup/p49/jadwal.png)

### Jadwal Central Kitchen — HRD

[![Mockup Jadwal Central Kitchen di laptop: pola Masuk Senin–Sabtu tanpa analisa omzet](../modul/hrd/referensi-mockup/p49/jadwal-ck.png)](../modul/hrd/referensi-mockup/p49/jadwal-ck.png)

### Jadwal Outlet — Crew

[![Mockup Jadwal Outlet di HP: jadwal outlet sendiri, hanya baca](../modul/hrd/referensi-mockup/p49/jadwal-to.png)](../modul/hrd/referensi-mockup/p49/jadwal-to.png)

[File sumber HTML](../modul/hrd/referensi-mockup/mockup-hrd-v4-m4.html) — GitHub menampilkan kode sumbernya.
