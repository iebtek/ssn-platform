# Peta migrasi HRD: Apps Script SN-Sistem → ssn-platform

> Dibuat PM 4 Des 2026 dari sesi tanya-jawab owner (Q1–Q13 + tambahan). Sumber fakta: PRD as-built SN-Sistem (`SN-Sistem/docs/modul/*/PRD.md`, verifikasi kode 12–13 Nov 2026) dan `SN-Sistem/docs/STATUS.md` (v48.1, 2 Des 2026). Dokumen ini **peta**, bukan PRD; PRD per modul ditulis saat gilirannya tiba.

## 0. Keputusan owner (3–4 Des 2026)

| # | Keputusan |
|---|---|
| K1 | Alasan pindah: Apps Script **sulit dirawat** (rumus di Sheet rawan rusak, perubahan kecil lama, arsip berisiko). Apps Script **tidak ditambal lagi**; tenaga dipakai untuk migrasi. |
| K2 | Urutan besar: **v1.2 Finance** (C#1, tetap prioritas) → **migrasi HRD** (mulai sekarang, paralel) → modul baru (Inventory Outlet + POS, atau Shopee/TikTok; diputuskan nanti). Menggantikan urutan 25 Nov (HRD paling akhir). |
| K3 | PM menyusun peta ini dulu; setelah siap, **C#2 dan C#3** mulai HRD sejajar Finance. |
| K4 | Pindah **per modul**; Apps Script tetap jalan sampai modul pengganti terbukti. Tidak ada pindah serentak. |
| K5 | Urutan modul: **M1 Data Karyawan → M2 Pengajuan → M3 Logistik/Maintenance/Inventory HO → M4 Absensi → M5 Gaji + Rekap + Payslip → M6 Manajemen User → M7 KPI**. |
| K6 | **Login semua orang pakai akun Google sendiri** (revisi owner 4 Des, menggantikan PIN/tablet/akun outlet). Peran baru **Crew** untuk semua karyawan outlet dan CK (SPV, Wakil SPV, Kasir, Staff sama haknya). Undangan otomatis dari kolom Email (AL) Master_Karyawan, **hanya karyawan Tampil di Web**; email kosong/ganda/bukan Gmail masuk daftar "Perlu dicek HRD", sisanya "hubungkan sendiri" (masuk Google → pilih outlet + nama → HRD setujui). Karyawan baru: masuk Google → Daftar baru → HRD setujui → aktif. HRD boleh mengundang/mencabut Crew. Batas sesi 1 hari seperti pengelola. Menu Central Kitchen hanya untuk peran pengelola. |
| K7 | Selama KPI belum pindah, **Tunjangan KPI diketik manual** di aplikasi baru (melihat skor di Apps Script). |
| K8 | Foto (selfie absen, bukti pengajuan, foto lapangan) di **Cloudflare R2**; foto > 3 bulan dihapus otomatis setelah periode gajinya ditutup. |
| K9 | Data lama: hanya **data induk** dipindah (karyawan, jadwal berjalan, saldo cuti/kompensasi, parameter). Riwayat absen dan gaji tetap arsip di Google Sheet; aplikasi baru mulai dari **periode gaji baru**. |
| K10 | Gaji pindah dengan **masa banding 1–2 periode**: aplikasi baru dan Apps Script menghitung periode yang sama, selisih harus 0 sebelum Apps Script dimatikan. |
| K11 | **Manajemen User** yang lebih proper jadi modul tersendiri (M6), dikerjakan setelah Gaji, sebelum KPI. |
| K12 | **Isi akun Crew** (owner 4 Des): absen dari HP sendiri (selfie + GPS; di luar radius wajib alasan, ditandai); mengabsenkan teman satu outlet atau freelance (selfie orang yang diabsenkan, ditandai "diabsenkan oleh", diperiksa HRD); Perizinan, Banding, Kompensasi + riwayat status pengajuan sendiri; ringkasan absen tim outletnya hari ini; lapor kerusakan; data diri. P58 dan keputusan 72 A memperbarui aturan slip: Crew membuka Payslip saya, dan WA membawa tautan ke menu itu. |
| K13 | Revisi owner 4 Des malam: workspace crew bernama **Team Outlet** (outlet dan CK; bukan "Crew"). Halaman Masuk memakai pola shadcn **login-04**. Menu HRD **Data Karyawan** sekaligus manajemen akun (tanpa kartu angka, tanpa tombol Undang: karyawan Tampil dimigrasikan dan diundang otomatis di hari-H). Semua daftar memakai BilahFilter CK, tanpa tab. Beranda Team Outlet tanpa deretan kotak (opsi di mockup). Mockup menyeluruh M0–M6 (tanpa KPI): `docs/modul/hrd/referensi-mockup/mockup-hrd-lengkap.html`. |
| K14 | Owner 4 Des: nama aplikasi **SN System** menggantikan "SSN Platform" di semua tempat (judul tab, halaman Masuk, Kebijakan Privasi, layar persetujuan Google). Halaman Masuk dibuat sederhana: logo, "Selamat datang", "Masuk ke SN System", tombol Google, "Belum terdaftar? Klik di sini" (→ masuk Google → form Daftar karyawan baru). Panel kanan: judul "Seblak Ngambek" + kalimat **"Everything behind every bowl, in one system."** |
| K15 | Revisi owner 4 Des malam (mockup v5): Beranda Team Outlet **Opsi A** dengan kartu shift bergaya kartu CK (bukan hitam), **tanpa Ajukan cepat**. Fitur baru di migrasi ini: **Broadcast** (pengumuman ke Team Outlet, konfirmasi baca) dan **Panduan** (Peraturan SN + SOP, berversi, wajib baca). Review mockup bagian lain masih berlanjut. |
| K16 | Owner 4 Des malam: Broadcast **hanya di aplikasi** (tanpa WhatsApp); pengirim Owner, Manager, HRD, plus **SPV/Wakil SPV untuk outletnya sendiri**; Broadcast + Panduan dibangun **bersama fondasi M1**; isi Panduan = **tautan PDF Google Drive** (Siapa saja yang memiliki link: Pelihat) yang dibuka di dalam aplikasi, berversi + konfirmasi baca. Noda putih di ujung api maskot dihapus (aset mockup; aset aplikasi menyusul lewat agent). |
| K17 | Koreksi owner 4 Des malam (menggantikan sebagian K16): **SPV/Wakil SPV tidak bisa mengirim pengumuman**, hanya Owner, Manager, HRD. Kartu shift Beranda memakai **gradien kartu angka Beranda CK**. Usulan PM (menunggu ACC): Panduan dari **folder Google Docs yang disinkronkan** (bukan tautan PDF per dokumen), menu Dokumen untuk HRD; mekanisme **Wajib konfirmasi**; **Onboarding karyawan baru** (Peraturan, SOP, tanda tangan SPK, seragam, meeting, grup WA). Fokus berikut: **M0 + M1** saja; modul lain dikoreksi owner setelah M0/M1 berjalan. |
| K18 | Owner 4 Des malam (mockup v7): Dokumen = folder Google Docs privat dibaca **akun robot** (1A), sinkron **manual (Sinkron sekarang) + otomatis seminggu sekali**. Pengumuman wajib yang belum dikonfirmasi **menahan absen pulang** (absen masuk tetap). Status broadcast hanya **Terkirim / Belum konfirmasi / Sudah konfirmasi** dengan ikon; tabel broadcast sederhana tanpa layar detail penerima. SPK: **tanda tangan HRD tercetak di template**, karyawan tanda tangan jari (3B). Tombol Cabut akses / Resign memakai pola tombol Void/Hapus CK. Onboarding diukur per langkah, bukan hari. Kata **Owner diganti Management** di tampilan. Meterai SPK: **tanpa meterai** (1A); aplikasi menyimpan bukti tanda tangan (jam server, akun Google, perangkat, sidik dokumen); meterai dibubuhkan kemudian hanya bila perlu. Label **Owner → Management** juga di aplikasi asli (2A, P14u). **Revisi 5 Des: label Management dibatalkan, tetap Owner.** |
| K19 | Owner 5 Des: label "Management" untuk semua tempat dibatalkan (bisa salah tafsir). Penamaan per tempat: nama peran, Pengguna, cetak (Owner/Manager), pesan Penjualan dan pesan database = **Owner**; halaman Masuk = **HRD**; Kebijakan Privasi = **Management**; fitur HRD baru (pengirim pengumuman) = **Management**. Kode `owner` tidak berubah. |
| K20 | **Owner 7 Des malam (menggantikan K4 dan K5 untuk rantai gaji):** Sheet tidak dipakai lagi setelah pindah, **tanpa jembatan penulisan balik**. **M0, M1, M2, M4, M5 live bersamaan** di awal periode gaji; sampai itu karyawan tetap memakai Apps Script. **M3 menyusul** (tunjangan maintenance/logistik diketik manual di M5 seperti KPI, K7). Urutan membangun: M2 → M4 → M5, lalu M3. Masa banding gaji K10 diganti **uji mundur**: data 1–2 periode lama dari arsip Sheet dimasukkan ke Staging, gaji dihitung ulang, selisih harus 0, lalu pindah sekali tanpa jalan paralel. |
| K21 | **Owner 10 Des:** M3 dikerjakan **bersamaan dengan M2** (tidak lagi menyusul setelah M5). Brief P35–P38. |

## 1. Peta modul

Kolom "Pengguna" memakai peran. "Rumit" = perkiraan PM (S/M/L/XL).

| Modul | Isi di Apps Script sekarang | Data/tab yang diganti | Pengguna | Rumit | Catatan migrasi |
|---|---|---|---|---|---|
| **M0 Fondasi Crew** (bagian dari M1) | Web App satu pintu, kode akses 5 peran (owner, mgr, hrd, log, inv), 8 kode salah kunci 10 mnt, tab Parameter, Stempel/Snapshot | `Parameter`, `Stempel_Log` | semua | M | Peran `crew` di enum `public.peran` (tampil sebagai Team Outlet), undangan otomatis dari Master saat hari-H (K6, K13), layar "Hubungkan akun", workspace **Team Outlet** (K13). Riwayat perubahan pakai tabel audit, bukan tab terkunci. |
| **M1 Data Karyawan** | `Master_Karyawan` (130 baris, **34 Tampil di Web** per 4 Des), daftar/perbarui data sendiri + verifikasi HRD, `Master_Log`, onboarding 7 hari (pengingat hari ke-5), dialog Resign (skema bayar), `Daftar_ID`, Cek_Admin kelompok 3 | `Master_Karyawan`, `Update_Karyawan`, `Master_Log`, `Cadangan_Persetujuan`, `Daftar_ID` | Karyawan (daftar/perbarui), HRD, Finance (baca rekening), Owner | L | Data pribadi (NIK, rekening, e-wallet) → kolom terenkripsi/RLS ketat, tampilan 4 digit akhir. Aturan resign dipakai Gaji (M5): tulis sebagai fungsi domain + tes. Impor awal dari `Master_Karyawan`. |
| **M2 Pengajuan** | Form Perizinan (aturan izin: Sakit/Darurat ≤ H+1, foto wajib, Sakit hari ke-3, Izin pribadi H-?), Banding, Kompensasi (cek ganda, email Finance), verifikasi HRD, email HRD | `Perizinan`, `Banding`, `Kompensasi` (kapasitas 1.000) | Crew (ajukan), SPV/Wakil SPV (Kompensasi), HRD, Finance | M | Crew login Google sendiri (K6). Aturan izin dibaca juga oleh Seblak Berkah dan alpa → fungsi domain bersama. Risiko lama "arsip mengosongkan pengajuan Menunggu" hilang karena tidak ada arsip kosongkan tab. |
| **M3 Logistik/Maintenance/Inventory HO** | Berangkat/Tiba rute (foto, GPS, jam server, offline), Lapor Kerusakan (tanpa kode) → validasi Owner → tangani → verifikasi, SLA cek 30 mnt + email, Request Jemput Barang (pengecualian diterima otomatis 3 hari), `Parameter_Rute` | File "KPI & Log HO": `Log_Berangkat`, `Log_Tiba`, `Log_Kerusakan` (3.000 baris), `Log_Request_Barang`, `Parameter_Rute` | Logistik, Inventory HO, crew outlet (lapor), Owner/Manager | L | Butuh antrean offline di HP. Pengecekan SLA 30 mnt → cron Supabase (pg_cron) atau Cloudflare cron. Nominal tunjangan per laporan dibaca KPI (M7) dan Gaji HO (M5). Foto 60 hari → ikut K8. |
| **M4 Absensi** | Absen tablet outlet (sekarang; di aplikasi baru dari HP crew sendiri, K12) (layar OFF/SETUP/ROSTER/AKSI/DONE, selfie wajib, GPS opsional + alasan, antrean offline), dashboard HRD, isi pulang, periksa foto (OK/Tolak), Freelance (tarif, maks 12 jam, bulat 500, verifikasi HRD+Finance), Jadwal + Jadwal_Versi + Tangga/Template/PDF, Absen ditolak, alpa CK, jam CK berlaku per tanggal (v47), Transparansi CK (v48) | `Data_Absen` (1.000 baris, ±38 orang/hari), Sheet foto, `Absensi_Bersih` (rumus), `Freelance`, `Master_Freelance`, `Jadwal`, `Jadwal_Versi`, `Jadwal_Log`, `Atribut_Log` | Crew, HRD, Finance, Owner/Manager | XL | Selfie → R2 (K8). Aturan jam (pembulatan, telat, lembur per menit, jam CK per tanggal) sekarang di **rumus Sheet** → wajib ditulis ulang sebagai fungsi domain + tes dengan contoh nyata. Absen jalan paralel 1 periode; absen dari HP crew sendiri (K12). |
| **M5 Gaji + Rekap + Payslip** | Siapkan periode, `Rekap_Gaji` outlet, `Input_Bulanan`, Gaji CK (tarif, transport, makan, atribut, loyalitas), Gaji HO `Rekap_HO` 47 kolom (skema Tetap/Akumulasi, 70/30, TF 1 tgl 5 + TF 2 tgl 15, beban outlet, resign), Seblak Berkah + `Seblak_Alpa` (voucher, alpa pengganti v48.1), PDF Transparansi, PDF Payslip, Status TF, arsip periode | `Rekap_Gaji`, `Rekap_HO`, `Input_Bulanan`, `Payslip`, `Transparansi`, `Seblak_Berkah`, `Seblak_Alpa`, `Snapshot_*` | HRD, Finance, Owner, semua karyawan (slip) | XL | Rumus HO dan CK **dihasilkan kode** (`hoFormula_`, `ckRumus*`, `Perbarui_sheet.js`) → bisa dibaca; rumus outlet `Absensi_Bersih`/`Rekap_Gaji`/`Transparansi` sebagian hanya di Sheet → PM ambil dari Sheet PROD (lihat T2). Masa banding K10 memakai pendekatan "golden master" (PRD `uji-rumus-gaji`). Tunjangan KPI manual (K7). Bisa kelak terhubung ke Finance/Wallet (pembayaran gaji). |
| **M6 Manajemen User** | Kode akses per peran di Parameter; undangan Google + peran di ssn-platform (layar Pengguna, Owner) | `Parameter` (kode), `public.undangan` | Owner, HRD | M | Lebih proper: daftar semua akun dalam satu layar, peran ganda/akses per workspace, nonaktifkan saat resign (tersambung M1), riwayat masuk dan perubahan akses. |
| **M7 KPI** | `Master_KPI` (31 KPI, 4 divisi), KPI Logistik/Maintenance otomatis dari log, KPI Finance/HRD isian manual, KPI Operational Development dari brief bulanan (jam real), bulan Final, Ambil skor → `Rekap_HO` | File "KPI & Log HO": `Master_KPI`, `KPI_*`, `Ringkasan_Payroll`, `Brief_KPI` | Owner, Manager, HO | L | Setelah pindah, Tunjangan KPI di M5 terisi otomatis (mengakhiri K7). |
| **Lain: Import Majoo** | Dialog ringkas penjualan Majoo → `Majoo_Omzet`, `Import_Log` (sebulan sekali untuk `Analisis_Tim`) | `Majoo_Omzet`, `Analisis_Tim` | HRD/Owner | S | **Tidak ikut** (T3): tetap di Apps Script sampai POS sendiri jalan, lalu dihentikan. |

## 2. Bergantung satu sama lain

- M1 dipakai semua modul (ID karyawan, outlet, jabatan, status resign).
- M2 dibaca M4 (alpa, izin) dan M5 (Seblak Berkah, potongan).
- M3 dibaca M5 (tunjangan maintenance per laporan) dan M7 (skor).
- M4 dibaca M5 (jam, lembur, alpa).
- **Masa peralihan**: selama modul hilir masih di Apps Script, data dari modul yang sudah pindah harus sampai ke Sheet (contoh: Perizinan baru diisi di aplikasi, tapi Seblak Berkah masih di Sheet). Pilihan teknis per modul (ekspor terjadwal ke Sheet, atau HRD salin satu tombol) ditetapkan di brief tiap modul; PM yang memutuskan.

## 3. Pola teknis yang dipakai ulang

- Satu skema Postgres `hrd` (seperti `ck`), RPC + RLS, uji `supabase test db` + Playwright 360/1280 + WebKit 360.
- Aturan hitung (izin, jam, lembur, gaji, resign) di `packages/domain` sebagai fungsi murni + tes contoh nyata dari PRD as-built.
- Foto lewat R2 (K8), kompres di peramban seperti sekarang.
- Email notifikasi (HRD, Finance, Logistik) lewat layanan email; dipilih di brief M2.
- Cetak PDF Transparansi/Payslip memakai pola cetak CK (kop, A4).

## 4. Langkah berikutnya

1. Rumus Sheet (T2): **selesai 4 Des**, teks rumus di `docs/modul/hrd/rumus-sheet/`.
2. **Aturan tiap modul (owner 4 Des)**: PM menulis PRD breakdown + mockup (pola layar CK/Finance) → owner review dan ACC → baru brief ke agent. Tidak ada modul yang langsung dikodekan.
3. Mockup login Crew v1/v2 **ditolak owner** (meniru tampilan Apps Script). Diganti mockup menyeluruh M0–M6 dengan design system CK: `docs/modul/hrd/referensi-mockup/mockup-hrd-lengkap.html` (v4, 4 Des), **menunggu daftar revisi owner**. Struktur Sheet pembanding: `docs/modul/hrd/struktur-master-hr.md`.
4. **PRD M0+M1** ditulis 4 Des: `docs/modul/hrd/PRD-M0-M1.md` (**ACC owner 4 Des**: pendaftar boleh masuk, Manager lihat tanpa data rahasia); P15a ke C#3.
5. Setelah ACC, brief P15a/P15b untuk C#2/C#3.

## 5. Terbuka

| # | Pertanyaan | Status |
|---|---|---|
| T1 | Absen di tablet outlet bersama: pilih nama + selfie, atau nomor + PIN? | **Diputuskan ulang 4 Des**: tidak ada tablet bersama; absen dari HP crew sendiri dengan login Google (K6, K12). |
| T2 | Rumus outlet yang hanya ada di Sheet PROD (`Absensi_Bersih`, `Rekap_Gaji`, `Transparansi`) | **Selesai 4 Des**: owner unduh .xlsx, PM ambil teks rumus saja (tanpa nilai) → `docs/modul/hrd/rumus-sheet/rumus-master-hr.txt` (2.200 baris, 24 tab berumus). Dibaca saat PRD M4/M5. |
| T3 | Import Majoo + `Analisis_Tim` ikut migrasi? | **Diputuskan 4 Des**: tidak ikut, berhenti saat POS sendiri jalan. |
| T4 | Siapa yang memakai Gaji HO di aplikasi baru untuk transfer: Finance di workspace Head Office (Keuangan, v1.2) atau menu HRD? | Owner, saat PRD M5 |
