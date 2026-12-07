# PRD — HRD M2: Pengajuan (Perizinan, Banding, Kompensasi)

> Draf PM 7 Des 2026. **Menunggu ACC Owner** (pertanyaan di bagian 10). Sumber fakta: PRD as-built `SN-Sistem/docs/modul/pengajuan/PRD.md` (verifikasi kode 13 Nov 2026), peta migrasi `peta-migrasi.md` (K4–K12), PRD `PRD-M0-M1.md`, dan mockup `referensi-mockup/mockup-hrd-lengkap.html` (layar `m2`: ajuansaya, izin, banding, komp, verif, komptf).
> Prinsip peralihan (K4): Apps Script tetap jalan sampai modul pengganti terbukti. Karena gaji, alpa, dan Seblak Berkah masih di Sheet sampai M5, M2 harus mengirim hasil verifikasi ke Sheet (bagian 6).

## 1. Tujuan
1. Karyawan (peran Crew) mengajukan **Perizinan**, **Banding**, dan **Kompensasi** dari HP dengan akun Google sendiri, tanpa form anonim.
2. Aturan izin ditegakkan **di server**, bukan hanya di layar.
3. HRD memverifikasi di aplikasi (bukan di Sheet); Finance mentransfer Kompensasi dan menandai Sudah TF.
4. Hasil verifikasi tetap sampai ke Sheet selama M5 belum pindah, supaya Seblak Berkah dan gaji tidak berubah.

## 2. Perubahan dari Apps Script (karena login Google, K6)
- **Tidak ada lagi pengajuan atas nama orang lain.** Crew hanya mengajukan untuk dirinya (nama otomatis dari akun). Risiko "pengajuan palsu" di PRD lama hilang.
- **Kompensasi hanya SPV dan Wakil SPV** (jabatan dari Data Karyawan M1), untuk karyawan **outlet yang sama**, bukan diri sendiri.
- Verifikasi pindah dari kolom Sheet ke layar **Verifikasi pengajuan** (satu daftar tiga jenis, filter Jenis, mockup `verif`).
- Foto bukti di R2 privat (K8), tampil lewat tautan bertanda waktu, **hanya** pengaju, HRD, Owner; dihapus otomatis 3 bulan setelah periode gajinya ditutup (data kesehatan).
- Nomor pengajuan memakai pola mockup: `IZ-YYYYMMDD-NNN`, `BD-…`, `KP-…` (tanggal pengajuan + urutan harian).
- Peringatan arsip di PRD lama tidak relevan: aplikasi tidak mengosongkan data; periode dikunci di M5 ("Tutup periode").

## 3. Peran dan akses
| Aksi | Owner | Manager | HRD | Finance | Crew | SPV/Wakil SPV |
|---|---|---|---|---|---|---|
| Buat Perizinan, Banding (untuk diri sendiri) | – | – | – | – | ✓ | ✓ |
| Buat Kompensasi | – | – | – | – | – | ✓ (outletnya) |
| Lihat Pengajuan saya | – | – | – | – | ✓ | ✓ |
| Verifikasi (Setujui/Tolak + catatan) | ✓ | – | ✓ | – | – | – |
| Lihat semua pengajuan (baca saja) | ✓ | ✓ | ✓ | Kompensasi saja | – | – |
| Tandai Sudah TF Kompensasi | – | – | – | ✓ | – | – |
Server menegakkan (RPC + RLS); tombol yang tidak boleh disembunyikan.

## 4. Aturan (dipindah apa adanya dari PRD as-built, jadi pengaturan yang bisa diubah Owner/HRD)
**Perizinan**: empat jenis (`Tidak masuk`, `Masuk sebagian`, `Tukar jadwal`, `Lembur`). Tanggal, alasan wajib (maks 480 karakter), foto maks 3 (JPG/PNG/WebP, maks 4 MB, dikompres di peramban).
- Tidak masuk punya sebab:
  - **Sakit**: paling lambat H+1; tanpa bukti maksimal **2 hari per bulan kalender**; hari ke-3 dan seterusnya wajib foto nota obat/surat dokter.
  - **Keadaan darurat**: paling lambat H+1; wajib foto.
  - **Izin pribadi**: paling lambat **3 hari sebelum** tanggalnya; kurang dari itu ditolak dengan petunjuk "cari pengganti lalu ajukan Tukar jadwal; tanpa pengganti dihitung alpa".
- Masuk sebagian: jam masuk dan pulang wajib, pulang setelah masuk.
- Tukar jadwal: tanggal pengganti dan rekan wajib; rekan dipilih dari karyawan Tampil di **outlet yang sama** (server memeriksa).
- Rentang tanggal "Tanggal – Sampai" (mockup `izin`) dipecah menjadi satu baris per hari untuk perhitungan kuota.
- Info izin otomatis pada baris (mis. "Sakit ke-2 bulan ini", "Keadaan darurat tanpa bukti", "Izin pribadi H-2"): ditampilkan di Verifikasi.
- Tidak masuk tanpa izin atau pengganti dihitung alpa; tiap alpa menghanguskan 1 voucher Seblak Berkah (maks 2 per bulan), dihitung di M5.

**Banding**: dua jenis (`Tidak absen / lupa absen`, `Telat`). Tanggal dan alasan wajib (maks 500 karakter), foto opsional. **Tenggat banding** adalah pengaturan (tanggal dan jam); pengajuan sesudah tenggat tetap diterima dengan penanda **Terlambat** di Verifikasi. Tautan dari Riwayat absen mengisi tanggal otomatis baru ada di M4; di M2 tanggal diisi manual.

