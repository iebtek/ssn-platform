# P84 · Revisi uji Owner Alur 1 Pengaturan (cabang `codex/p84`)

**Tujuan:** layar Pengaturan yang diuji Owner jadi rapi, tidak membingungkan, dan sesuai desain yang disetujui.

**Di-lock Owner 13 Des 2026:** `LOCK P84`. Sumber: temuan uji end-to-end di Staging (kartu BUG-20 s.d. BUG-30), keputusan Owner Q1–Q7 A dan Q8 B, serta mockup revisi M1–M6 yang disetujui Owner.

**Bila bentrok:** brief ini > mockup revisi M1–M6 > teks kartu BUG.

**Keputusan final Owner, 13 Des 2026.** Perbarui semua label lama Team Outlet yang terlihat di aplikasi, termasuk ruang kerja Crew, Beranda Crew, sasaran Broadcast Semua Crew, cakupan Dokumen, dan Privasi. Crew adalah nama peran. Pakai Crew Outlet untuk kelompok yang khusus Outlet dan Crew CK untuk kolom CK. Pertahankan nilai tersimpan dan pemetaan audiens; perubahan hanya pada cara aplikasi menampilkan label. Daftar langkah onboarding karyawan baru tetap selalu terbuka. Rincian kartu ringkasan lainnya tertutup setiap kali halaman dibuka.

## Cara uji Owner

1. HRD › Jadwal › Pengaturan jadwal › Omzet Majoo: pilih berkas, popup konfirmasi muncul. Impor berkas yang sama sekali lagi: angka hari yang sama atau akan ditimpa tampil benar.
2. Masih di Pengaturan jadwal: tab per Outlet di Omzet, pemilih bulan 12 kotak, modal Ubah jam kerja tanpa isian nominal lembur.
3. Menu samping: Absensi dan Gaji ada di dalam HRD. Lalu buka Periode gaji, Tarif umum, dan Tunjangan/Penyesuaian.
4. HP: jarak bawah tabel lega, dan kartu ringkasan tertutup setiap halaman dibuka.

## Mockup

File sumber HTML: [mockup-revisi-uji-alur1.html](../modul/hrd/referensi-mockup/mockup-revisi-uji-alur1.html). Semua isinya data contoh.

**M1 · Popup konfirmasi impor**
[![M1](../modul/hrd/referensi-mockup/p84/m1.png)](../modul/hrd/referensi-mockup/p84/m1.png)

**M2 · Omzet per Outlet**
[![M2](../modul/hrd/referensi-mockup/p84/m2.png)](../modul/hrd/referensi-mockup/p84/m2.png)

**M3 · Pemilih bulan**
[![M3](../modul/hrd/referensi-mockup/p84/m3.png)](../modul/hrd/referensi-mockup/p84/m3.png)

**M4 · Ubah jam kerja**
[![M4](../modul/hrd/referensi-mockup/p84/m4.png)](../modul/hrd/referensi-mockup/p84/m4.png)

**M5 · Menu dua tingkat** (acuan hanya menunya; isi layar Periode gaji di gambar ini contoh kosong, ikuti butir 9)
[![M5](../modul/hrd/referensi-mockup/p84/m5.png)](../modul/hrd/referensi-mockup/p84/m5.png)

**M6 · Tarif umum**
[![M6](../modul/hrd/referensi-mockup/p84/m6.png)](../modul/hrd/referensi-mockup/p84/m6.png)

## Tangkapan

Lampiran peninjauan Alur 1 yang sudah disamarkan dan tersedia di repo.

### [BUG-20](bug/BUG-20-jarak-bawah-tabel-rapat.md)

![tanggal merah catatan kaki rapat](../modul/hrd/referensi-kumpulan-bug/uji-alur1-13des/tanggal-merah-catatan-kaki-rapat.png)

![tanggal merah catatan kaki dilingkari](../modul/hrd/referensi-kumpulan-bug/uji-alur1-13des/tanggal-merah-catatan-kaki-dilingkari.png)

![denda telat catatan kaki rapat](../modul/hrd/referensi-kumpulan-bug/uji-alur1-13des/denda-telat-catatan-kaki-rapat.png)

![acuan inventori stok jarak benar](../modul/hrd/referensi-kumpulan-bug/uji-alur1-13des/acuan-inventori-stok-jarak-benar.png)

### [BUG-21](bug/BUG-21-impor-omzet-popup-konfirmasi.md)

Lampiran kartu ini tersimpan di luar repo.

