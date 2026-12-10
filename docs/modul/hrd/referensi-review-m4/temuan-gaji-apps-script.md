# Jam kerja, periode gaji, Input bulanan, payslip di SN-Sistem (dibaca 10 Des 2026)

[K] = dari kode SN-Sistem, [D] = dari PRD as-built/tangkapan Owner, [I] = dugaan. Sebagian besar rumus gaji (Absensi_Bersih, Rekap_Gaji, Transparansi, isi Payslip outlet, Cek_Admin grup 1–5) hanya ada di Google Sheet, bukan di kode (`docs/modul/rekap-gaji/PRD.md:5`). Nilai pasti dicek ke sheet PROD sebelum implementasi.

## Jam kerja
- Tidak ada shift per orang. Jadwal = pola hari 1/0 per orang; jam per jenis outlet. Satu pasang masuk/pulang per hari. [K]
- Jam masuk (Absensi_Bersih kolom Q) [D]: Masuk Sebagian (izin) dulu; CK = 07:00 (sejak 17 Nov 2026; sebelumnya 07:30); outlet yang namanya cocok kata kunci (dugaan Kaliombo) = 10:15; outlet lain = 09:45.
- Jam pulang normal per outlet (Parameter › Titik kolom E): default 21:45; Kaliombo 22:15; CK 15:00 (sebelumnya 15:30). [K]
- Telat: toleransi 5 mnt (tepat 5 mnt tidak didenda); denda ringan Rp5.000, berat Rp25.000 bila > 20 mnt; denda ×2 bila > 5 kali/bulan; masuk ≥ 20:00 dianggap salah catat. [D]
- Pulang cepat: pulang < jam pulang outlet − 30 mnt (override per outlet; CK 0). Wajib pilih Sakit (alasan opsional) / Izin (alasan ≥ 3 huruf); hanya ditandai, tanpa denda. [K]
- Jam dibayar maks 12/hari; ≥ 11,5 dibulatkan 12. Tarif outlet Rp4.000/jam. Lembur outlet = hari lembur × Rp10.000. [K/D]
- CK: Rp5.000/jam, transport Rp7.500, tanpa denda atribut; lembur per menit setelah jam pulang (+ menit telat), maks total 12 jam, Rp6.500/jam; datang lebih awal tidak dibayar; Banding "Tidak Absen" CK dibayar 8 jam. [K]

## Alur periode gaji (menu "Payslip SN")
0 Impor Majoo → 1 Siapkan periode (daftar Rekap dari absen + karyawan Tampil tanpa wajib absen; tawarkan Tidak tampil untuk yang idle) → 2 PDF Transparansi per outlet (tgl 2; banding sampai tenggat, telat ditandai tapi tidak diblok) → Input bulanan (sebelum tgl 15) → TF1 tgl 5, TF2 tgl 15 (Finance tandai Sudah; TF1 dibekukan, selisih dikoreksi lewat Potongan lain) → 3 PDF Payslip saat TF2 → 4 Arsip & periode baru. [K]
- Pembagian TF: normal TF1 100% pokok; Probation 70/30; resign mendadak/dikeluarkan 0 di TF1. TF2 = tunjangan + sisa pokok − selisih − potongan. [K/I]
- Cek_Admin: TOTAL TEMUAN + 8 grup (Absensi; Izin/Lembur/Banding; Data karyawan & resign; Input bulanan; Rekening & transfer; Freelance/Kompensasi; Seblak Berkah; Payroll HO). Hanya peringatan. [K]
- Hanya karena Sheet (dibuang di web): salin daftar Rekap/Input, arsip spreadsheet + kosongkan tab, sembunyikan baris untuk PDF, snapshot, batch PDF 75 detik, tambal rumus, cek konsistensi ID/baris.
- Kontrol bisnis (dipertahankan): tinjau karyawan idle, verifikasi Perizinan/Banding/Update data, Transparansi + tenggat banding, status TF oleh Finance + TF1 dibekukan, cek rekening, cek TF2 minus, tutup/kunci periode.

## Input bulanan (manual per orang per bulan)
- Check Point (Rp): bonus checkpoint outlet, nominal manual [I]; bukan CheckPoint sopir Logistik.
- Selisih stok (Rp): beban selisih stok dari cek stok luar [I]; bisa dari stok opname outlet kelak.
- Cek atribut: Atribut_Log sudah mencatat pelanggaran bertanggal; Rekap menghitung jumlah × Rp5.000 (CK 0). [K/D]
- Bonus/Penyesuaian (+) dan Potongan lain (−, juga dipakai koreksi TF1). [K]
- Setor tunai dan Loyalitas sudah jadi nominal tetap di Master. [K]
- Arti resmi kolom CP dan Selisih di Rekap masih "TBD" (`rekap-gaji/PRD.md:143`).