**Kompensasi**: satu pengajuan = satu orang yang tidak masuk. Tanggal tidak boleh di masa depan. Orang yang sama pada tanggal yang sama hanya satu kali (kecuali yang pertama Ditolak): ditolak server dengan nomor pengajuan pertama. Nominal per orang adalah pengaturan (mockup Rp50.000; nilai awal dari Sheet). Penerima transfer: pengaju (SPV/Wakil SPV); bila SPV tidak hadir, Wakil SPV; bila keduanya tidak hadir HRD memilih penerima manual. Kompensasi di luar penggajian (tidak masuk Rekap Gaji/payslip).
- **Cek sistem** (Sesuai / Melebihi kekurangan / Tidak ada kekurangan / Menunggu data absen) butuh jadwal dan absen, yang baru ada di M4. Di M2 baris ini tampil **"Cek manual (absen di Apps Script)"**; HRD yang menilai.

## 5. Layar (mockup `m2`; tiru komponen Finance/CK, tidak membuat gaya baru)
- **Pengajuan saya** (Team Outlet, Crew): daftar seragam CK (Nomor, Jenis, Tanggal, Status, Hasil), filter Jenis/Status/Bulan, tombol **Buat pengajuan**. Status: Menunggu HRD, Disetujui, Ditolak, Ditransfer (Kompensasi).
- **Perizinan baru**, **Banding absensi**, **Kompensasi**: sesuai mockup (jenis berupa kartu, panel aturan + alur di kanan, bilah bawah Batal/Kirim). Layar menampilkan aturan dan kuota sebelum kirim; server memeriksa ulang dengan jam server.
- **Verifikasi pengajuan** (Head Office › HRD): satu daftar tiga jenis, kolom Cek sistem, aksi Tolak/Setujui (catatan wajib saat Tolak); detail menampilkan bukti foto.
- **Kompensasi: transfer Finance** (Head Office › Finance): dialog Tandai Sudah TF dengan bukti transfer.
- Beranda Team Outlet: blok **Pengajuan saya** (sudah di mockup M1) mulai terisi.

## 6. Masa peralihan ke Sheet (K4, peta §2)
Selama Seblak Berkah, `Rekap_Gaji`, dan `Validasi_Jadwal` masih membaca tab `Perizinan`, `Banding`, `Kompensasi`, hasil verifikasi dari aplikasi **ditulis ke tab itu lewat akun robot** (pola Dokumen K18), dengan urutan kolom yang sama. Form Apps Script untuk tiga jenis ini ditutup saat M2 live (tombol di Beranda diganti). Setelah M5 pindah, penulisan ke Sheet dihentikan. Rincian teknis ditentukan di brief M2b setelah Owner memilih opsi (pertanyaan 2).

## 7. Data (gambaran, dirinci di brief)
Skema `hrd`: `pengajuan` (nomor, jenis, karyawan, outlet, tanggal, rentang, sebab, jam, pengganti, alasan, status, diverifikasi oleh/pada, catatan, penanda terlambat/duplikat, info izin), `pengajuan_bukti` (berkas R2), `pengajuan_kompensasi` (yang tidak masuk, penerima, nominal, status TF, bukti TF, ditransfer oleh/pada), `pengajuan_riwayat` (siapa mengubah apa), `pengaturan_pengajuan` (kuota sakit, H+1, H-3, tenggat banding, nominal kompensasi). Tabel dan kolom diperiksa terhadap Sheet PROD sebelum brief.

## 8. Tidak termasuk
Cek sistem Kompensasi dan tautan dari Riwayat absen (M4), perhitungan gaji/alpa/Seblak Berkah (M5), notifikasi WhatsApp, Cek_Admin kelompok 2 (dibahas di M4/M5), pembatasan tanggal untuk Lembur dan Masuk sebagian (tetap diterima seperti sekarang, keputusan owner 13 Nov).

## 9. Kriteria selesai
- Enam kasus aturan izin ditolak/diterima benar di **server** (Sakit H+2, Darurat tanpa foto, Sakit hari ke-3 tanpa foto, Izin pribadi H-2, dua kasus sah); batas kuota di pergantian bulan dites.
- Kompensasi ganda ditolak; hanya SPV/Wakil SPV, hanya outlet sendiri; Finance hanya bisa Sudah TF setelah HRD Setujui.
- Crew tidak bisa membaca pengajuan atau foto orang lain; Manager baca saja; semua dites di server.
- Foto bukti privat, tautan bertanda waktu, tidak ada di log atau tangkapan.
- Hasil verifikasi muncul di tab Sheet dengan kolom yang benar (mode contoh di CI, tanpa Google sungguhan).
- Playwright Chromium 360/1280 + WebKit 360; tampilan = mockup.

## 10. Terbuka (butuh keputusan Owner)
| No | Hal | Usulan PM |
|---|---|---|
| T1 | Verifikasi hanya Owner dan HRD? (Manager baca saja) | Ya |
| T2 | Cara hasil sampai ke Sheet selama M5 belum pindah | Otomatis lewat akun robot (bagian 6), bukan input ulang manual |
| T3 | Pemberitahuan ke HRD dan Finance | Dalam aplikasi saja (angka "menunggu" di menu dan Beranda), tanpa email dulu |
| T4 | Tukar jadwal dipertahankan? (mockup v4 tidak memuatnya) | Ya, rekan dipilih dari outlet yang sama |
| T5 | Nominal Kompensasi per orang | Ambil dari Sheet PROD saat impor (mockup memakai Rp50.000, kode lama default Rp40.000) |
