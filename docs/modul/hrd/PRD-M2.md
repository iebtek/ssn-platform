# PRD — HRD M2: Pengajuan (Perizinan, Banding, Kompensasi)

> **10 Des 2026 (Owner): dikerjakan bersama M3, brief `P37`.** Mockup acuan sekarang `referensi-mockup/mockup-hrd-v3-m0-m3.html` bagian M2. Draf PM 7 Des 2026, direvisi 7 Des malam setelah keputusan Owner (K20). **Menunggu ACC Owner atas PRD dan mockup.** Sumber fakta: PRD as-built `SN-Sistem/docs/modul/pengajuan/PRD.md` (verifikasi kode 13 Nov 2026), peta migrasi `peta-migrasi.md` (K4–K12), PRD `PRD-M0-M1.md`, dan mockup `referensi-mockup/mockup-hrd-lengkap.html` (layar `m2`: ajuansaya, izin, banding, komp, verif, komptf).
> **Peralihan (K20, Owner 7 Des):** M0, M1, M2, M4, dan M5 live **bersamaan** di awal periode gaji; M3 menyusul. Tidak ada penulisan balik ke Sheet. Sampai hari itu karyawan tetap memakai form Apps Script; M2 dibangun dan diuji di Staging saja.

## 1. Tujuan
1. Karyawan (peran Crew) mengajukan **Perizinan**, **Banding**, dan **Kompensasi** dari HP dengan akun Google sendiri, tanpa form anonim.
2. Aturan izin ditegakkan **di server**, bukan hanya di layar.
3. HRD, Manager, atau Owner memverifikasi di aplikasi (bukan di Sheet); Finance mentransfer Kompensasi dan menandai Sudah TF.
4. Hasil verifikasi dibaca langsung oleh M4 (absen) dan M5 (gaji, alpa, Seblak Berkah) di aplikasi yang sama; Sheet tidak lagi dipakai.

## 2. Perubahan dari Apps Script (karena login Google, K6)
- **Tidak ada lagi pengajuan atas nama orang lain.** Crew hanya mengajukan untuk dirinya (nama otomatis dari akun). Risiko "pengajuan palsu" di PRD lama hilang.
- **Kompensasi hanya SPV dan Wakil SPV** (jabatan dari Data Karyawan M1), untuk karyawan **outlet yang sama**, bukan diri sendiri.
- Verifikasi pindah dari kolom Sheet ke layar **Verifikasi pengajuan** (satu daftar tiga jenis, filter Jenis, mockup `verif`).
- Foto bukti di penyimpanan privat Supabase (R2 menyusul bersama M4), tampil lewat tautan bertanda waktu, **hanya** pengaju, HRD, Owner; dihapus otomatis 3 bulan setelah periode gajinya ditutup (data kesehatan).
- Nomor pengajuan memakai pola mockup: `IZ-YYYYMMDD-NNN`, `BD-…`, `KP-…` (tanggal pengajuan + urutan harian).
- Peringatan arsip di PRD lama tidak relevan: aplikasi tidak mengosongkan data; periode dikunci di M5 ("Tutup periode").

## 3. Peran dan akses

> Pembaruan P97 (keputusan Orchestrator berdasarkan keputusan Owner 16 Des 2026, dapat dibalik Owner). Owner, Manager, dan HRD yang tertaut ke karyawan boleh melihat Pengajuan saya dan membuat Perizinan atau Banding untuk dirinya sendiri. Persetujuan pengajuan sendiri ditolak. Aturan Kompensasi tetap mengikuti matriks.

| Aksi | Owner | Manager | HRD | Finance | Crew | SPV/Wakil SPV |
|---|---|---|---|---|---|---|
| Buat Perizinan, Banding (untuk diri sendiri) | – | – | – | – | ✓ | ✓ |
| Buat Kompensasi | – | – | – | – | – | ✓ (outletnya) |
| Lihat Pengajuan saya | – | – | – | – | ✓ | ✓ |
| Verifikasi (Setujui/Tolak + catatan) | ✓ | ✓ | ✓ | – | – | – |
| Lihat semua pengajuan | ✓ | ✓ | ✓ | Kompensasi saja (baca) | – | – |
| Tandai Sudah TF Kompensasi | – | – | – | ✓ | – | – |
Server menegakkan (RPC + RLS); tombol yang tidak boleh disembunyikan.

