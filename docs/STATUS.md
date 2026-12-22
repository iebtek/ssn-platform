# STATUS — SSN Platform

> Berkas ini hanya **kondisi sekarang** (maks ±60 baris). Riwayat lengkap s.d. 9 Des ada di [arsip](status-arsip/STATUS-sd-2026-12-09.md). Aturan menulis: entri baru ganti yang lama di bagian yang sama; yang sudah selesai pindah ke arsip bulan berjalan (`status-arsip/2026-12.md`), bukan ditumpuk di atas.
Terakhir diperbarui: 22 Des 2026 WIB. Mode malam OFF. Production belum dirilis.

## Kondisi sekarang
- **P127 (BUG-70…76) dan P128 lulus uji Owner di Staging 22 Des**, dengan satu pengecualian: BUG-77. P128 di `5e954639` (CI main #50782358584, migrasi #50782358375 dan build Staging hijau). Production belum dirilis.
- **BUG-77** `LOCK` 22 Des · [Popup detail pengajuan](brief/bug/BUG-77-popup-pengajuan-saya-belum-rapi.md), mockup disetujui, dikerjakan C#1.
- **OUTLET-O1** `LOCK` 22 Des, khusus PRD dan mockup. PRD disetujui Owner 22 Des, mockup sedang dibuat di cabang draf (tidak digabung). Development butuh mockup disetujui dan Lock per irisan.
- **P130** disetujui Owner 22 Des · [Ponytail per agent](brief/P130-ponytail-per-agent.md), C#6. Bawaan mati, uji di satu agent setelah dipasang.
- **Digabung ke `main` 18 Des (CI cabang hijau; belum ada catatan Passed Owner):** P119 Pembayaran karyawan (`24837b39`, #50169826612); P121 Pengambilan barang dan Surat Jalan 80 mm (`e606dc9c`, #50167450139); P125 batas waktu job Chromium 24→40 menit (`5ce4971b`, #50182288370); P120 Pembayaran Supplier dan Pengaturan Wallet (`4dee7b56`, #50192035454, perbaikan loader `3c9ddea3`); P122 Kompensasi dan Data diri sensitif (`6a01b812`, #50209855449); P124 Beranda Head Office (`b0e26075`, #50201754702); P123 Segmen terpilih hitam (`2550aa2d`, #50233188876); P127 paket revisi UI dan HRD BUG-70…76 (`8aee4471`, CI cabang #50268713076, CI main #50273454857 dan migrasi #50273454885 hijau).
- **Menunggu uji Owner di Staging:** P119–P124. Keputusan Owner 18 Des: Kompensasi pribadi wajib Tampil di Web aktif; duplikat milik orang lain ditolak tanpa nomor pengajuan.
- **P126 dan P129** selesai teknis: P126 `df854440`, P129 `4090f1a6` (CI cabang #50492381325). CI main #50782358584, migrasi dan build Staging hijau pada `5e954639`. Bukan Passed Owner.
- **Audit G1–G4 selesai teknis** (P118 `a4501505`, hanya dokumentasi). Laporan awal [Markdown](audit-g1-g4-2026-12-17.md) dan [PDF](audit-g1-g4-2026-12-17.pdf); laporan akhir before-after menunggu keputusan Owner. Tindak lanjut M1–M9 tidak dijalankan tanpa brief dan Lock baru (Owner 17 Des: fokus pengembangan sistem).
- **CMD-01** · LOCK fase 3–4 · 21 skill global dan 8 panduan lokal terpasang. Teks awal 23.066 → 8.834 token pembanding (−61,7%); validasi perilaku sebagian. Bukti `../alat-pm/CMD-01-validasi-lokal.md`, cadangan privat di sebelahnya.
- **P108 · Audit pasca-P106** · Digabung `3a8a610f`, review, 41/41 tes tambahan, TS ketat dan CI cabang #49812909331 hijau. Logo 1280 terverifikasi setelah gabung. Dua skenario stok tetap dilewati. CI main #49818575424, migrasi #49818575389 dan build Staging hijau.
- **P106** · Owner menyatakan lulus seluruhnya di Staging 16 Des: Freelance Owner dan draf Komponen Gaji. `bbb6c211`, CI main #49800902089, migrasi #49800902146 dan build Staging hijau. BUG-68/69 ikut lulus. Production belum dirilis.
- **Cadangan 16 Des**: `CADANGAN_RUNNER=github`, manual Staging #49769871343 sukses. Jadwal berikutnya, uji pulih, dan cadangan Prod belum terbukti. Prod tetap nonaktif.
- **Lulus uji Owner di Staging 16 Des:** P97, P98, P99, P101, P102, P103, P104, P105, P106 (BUG-68 dan BUG-69).
- **Menurut panel masih menunggu uji Owner:** P46, P48, P49, P51, P52, P54–P57, P59, P76, P86, P89, P94, BUG-11. Belum dicek mana yang sudah tercakup tugas yang lulus.
- **Lulus uji Owner di Staging menurut panel:** P84, P87, P88, P90 dan P91. Izin pengisian data contoh P87 dan P90 sudah terpakai.
- **P92** (`7380e626`) sudah di `main`, bersama P94 (`9ca087b0`), P95 (`b45c7982`) dan P96 (`2e83d469`). P93 selesai di panel alat.
- **CMD-02** · Panduan `malam.md` lintas model dan `/night-mode` diperbarui. Penulisan skill terpisah `/night-plan` ditolak, belum terpasang. Status aktual hanya di alat Orchestrator privat.
- **P89** · BUG-45…51, Alur 1 dan 2 Putaran 1. Gabung `40285b30` di Staging (CI main #49313190498 hijau), menunggu uji Owner. Angka peringatan mengikuti Rekap absen. Sampaikan beda Beranda di DEV-P89 sebelum uji.
- **P86 digabung ke main** · BUG-31…37. Izin lintas Outlet diperbaiki `ab196c98` (5 kegagalan awal, 3.404 tes SQL lokal lulus). CI #49149549030, main sebelumnya #49150693159 dan tinjauan Orchestrator serta peninjau cadangan (Codex) lulus. Owner memberi izin eksplisit setelah penolakan. Gabung `a555d17d`, migrasi 08600 lalu 08601, C#2 Siaga. Migrasi Staging #49152041031, CI main #49152040997, dan Workers Builds stag sukses pada gabungan `a555d17d`. Kedua rute HTTP 200 dan penanda P86 sudah tampil. Uji ulang Alur 2 Putaran 1: Owner memberi feedback P86 pada 14 Des 02.37 WIB (#424 Beranda, #425 merah Batalkan rencana), masuk BUG-50/51 di P89. Belum ada konfirmasi lulus seluruh Jadwal.
- **Menunggu uji Owner di Staging:** P49/P50 setelah revisi P76 (`828472be`, CI `49040064969`, migrasi `49040064875` hijau); P54 periode dan rekap gaji (`766d7de3`, CI `49041778190`, migrasi `49041778218` hijau); P56 Seblak Berkah (`09b7b328`, CI dan migrasi hijau); P48 (`9aecc34f`) serta unggah Majoo BUG-19. P51 sudah di `main` (`42b9d766`).
- **P55 siap uji Owner di Staging** (`7d6566c8`, CI `main` `49062119335` dan migrasi `49062119321` hijau). Uji konflik dua sesi dan migrasi P54 → P55 masuk CI lewat P111; bukan pengganti uji Owner.
- **P57 siap uji Owner di Staging** (`805ffcf0`, cabang `d9bc1411`; CI `main` `49063505357` dan migrasi `49063505321` hijau, 11:03 WIB; tinjauan ulang tanpa penghalang). Slot C#2 dan C#3 sudah dilepas (13 Des 17.42).
- **P81** digabung (`8b928349`) dan terpasang di Monitoring Dashboard (cadangan `alat-pm/cadangan-pra-P81/`), menunggu Owner melihat panel. P60 tetap Draf.
- **P58** Payslip, PDF dan WA siap uji Staging (`263096f6`, CI `49109563560`, migrasi `49109563599` hijau). Keputusan Owner: tidak ada bonus sesudah TF 2 dibayar.
- **P83** (`LOCK P83`): C#1 selesai dan dilepas. Revisi Berkah, banding, foto dan CI ditinjau ulang tanpa penghalang, CI `49124000303` hijau di `7cd19e91`. Gabung `9af4a64c` ±22.11 WIB. CI main `49126066342` dan Staging `49126066219` hijau.
  - Owner menjalankan `cek` saja, #49129558918 sukses 22.44 WIB, data contoh masih nol. Semua lokasi aktif, periode terbuka, jam dan denda tersedia. Perkiraan dampak rekap lama: Nov 28, Des 26 (tidak dijumlahkan). Owner 1 A, 2 A: isi satu kali di Staging dengan dampak tersebut, tarif umum Nov tetap kosong, uji gaji Des. Izin tertulis satu kali dipakai #49131402144 (23.01). Gagal HTTP 403 pada Storage P83 / Management API sebelum unggah dan sebelum tulis DB. Tidak ada data masuk dari proses ini. Prioritas Owner 14 Des: data untuk Alur 4. P83 mencakup pengajuan, tidak mengisi Maintenance/Logistik. Akses masih tertahan, jangan ulang `isi` tanpa izin baru. Jangan tutup periode atau bayar voucher contoh. Akses Storage Staging hanya untuk gambar contoh disetujui Owner. Freelance dan satu contoh pembeda rekening ditunda (backlog); semua contoh tanpa rekening.
- **P84** BUG-20…30 Alur 1: 4 temuan selesai, tinjauan ulang tanpa penghalang, CI `49131748614` hijau di `3eda0121`. Gabung `1607b066`, Staging `49133421981` hijau, CI main `49133422014` dan Workers Builds stag hijau. Uji ulang Owner Putaran 1 (belum OK). Uji Batal sebelum menimpa berkas valid. Exception BUG-20 / #414: 29 tampilan di Chrome lokal, kontrol melewati tepi awal di 20 (1280×720) dan 25 (360×800), jarak akhir ≥16 px sesudah gulir. Audit belum mencakup semua layar, belum diperbaiki. Alur 1 Putaran 1: popup #423 disetujui 1 A/2 A/3 A di Hub lokal dan `audit-popup-alur1-putaran1.md`, termasuk keputusan sejenis yang terbukti berbeda. Empat usulan lain belum disetujui final, paket belum Locked. Pemulihan Tampil di Web oleh HRD setelah penutupan belum ada di layar, keputusan terpisah.
- **P85** `LOCK P85` · revisi `43be93d6` lulus CI `49135242986` dan tinjauan ulang, gabung `282e8a3b`, C#1 dilepas. Tanpa uji layar Owner. Staging `49135800723` hijau. CI main `49135800748` percobaan 1 gagal Chromium: tes Jumlah kemasan menemukan dua tombol Buat Rencana. Percobaan 2 hijau. Diagnosis baca saja #49139103179: metadata proyek HTTP 200, daftar metadata kunci HTTP 403, penyebab spesifik belum diketahui. Izin diagnosis satu kali habis; langkah data dilewati. Tanpa ubah izin, isi ulang P83 atau akses Prod.
- **Uji Owner** satu akun: akses saat ini masih membatasi putusan foto, hari dan Freelance ke HRD. Verifikasi pengajuan bisa diputus Owner.

Mockup Wallet, M0–M3 dan M4–M6 lokal untuk review visual Owner. 10 Des: bagian M3 direvisi lagi (Setujui/Tolak di tabel dan massal, kartu ringkasan berisi tabel, nominal tunjangan, Simpan draf, Diantar ke + Alamat lain); aturan memilih Switch/Toggle/Select masuk design hub; draf `docs/modul/hrd/PRD-M3.md`. Revisi kedua 10 Des: tabel HP di kartu ringkasan ikut digeser, kartu bisa dibuka-tutup, centang massal hanya baris yang bisa diputuskan, tombol cukup Simpan, jam mulai dari Simpan draf pertama; pengiriman di luar jadwal masuk Perlu dicek (Owner: dihitung bila disetujui); tiga Sheet disalin ke `data-sumber/` (tidak ikut git). Belum ada izin implementasi.
- **P35 + BUG-17** digabung ke `main` (`3807369d`, 10 Des 05:05, mode malam), CI main #48416535199 + migrasi Staging hijau. **Menunggu uji Owner di Staging.** Catatan malam lengkap: `../alat-pm/catatan-malam.md`.

## Menunggu Owner
- **P21k, P22, P22b** OK Owner 9 Des. Wajib sebelum Prod (P21k): cek baca-saja pengelola/Owner tak tertaut tidak ikut tertutup loginnya.
- **P24** Sumber Dokumen (orchestrator#2): digabung ke `main` (`96f132cc`, OK Owner 9 Des). CI main `48173685618` hijau, Migrasi ssn-staging `48173685550` hijau. **Menunggu uji Owner di Staging.** Akun robot Google (proyek Google Cloud `ssn-platform`, kunci di Secrets ssn-staging) terbukti: Uji link folder Drive nyata berhasil 9 Des. Staging masih `DOKUMEN_MODE=contoh` (Sinkron memakai data contoh). Sinkron Drive nyata dan Template SPK terbukti jalan di Staging (9 Des). SPK asli Owner (10 kolom isian) menunggu dipasang di Sumber Template SPK. Belum terbukti: jadwal sinkron di Staging, printer, iPhone. Owner perlu dokumen template SPK di Drive; kolom baru SPK jangan dipakai di dokumen asli sebelum P24 naik Prod. Catatan rilis: bersihkan riwayat cron (±1.440 baris/hari), folder lama kini dibaca sampai 4 tingkat subfolder, pengecualian NIK penuh di salinan SPK (Owner/HRD/Manager, tercatat).
- Uji fisik printer XP-420B + bagikan PDF di HP asli.

## Ditahan / ditunda
- **M2 + M3**: digabung 10 Des; migrasi Staging hijau setelah P41, menunggu uji Owner. Keputusan bisnis terkumpul di `../alat-pm/catatan-malam.md`.
- **Wallet**: tes nyata kedua + persiapan Prod dikerjakan saat naik Prod (backlog).
- **Rilis v1.0 Prod**: terkunci `PROD_AKTIF=false` sampai v1.2 dicek; buka kunci sebelum impor data; sisa langkah di arsip baris "Rilis v1.0".
- **P21j** runner VPS: blocked, mesin tambahan menunggu (backlog).

## Tindak lanjut terbuka
| Asal | Butir | Status |
|---|---|---|
| Gelombang 1 | P109: tes lintas layar pada perubahan sempit (DEV-P109). P112: pastikan Rekap P48 selesai memuat; audit tipe Playwright dan Edge belum lulus (DEV-P112). | Belum ditutup, terpisah dari hasil CI wajib |
| DEV-P9m C | 19 butir butuh keputusan, 27 butir butuh DB fase 2 | ikut skema fase 2 |
| DEV-P11a/c | Angka modal Bumbu Kencur belum terbukti (fixture belum lengkap) | tunggu fixture Owner |
| DEV-P11h | Persiapan resep impor hari-H (master produk, sub produk, kemasan, tinjau 25 Draf) | daftar hari-H (Owner/Manager) |
| DEV-P11p | Pindah menu pertama 0,45–1,4 dtk (target 0,5) | Owner nilai di HP asli |
| DEV-P11k | Tanggal mulai stok produksi tanpa layar Owner | Orchestrator isi saat rilis Prod |
| DEV-P11e | Riwayat Harga Jual tidak tampil | backlog (audit) |
| CI | batas 7 mnt job migrasi Staging terlewati sekali (pnpm install 4 mnt) | bila terulang: tugas teknis naikkan batas |
| Bersih-bersih | Worktree/cabang lama gabungan P10/P11 | belum |

## Urutan besar (Owner 4 Des)
v1.2 Finance → migrasi HRD dari Apps Script (M0/M1 → M2 → M4 → M5 live bersamaan, M3 menyusul) → modul baru (Inventory Outlet + POS atau Shopee/TikTok). Rincian: `docs/modul/hrd/peta-migrasi.md`.

## Keputusan pokok
Peran final Owner, Manager, HRD, Logistik, Inventory (26 Nov). Dasar stack `docs/kajian-stack.md` bagian 0 dan 10.12. Aturan kerja Orchestrator di `CLAUDE.md`.