### [BUG-22](bug/BUG-22-omzet-tersimpan-pisah-outlet.md)

Lampiran kartu ini tersimpan di luar repo.

### [BUG-23](bug/BUG-23-pemilih-bulan-kisi.md)

![pemilih bulan panjang](../modul/hrd/referensi-kumpulan-bug/uji-alur1-13des/pemilih-bulan-panjang.png)

### [BUG-24](bug/BUG-24-modal-jam-kerja-lembur.md)

Lampiran kartu ini tersimpan di luar repo.

### [BUG-25](bug/BUG-25-menu-hrd-submenu.md)

![sidebar gaji submenu sekarang](../modul/hrd/referensi-kumpulan-bug/uji-alur1-13des/sidebar-gaji-submenu-sekarang.png)

### [BUG-26](bug/BUG-26-periode-gaji-tidak-sesuai-mockup.md)

![periode gaji halaman nyata](../modul/hrd/referensi-kumpulan-bug/uji-alur1-13des/periode-gaji-halaman-nyata.png)

![periode gaji halaman mockup](../modul/hrd/referensi-kumpulan-bug/uji-alur1-13des/periode-gaji-halaman-mockup.png)

![periode gaji kartu langkah nyata](../modul/hrd/referensi-kumpulan-bug/uji-alur1-13des/periode-gaji-kartu-langkah-nyata.png)

![periode gaji kartu langkah mockup](../modul/hrd/referensi-kumpulan-bug/uji-alur1-13des/periode-gaji-kartu-langkah-mockup.png)

### [BUG-27](bug/BUG-27-kartu-ringkasan-awal-tertutup.md)

Lampiran kartu ini tersimpan di luar repo.

### [BUG-28](bug/BUG-28-tarif-umum-tidak-rapi.md)

![tarif umum tidak rapi](../modul/hrd/referensi-kumpulan-bug/uji-alur1-13des/tarif-umum-tidak-rapi.png)

### [BUG-29](bug/BUG-29-tunjangan-header-ringkas.md)

![tunjangan header](../modul/hrd/referensi-kumpulan-bug/uji-alur1-13des/tunjangan-header.png)

### [BUG-30](bug/BUG-30-penamaan-crew.md)

Lampiran kartu ini tersimpan di luar repo.

## Butir (satu commit per butir, berurutan)

Tiap butir punya kartu di `docs/brief/bug/` berisi masalah, cara melihat, dan acuan kode. Baca kartunya.