## 4. Aturan (dipindah apa adanya dari PRD as-built, jadi pengaturan yang bisa diubah Owner/HRD)
**Perizinan**: tiga jenis (`Tidak masuk`, `Masuk sebagian`, `Lembur`). Tukar jadwal tidak ikut M2 (Owner 7 Des). Tanggal, alasan wajib (maks 480 karakter), foto maks 3 (JPG/PNG/WebP, maks 4 MB, dikompres di peramban).
- Tidak masuk punya **Alasan** (Owner 10 Des, "Keadaan darurat" dihapus):
  - **Sakit**: paling lambat H+1; tanpa bukti maksimal **2 hari per bulan kalender**; hari ke-3 dan seterusnya wajib foto nota obat/surat dokter.
  - **Izin pribadi** (termasuk keadaan darurat): HRD yang memutuskan disetujui atau ditolak. Diterima sampai H+1; bila diajukan kurang dari **3 hari sebelum** tanggalnya diberi penanda **Mendadak** (tidak ditolak otomatis). Foto opsional. *(Owner 10 Des 1 A.)*
- Masuk sebagian: jam masuk dan pulang wajib, pulang setelah masuk.
- Rentang tanggal "Tanggal – Sampai" (mockup `izin`) dipecah menjadi satu baris per hari untuk perhitungan kuota.
- Info izin otomatis pada baris (mis. "Sakit ke-2 bulan ini", "Mendadak · H-1"): ditampilkan di Verifikasi.
- Tidak masuk tanpa izin atau pengganti dihitung alpa; tiap alpa menghanguskan 1 voucher Seblak Berkah (maks 2 per bulan), dihitung di M5.

**Banding**: dua jenis (`Tidak absen / lupa absen`, `Telat`). Tanggal dan alasan wajib (maks 500 karakter), foto opsional. **Tenggat banding** adalah pengaturan (tanggal dan jam); pengajuan sesudah tenggat tetap diterima dengan penanda **Terlambat** di Verifikasi. Tautan dari Riwayat absen yang mengisi tanggal otomatis dibangun di M4; di M2 tanggal diisi manual.

**Kompensasi**: satu pengajuan = satu orang yang tidak masuk. Tanggal tidak boleh di masa depan. Orang yang sama pada tanggal yang sama hanya satu kali (kecuali yang pertama Ditolak): ditolak server dengan nomor pengajuan pertama. Nominal per orang adalah pengaturan, nilai awal **Rp40.000** (Owner 10 Des 4 B; angka Rp50.000 di mockup hanya contoh). Penerima transfer: pengaju (SPV/Wakil SPV); bila SPV tidak hadir, Wakil SPV; bila keduanya tidak hadir HRD memilih penerima manual. Kompensasi di luar penggajian (tidak masuk Rekap Gaji/payslip).
- **Cek sistem** (Sesuai / Melebihi kekurangan / Tidak ada kekurangan / Menunggu data absen) butuh jadwal dan absen dari M4, yang live bersamaan. Kolom dan aturannya disiapkan di brief M2 dan diisi setelah M4 tersedia; di Staging sebelum itu tampil **"Menunggu data absen"**.

## 5. Layar (mockup `m2`; tiru komponen Finance/CK, tidak membuat gaya baru)
- **Pengajuan saya** (Team Outlet, Crew): daftar seragam CK (Nomor, Jenis, Tanggal, Status, Hasil), filter Jenis/Status/Bulan, tombol **Buat pengajuan**. Status: Menunggu HRD, Disetujui, Ditolak, Ditransfer (Kompensasi).
- **Perizinan baru**, **Banding absensi**, **Kompensasi**: sesuai mockup (jenis berupa kartu, panel aturan + alur di kanan, bilah bawah Batal/Kirim). Layar menampilkan aturan dan kuota sebelum kirim; server memeriksa ulang dengan jam server.
- **Verifikasi pengajuan** (Head Office › HRD): kolom Jenis dua baris, filter Jenis + Rincian; satu daftar tiga jenis, kolom Cek sistem, aksi Tolak/Setujui (catatan wajib saat Tolak); detail menampilkan bukti foto.
- **Kompensasi: transfer Finance** (Head Office › Finance): dialog Tandai Sudah TF dengan bukti transfer.
- Beranda Team Outlet: blok **Pengajuan saya** (sudah di mockup M1) mulai terisi.

