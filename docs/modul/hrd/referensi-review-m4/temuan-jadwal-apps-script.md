# Jadwal di Apps Script SN-Sistem (dibaca dari kode, 10 Des 2026)

Sumber: `SN-Sistem/src/config/Spec Jadwal.js` (rumus sheet, dibuat otomatis), `src/attendance/Pasang Jadwal.js`, `Jadwal Tambahan.js`, `Jadwal.js`, `Absensi.js`, `src/tools/Perbarui_sheet.js:63-72` (Panduan). Nilai di sheet asli bisa beda dari spec (mis. batas omzet Tangga) — cek ke sheet Owner sebelum migrasi.

## Tab Jadwal
- Pola **mingguan per orang**: Sen–Min berisi 1 (masuk) / 0 (libur), berulang tiap minggu. Tidak ada jam shift per orang.
- 5 blok outlet × 14 baris: Outlet, ID (dropdown Master), Nama/Jabatan/JK (otomatis), Sen..Min, total hari, Peringatan, Info, Versi.
- HRD mengetik langsung di sheet. onEdit (`Jadwal.js:57-145`) mencatat versi: tanggal **Berlaku mulai** (D3, hari ini atau nanti; mundur diabaikan → pakai hari ini, masa lalu lewat Perizinan/Banding), **alasan** (D4), ke Jadwal_Versi (Berlaku mulai … Berakhir) dan Jadwal_Log (jam, siapa, outlet, ID, perubahan, alasan).
- Tanggal merah diisi manual (maks 10).
- PDF jadwal per outlet (`Jadwal Tambahan.js:340-375`).

## Peringatan (tidak memblokir)
Per orang: ID tidak ada di Master; ID dobel; status Master bukan "Tampil"; SPV/Wakil SPV wajib masuk Jum, Sab, Min; lebih dari 6 hari/minggu; (opsional) 5 hari kerja → 2 hari libur sebaiknya berurutan. Info: JK kosong; outlet beda dengan Master; "6 hari/minggu".
Per outlet: SPV + Wakil < 2 orang; ada hari tanpa SPV/Wakil; Jumat tanpa perempuan (bila outlet punya perempuan); hari tanpa Kasir (opsional, default mati); **Kurang orang** dibanding kebutuhan dari omzet.

## Template_Pola
Contoh pola 3–9 orang (SPV, Wakil SPV, Cashier, Crew). Disalin manual oleh HRD sebagai titik awal; tidak membuat jadwal otomatis.

## Kebutuhan orang dari omzet
- Majoo_Omzet: omzet harian per outlet (impor Majoo "Sales Details" atau manual), kolom Abaikan.
- Tangga: batas omzet 3 orang Rp1.700.000; 4–9 orang = batas × pengali (≈2,4 / 3,2 / 4,0 / 4,9 / 5,9 / 7,1 juta), dibulatkan 100.000. Butuh = MIN(9, 3 + jumlah batas ≤ omzet). Tanggal merah × 1,3.
- Analisis_Tim: rata-rata omzet per hari-dalam-minggu bulan lalu (tanpa hari 0, Abaikan, tanggal merah) → kebutuhan orang per hari; dibanding jadwal aktif.

## Validasi_Jadwal (sesudah kejadian, hanya laporan)
Per orang per tanggal: OK (terjadwal & hadir); TK (tukar jadwal disetujui); IZ (izin tidak masuk disetujui); TP/LP (tukar/lembur menunggu); AL (terjadwal, tidak hadir, tanpa alasan); LB (lembur disetujui); EX (hadir di luar jadwal). PERLU DICEK = AL + EX + TP/LP. Tidak mengubah gaji; dibekukan bulanan (Kunci_Validasi).
Hadir = absen bersih, atau Banding "Tidak Absen" disetujui.

## Rencana_Gaji
Rencana biaya = hari terjadwal × (tarif jam × jam maks) + transport + makan + tunjangan jabatan; dibanding Rekap_Gaji.

## Absen memakai jadwal
- Absen web membaca **grid Jadwal sekarang**, bukan versi → perubahan bertanggal nanti sudah berlaku hari ini (celah).
- **Telat** tidak dari jadwal: jam masuk tetap per outlet (parameter, CK beda). Pulang cepat: dibanding jam tutup outlet (default 21.45), toleransi 30 mnt.
- Lembur outlet = hari Perizinan "Lembur" disetujui × tunjangan lembur.

## Tambahan 10 Des: Analisa kebutuhan tim (dicek ke salinan sheet lokal)
- Tangga global, semua outlet sama: C20 = Rp1.700.000 diisi manual; ambang orang 4–9 = CEILING(C20 × kelipatan, 100.000) → 3:1,7 jt · 4:2,4 · 5:3,2 · 6:4,0 · 7:4,9 · 8:5,9 · 9:7,1 jt. Butuh = MIN(9, 3 + jumlah ambang C20:C25 ≤ rata-rata) → ambang 7,1 jt tidak pernah dipakai (≥5,9 jt langsung 9 orang). Rata-rata < 1,7 jt = 3 orang. [Tangga!B20:C26, Analisis_Tim!B32]
- Faktor tanggal merah 1,3 (per outlet, semua 1,3); tanggal merah keluar dari rata-rata; tambahan orang di tanggal merah = lembur lewat Perizinan, pola tidak diubah. Daftar tanggal merah masih kosong. [Tangga!B13:B34, Analisis_Tim!A106]
- Acuan = 1 bulan penuh sebelum bulan target (Bulan berjalan/Bulan depan), rata-rata per hari-dalam-minggu Sen–Min, tanpa omzet 0, Abaikan, tanggal merah. [Analisis_Tim!B4:H18]
- Omzet: Majoo_Omzet satu baris per tanggal × 5 outlet (Loceret, Warujayeng, Kaliombo, Pare, Caruban), impor Majoo "Sales Details" atau manual, kolom Abaikan. Data saat ini hanya Okt 2026. CK tidak ikut. [Majoo_Omzet!A4:L4, Kode src/import/Import.js:57-108]
- Hasil: butuh vs terjadwal per hari (Terjadwal = semua baris Jadwal outlet: SPV, Wakil, Kasir, Staff; freelance tidak dihitung), Power = orang-hari per minggu, roster ideal ROUNDUP(Power/5) dan /6 dibanding roster aktif, catatan Kurang/Lebih/Pas; rincian harian bulan target memakai Jadwal_Versi; ringkasan hari kurang/lebih. Hanya per hari, tanpa shift/jam. [Analisis_Tim!I32:N32, B50, baris 62–85]
- Contoh Loceret (acuan Okt): rata-rata Sen–Min 2,27/2,06/2,03/2,00/2,21/3,06/3,73 jt → butuh 4,4,4,4,4,5,6; terjadwal sama; Power 31 → ideal 7 orang (5 hari kerja), aktif 6 → "Kurang 1 orang (cukup jika sebagian kerja 6 hari)".
- Ketidakcocokan: spec di kode masih versi lama (≈1,5 jt + % tambahan) yang bisa menimpa sheet bila dipasang ulang; catatan sebelumnya yang menyebut ambang 7,1 jt dipakai keliru.
