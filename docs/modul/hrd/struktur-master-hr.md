# Struktur Sheet "Master-HR SN" PROD (pembanding migrasi)

> Dibaca PM 4 Des 2026 lewat Chrome (akun owner, baca saja). Yang dicatat **hanya nama tab, judul kolom, dan hitungan**. Isi data pribadi tidak disalin. Dipakai sebagai pembanding saat PRD per modul ditulis dan saat hasil migrasi dicek. File "KPI & Log HO" (Logistik, Maintenance, Inventory HO, KPI) belum dibaca; dicatat saat PRD M3/M7.

## Angka penting (Master_Karyawan, 4 Des 2026)

| Ukuran | Nilai |
|---|---|
| Baris karyawan (semua status) | 130 |
| **Tampil di Web** (yang akan diundang) | **34** |
| Per outlet (tampil) | CK 7, Loceret 7, Warujayeng 3, Kaliombo 6, Pare 5, Caruban 3, Head Office 3 |
| Jabatan (tampil) | Staff 26, SPV 5, Wakil SPV 2, Kasir 1 |
| Email kosong (tampil) | 1 |
| Email ganda (tampil) | 0 (email ganda yang terlihat di Sheet ada di baris Tidak tampil) |
| Email bukan Gmail / format salah (tampil) | 0 / 0 |

Koreksi peta: angka "134 karyawan" di peta lama = baris terpakai, bukan karyawan aktif.

## Daftar tab (41) dan modul tujuan

| Tab | Judul di baris | Kolom utama | Modul |
|---|---|---|---|
| Peta_Tab, Panduan, Cek_Admin | 4 / 1 / 7 | daftar isi, panduan, temuan per tahap | M0 (diganti dashboard temuan) |
| **Master_Karyawan** | 4 | A ID · B Nama · C ID-Nama · D Tampil di Web · E Nama di Majoo · F Outlet saat ini · G Jabatan · H Wajib Absen · J Tgl Keluar · K Jenis Resign · L Skema Manual · M Tarif/jam khusus · P Setor tunai tetap · Q Tgl tercatat di web · R Batas onboarding · S SPK · T Seragam · U Meeting Onboarding · V Masuk grup WA · W Status onboarding · X Bank/E-wallet · Y No. Rekening · Z Nama Pemilik Rekening · AA ShopeePay · AB GoPay · AC OVO · AD ID Head Office · AE Jenis Resign HO · AF Tgl Keluar HO · AG Catatan · AH Menggantikan ID · AI Nama Lengkap · AJ Nama Panggilan · AK No. HP · **AL Email** · AM NIK · AN No. KK · AO Tempat Lahir · AQ Alamat · AR Provinsi · AS Kota/Kab · AT Kode Pos · AU Jenis Kelamin · AV Ukuran Seragam · AW Foto Karyawan · AX Foto KTP | M1 |
| Update_Karyawan | 1 | Timestamp, isian data diri (B–Z, termasuk G Email, H NIK, foto), AA Jenis pengajuan, AB Beda dari Master, AC Verifikasi HRD, AD Catatan HRD, AE Status Proses, AF ID Karyawan | M1 |
| Master_Log, Cadangan_Persetujuan, Daftar_ID | 1 / 2 / 1 | riwayat perubahan Master, cadangan persetujuan, daftar ID tampil | M1 (diganti tabel audit) |
| Parameter | 3 | blok pengaturan: periode, tarif, HO, folder, kode akses, titik lokasi, Freelance/Logistik/Inventory | M0 + tiap modul |
| **Perizinan** | 1 | B Nama (ID-Nama) · C ID · D Outlet · E Pengajuan · H Ditukar dengan · I/J Jam masuk/pulang (sebagian) · K Alasan · L Bukti · M Verifikasi HRD · N Catatan HRD · S Info izin (kuota sakit) | M2 |
| **Banding** | 1 | B Nama · C ID · D Outlet · E Jenis Banding · G Jam masuk seharusnya · H Alasan · I Bukti · J Verifikasi HRD · K Catatan HRD | M2 |
| **Kompensasi** | 6 | A Timestamp · B/C Pengaju · D Outlet · F/G Yang tidak masuk · H Alasan · I Verifikasi HRD · J Catatan HRD · K Penerima manual · L Verifikasi Finance · N Dibayar oleh · O Hasil sistem · T Catatan sistem · U–Y Penerima + rekening · AB Status · AC Email Finance terkirim | M2 |
| **Data_Absen** | 1 | B Nama · C Outlet · D Jam Masuk · E Jam Pulang · F Total Jam · G Status · H Catatan · I Sumber · L Penanda · M/N Periksa foto masuk/pulang · P Tolak absen · Q Alasan tolak | M4 |
| Freelance, Master_Freelance | 1 / 1 | absen freelance + rekening, verifikasi HRD/Finance; daftar freelance | M4 |
| Jadwal, Jadwal_Versi, Jadwal_Log, Jadwal_Harian, Validasi_Jadwal, Tangga, Template_Pola | 8 / 1 / 1 / 8 / 3 / 3 / 4 | pola Sen–Min per orang, versi, log, jadwal harian 1–30, kode validasi (OK, LB, TK, IZ) | M4 |
| Atribut_Log | 3 | Tanggal, Karyawan, Jenis Atribut, Catatan | M4/M5 |
| Absensi_Bersih | 1 | 100% rumus dari Data_Absen; telat, urutan, outlet | M4 (rumus → fungsi domain) |
| Input_Bulanan | 1 | Check Point, Tanggungan Selisih Stok, Cek Atribut, Bonus/Penyesuaian, Potongan | M5 |
| Rekap_Gaji | 4 | ID, karyawan, rekening, outlet, jabatan, skema, Status TF 1/2, Link PDF, Kirim WA, resign, tarif khusus, setor tetap | M5 |
| Rekap_HO | 6 | skema, hari standar, jam tugas, kapasitas, rasio, resign HO, % pokok, Status TF 1/2, PDF, WA | M5 |
| Transparansi | 6 | hari 1–30/31, hadir, total jam, lembur, telat, atribut | M5 |
| Payslip, Snapshot_Payslip, Snapshot_Temuan | 8 / 1 / 3 | slip per orang, jejak PDF dan temuan | M5 |
| Seblak_Berkah, Seblak_Alpa, Snapshot_Berkah, Kunci_Validasi | 7 / 1 / 2 / 2 | voucher, alpa, jejak | M5 |
| Rencana_Gaji | 4 | rencana vs hadir per outlet | M5 |
| Majoo_Omzet, Analisis_Tim, Import_Log | 1 / 5 / 2 | impor Majoo | tidak ikut (T3) |
| Stempel_Log, Antrian_Stempel | 5 / 1 | stempel verifikasi | M0 (tabel audit) |