- Menu Team Outlet: satu grup **Pengajuan** berisi Pengajuan saya, Perizinan, Banding, Kompensasi.
- **Wallet** (Owner 10 Des): saat Sudah TF, kompensasi tercatat otomatis di akun Wallet **outlet penerima** (5 akun, dipilih di Pengaturan Wallet, terpisah dari akun faktur CK). Tanpa cek saldo dan tanpa peringatan. Kategori Wallet: **Beban Karyawan** (Owner 10 Des; acuan `docs/modul/finance/referensi-kompensasi/kategori-beban-karyawan.png`).

## 6. Peralihan (K20)
- Tidak ada penulisan ke tab Sheet dan tidak ada akun robot untuk M2. Aplikasi adalah satu-satunya sumber data pengajuan setelah hari-H.
- Sampai hari-H, karyawan tetap memakai form Apps Script. Data pengajuan lama tetap arsip Sheet (K9); yang masih berjalan saat hari-H (belum diverifikasi, Kompensasi belum TF) diselesaikan HRD di Sheet atau dimasukkan ulang manual satu kali, ditentukan di brief hari-H.
- Gaji periode berjalan saat hari-H dihitung dari satu sumber saja (aplikasi). Pembuktian hitungan memakai **uji mundur** di M5 (data 1–2 periode lama dari arsip, selisih 0), bukan jalan paralel.

## 7. Data (gambaran, dirinci di brief)
Skema `hrd`: `pengajuan` (nomor, jenis, karyawan, outlet, tanggal, rentang, sebab, jam, pengganti, alasan, status, diverifikasi oleh/pada, catatan, penanda terlambat/duplikat, info izin), `pengajuan_bukti` (berkas R2), `pengajuan_kompensasi` (yang tidak masuk, penerima, nominal, status TF, bukti TF, ditransfer oleh/pada), `pengajuan_riwayat` (siapa mengubah apa), `pengaturan_pengajuan` (kuota sakit, H+1, H-3, tenggat banding, nominal kompensasi). Tabel dan kolom diperiksa terhadap Sheet PROD sebelum brief.

## 8. Tidak termasuk
Tukar jadwal (Owner 7 Des), isi cek sistem Kompensasi dan tautan dari Riwayat absen (M4), perhitungan gaji/alpa/Seblak Berkah (M5), notifikasi WhatsApp, email, Cek_Admin kelompok 2 (dibahas di M4/M5), pembatasan tanggal untuk Lembur dan Masuk sebagian (tetap diterima seperti sekarang, keputusan owner 13 Nov).

## 9. Kriteria selesai
- Aturan izin ditolak/diterima benar di **server** (Sakit H+2, Sakit hari ke-3 tanpa foto, Izin pribadi lewat H+1, Izin pribadi H-1 diterima dengan penanda, dua kasus sah); batas kuota di pergantian bulan dites.
- Kompensasi ganda ditolak; hanya SPV/Wakil SPV, hanya outlet sendiri; Finance hanya bisa Sudah TF setelah HRD Setujui.
- Crew tidak bisa membaca pengajuan atau foto orang lain; Manager boleh Setujui/Tolak seperti HRD (Owner 10 Des 3 A, sesuai T1); semua dites di server.
- Foto bukti privat, tautan bertanda waktu, tidak ada di log atau tangkapan.
- Tidak ada kode yang menulis ke Sheet; data pengajuan siap dibaca M4 dan M5 lewat tampilan/RPC yang disepakati di brief.
- Playwright Chromium 360/1280 + WebKit 360; tampilan = mockup.

## 10. Keputusan Owner 7 Des
| No | Hal | Keputusan |
|---|---|---|
| T1 | Siapa memverifikasi | Owner, Manager, dan HRD (1 B) |
| T2 | Hasil ke Sheet | Tidak ada; semua dari aplikasi, live bersamaan M0, M1, M4, M5, M3 menyusul (K20) |
| T3 | Pemberitahuan | Dalam aplikasi saja, tanpa email (3 A) |
| T4 | Tukar jadwal | Dibuang dari M2 (4 B) |
| T5 | Nominal Kompensasi | Nilai awal Rp40.000, bisa diubah di pengaturan (Owner 10 Des 4 B) |