## Payslip PDF
Tab "Payslip": pilih orang, sembunyikan baris kosong, ekspor A1:E sebagai PDF A4 portrait, Arial 10, link ke Drive, kirim WA manual lewat tautan api.whatsapp.com dengan templat. Identitas (nama, ID, outlet, jabatan, skema), baris pendapatan/potongan (isi persisnya hanya di Sheet), TOTAL GAJI DITERIMA (TF1 + TF2) biru tua, blok HO, RINCIAN KETERLAMBATAN 10 baris. [K/Sheet]

## Gaji HO (backlog)
Rekap_HO; skema Tetap atau Akumulasi tugas (6,5 jam × hari standar); pokok 70% TF1, 30% TF2 + tunjangan KPI + maintenance + lembur; biaya HO dibagi % ke outlet.

## Tambahan 10 Des: isi tab Payslip dan Input_Bulanan (salinan sheet lokal, periode Nov 2026)
**Mode payslip** (Payslip!J2:J4): baris di Rekap_Gaji → Outlet/CK; baris di Rekap_HO (total ≠ 0) → HO; keduanya → gabungan. Outlet vs CK hanya beda rumus (kata kunci "Central Kitchen", Parameter!B54), bukan baris berbeda.
**Urutan baris (Outlet/CK)**: judul SLIP GAJI KARYAWAN + "Dokumen Rahasia" → bar Periode → identitas (Nama, ID, Outlet, Jabatan, Status gaji, Dicetak) → KEHADIRAN (Hari hadir, Jam kerja dibayar, Telat kali denda, Hari lembur) → TRANSFER 1 tgl 5: Gaji pokok (jam × tarif; outlet 4.000, CK 5.000, atau tarif khusus), Potongan denda telat (×2 bila lewat batas), Potongan denda atribut (n × 5.000), Penyesuaian skema (opsional), TOTAL TF1 → TRANSFER 2 tgl 15: Transport (hari × 4.000; CK 7.500), Uang makan (hari × 10.000; CK "Tidak ada uang makan"), Tunjangan jabatan, Tunjangan lembur (hari × 10.000; CK jam lembur × 6.500), Setor tunai, Check Point, Tunjangan loyalitas, Bonus/penyesuaian lain, Sisa gaji pokok (opsional: Probation/Dikeluarkan/Resign mendadak), Potongan tanggungan selisih stok ("Dibagi tim outlet sesuai hari masuk"), Potongan lain, TOTAL TF2 → TOTAL GAJI DITERIMA → RINCIAN KETERLAMBATAN (maks 10 baris: tanggal, jam masuk, menit, denda, Dikenakan/Dibatalkan banding; "+ n kejadian lain").
**HO murni**: judul + identitas + blok GAJI HEAD OFFICE (pokok 70% TF1, 30% TF2, Tunjangan KPI, Tunjangan maintenance, Lembur, Penyesuaian lain, Total TF1/TF2 HO, TOTAL); tanpa Kehadiran/Keterlambatan. **Gabungan**: Outlet/CK dengan SUBTOTAL, lalu blok HO + Subtotal HO + TOTAL gabungan, lalu Keterlambatan.
**Baris disembunyikan** bila kosong/opsional (`config/Config.js:70`, `core/Code.js:1174-1178`, `payroll/HO.js:649-686`).
**Input_Bulanan**: satu baris per ID per periode: Setor Tunai (disembunyikan, tak dipakai; kini tetap di Master), **Check Point**, **Tanggungan Selisih Stok**, Cek Atribut (dropdown Sudah/Belum, hanya dicek Cek_Admin, tidak memengaruhi uang), **Bonus/Penyesuaian (+)**, **Potongan Lain (−)**, Catatan. Semua diisi manual per orang; pembagian selisih stok per hari masuk dihitung admin di luar sheet. Nov 2026 belum terisi. Nilai tetap bulanan (tarif khusus, tunjangan jabatan, loyalitas, setor tunai) ada di Master_Karyawan. Atribut dari Atribut_Log. Input HO (KPI, maintenance, penyesuaian, jam tugas) langsung di Rekap_HO. Seblak Berkah dan Kompensasi tidak masuk payslip.
- Periode absen/gaji = bulan kalender (`SN-Sistem/src/core/Code.js:174-182` periodeAwal_ tgl 1, periodeAkhir_ akhir bulan): Periode November = absen 1–30 Nov, TF1 5 Des, TF2 15 Des.
- Denda ×2: Rekap_Gaji!O5 = SUMIFS(denda telat) × IF(jumlah telat N5 > P_KaliLipat (Parameter!B16 = 5), 2, 1) → bila telat > 5 kali sebulan, **seluruh** denda telat bulan itu ×2 (bukan mulai kejadian ke-6).