1. **BUG-30 · Istilah.** Ganti semua label aplikasi yang sebelumnya berbunyi Team Outlet sesuai keputusan final Owner. Gunakan **Crew** untuk peran dan ruang kerja, **Crew Outlet** untuk kelompok khusus Outlet, dan **Crew CK** untuk kolom CK. Nama tempat dan modul Central Kitchen/CK tetap. Catat pemetaan label dan nilai tersimpan di DEV.
2. **BUG-25 · Menu dua tingkat (M5).** HRD berisi Data Karyawan, Freelance, Verifikasi pengajuan, Jadwal, Absensi (Dashboard HRD, Rekap absen, Periksa foto), Gaji (Periode gaji, Tunjangan/Penyesuaian, Pengaturan gaji). **Hak akses tidak berubah** untuk tiap peran; buktikan dengan tes per peran. Breadcrumb mengikuti. Laci menu HP ikut.
3. **BUG-29 · Header Tunjangan/Penyesuaian.** Buang kalimat "Nilai tetap per karyawan ada di Pengaturan gaji." dan tautan "Buka Rekap gaji". "Isi sebelum TF 2 (…)" tetap.
4. **BUG-28 · Tarif umum (M6).** Isian kedua kolom sejajar di semua baris; keterangan persis seperti M6. Catatan fakta: lembur CK = menit × tarif per jam **ditambah** nominal harian untuk hari yang disetujui (`nominalLemburGaji`). Rumus tidak diubah.
5. **BUG-24 · Modal jam kerja (M4).** Buang tombol per hari/per jam dan isian nominal; ganti satu baris info dengan tautan ke Pengaturan gaji. Outlet selalu per hari, CK per jam. Kolom Lembur di tabel Jam kerja hanya "Per hari"/"Per jam". Kolom `mode_lembur` dan `nominal_lembur` tidak dihapus; laporkan cara mengisinya saat menyimpan.
6. **BUG-23 · Pemilih bulan (M3).** Popup 12 bulan 3×4 dengan panah tahun; bulan di luar rentang yang berlaku sekarang dinonaktifkan. Bisa dipakai dengan keyboard. Seragamkan pemilih bulan serupa bila rentang dan perilakunya sama; sebut yang diubah.
7. **BUG-22 · Omzet per Outlet (M2).** Tab Outlet; kolom Tanggal, Abaikan, Transaksi, Omzet. Abaikan tetap berlaku untuk semua Outlet pada tanggal itu, dengan tulisan penjelas. Setelah impor, pilih bulan dan Outlet dari hari terbaru yang sama. Pesan sukses menyebut total baris harian yang diproses, termasuk baris yang sama.
8. **BUG-21 · Konfirmasi impor (M1).** Setelah berkas dipilih, popup berisi ringkasan per Outlet (nama berkas, Cocok/Beda, hitung dan berkas) serta **Hari baru** (belum tersimpan), **Akan menimpa** (tersimpan, nilai berbeda), **Sama** (tersimpan, nilai sama). Peringatan menimpa mengikuti M1. Hitungan tampil per berkas. Dua berkas untuk Outlet yang sama memblokir Simpan. Simpan hanya dari popup dan hanya bila semua Cocok; Batal tidak menyimpan apa pun. HP: lembar penuh. Cara simpan (timpa per tanggal + Outlet) tidak berubah. Utamakan baca data yang sudah boleh dibaca pengguna; bila perlu migrasi/RPC, nomornya sesudah migrasi terakhir, dengan RLS dan pgTAP.
9. **BUG-26 · Periode gaji.** Samakan dengan layar Periode gaji pada `docs/modul/hrd/referensi-mockup/mockup-hrd-v4-m4.html`: header, pemilih periode, stepper, kartu ringkasan, kartu langkah aktif, tabel Temuan. Rumus, tahap, dan hak aksi mengikuti aturan yang sudah berlaku. Tautan Transfer pada TF 1/2 dan Pembayaran menunggu mengikuti izin baca Transfer. Rekap gaji menjadi aksi utama HRD pada tahap TF. Temuan Absen kosong memuat tanggal dan jam batas banding reguler dari periode yang dipilih. Acuan menyebut pemulihan karyawan tanpa absen oleh HRD. Kemampuan tersebut belum tersedia pada Data Karyawan saat peninjauan ini. Tulis di DEV tiap bagian yang berbeda dari mockup beserta sebabnya; bila butuh keputusan bisnis, tanya.
10. **BUG-27 · Kartu ringkasan.** Rincian kartu ringkasan tertutup setiap kali halaman dibuka dan pilihan buka/tutup tidak diingat. Daftar langkah onboarding karyawan baru selalu terbuka. Panel Temuan Periode gaji tampil langsung sesuai butir 9. Perbarui `docs/panduan/desain-kartu-ringkasan.md`, halaman contohnya, dan tes.
11. **BUG-20 · Jarak bawah.** Perbaiki Pengaturan jadwal, lalu **audit semua menu** yang punya tabel, kartu, atau catatan kaki, tulis daftarnya di DEV, dan perbaiki semuanya (acuan jarak: pagination Inventori Stok). Tambah satu tes Playwright jarak bawah minimal di komponen tabel bersama, 1280 px dan 360 px. Dikerjakan terakhir supaya layar baru ikut terukur.

## Aturan

- **Design system hub** (`docs/panduan/design-system/index.html`): perbarui pada tugas yang sama untuk menu dua tingkat, pemilih bulan, dialog konfirmasi impor, aturan jarak bawah, dan aturan kartu ringkasan.
- Daftar data memakai tabel bersama; pagination hanya bila baris melebihi ukuran halaman terkecil; satu hasil aksi = satu pesan; di HP tabel melebar ke samping, bukan kartu bertumpuk.
- Kartu ringkasan mengikuti `docs/panduan/desain-kartu-ringkasan.md`.
- Repo terbuka untuk umum: tangkapan dan tes hanya memakai data contoh.
- Tidak termasuk: rumus gaji, hak akses, data Staging/Prod, rilis Prod, dan temuan baru di luar BUG-20 s.d. BUG-30.

## Selesai bila

- Butir 1–11 ada, CI cabang hijau (termasuk tes lama yang disesuaikan dengan istilah dan menu baru).
- `docs/modul/hrd/DEV-P84.md` dan `QA-P84.md` berisi keputusan teknis, daftar audit (butir 1 dan 11), serta tangkapan 1280 px dan 360 px tiap layar yang berubah, termasuk kartu ringkasan yang dibuka.
