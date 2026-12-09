# STATUS — SSN Platform

> Berkas ini hanya **kondisi sekarang** (maks ±60 baris). Riwayat lengkap s.d. 9 Des ada di [arsip](status-arsip/STATUS-sd-2026-12-09.md). Aturan menulis: entri baru ganti yang lama di bagian yang sama; yang sudah selesai pindah ke arsip bulan berjalan (`status-arsip/2026-12.md`), bukan ditumpuk di atas.

Terakhir diperbarui: 10 Des 2026 01:50 (PM#1).

## Sedang berjalan
| Agent | Tugas | Cabang | Chat |
|---|---|---|---|
| C#1 | Siaga (P24 sudah digabung) | - | - |
| C#2 | Siaga (P27 digabung 9 Des: tes WebKit menunggu kesiapan layar, Done alat) | – | – |
| C#3 | Siaga. P30+P32 sudah digabung ke `main` (`b47e8940`, 10 Des), CI main #48388486981 hijau, migrasi dan Edge Function `dokumen-sinkron` sudah naik ke Staging. Menunggu uji Staging Owner (sinkron Drive dan gambar SOP / BUG-15, popup Hasil sinkron, tabel HP). | - | - |

Mockup Wallet, M0–M3 dan M4–M6 lokal untuk review visual Owner. 10 Des: bagian M3 direvisi lagi (Setujui/Tolak di tabel dan massal, kartu ringkasan berisi tabel, nominal tunjangan, Simpan draf, Diantar ke + Alamat lain); aturan memilih Switch/Toggle/Select masuk design hub; draf `docs/modul/hrd/PRD-M3.md`. Revisi kedua 10 Des: tabel HP di kartu ringkasan ikut digeser, kartu bisa dibuka-tutup, centang massal hanya baris yang bisa diputuskan, tombol cukup Simpan, jam mulai dari Simpan draf pertama; pengiriman di luar jadwal masuk Perlu dicek (Owner: dihitung bila disetujui); tiga Sheet disalin ke `data-sumber/` (tidak ikut git). Belum ada izin implementasi.
- **BUG-17** (To Do): kartu ringkasan aplikasi masih bertumpuk di HP. 7 tabel di 4 menu, satu komponen bersama. Menunggu jawaban Owner kapan dikerjakan.

## Menunggu Owner
- **P21k, P22, P22b** OK Owner 9 Des. Wajib sebelum Prod (P21k): cek baca-saja pengelola/Owner tak tertaut tidak ikut tertutup loginnya.
- **P24** Sumber Dokumen (PM#2): digabung ke `main` (`96f132cc`, OK Owner 9 Des). CI main `48173685618` hijau, Migrasi ssn-staging `48173685550` hijau. **Menunggu uji Owner di Staging.** Akun robot Google (proyek Google Cloud `ssn-platform`, kunci di Secrets ssn-staging) terbukti: Uji link folder Drive nyata berhasil 9 Des. Staging masih `DOKUMEN_MODE=contoh` (Sinkron memakai data contoh). Sinkron Drive nyata dan Template SPK terbukti jalan di Staging (9 Des). SPK asli Owner (10 kolom isian) menunggu dipasang di Sumber Template SPK. Belum terbukti: jadwal sinkron di Staging, printer, iPhone. Owner perlu dokumen template SPK di Drive; kolom baru SPK jangan dipakai di dokumen asli sebelum P24 naik Prod. Catatan rilis: bersihkan riwayat cron (±1.440 baris/hari), folder lama kini dibaca sampai 4 tingkat subfolder, pengecualian NIK penuh di salinan SPK (Owner/HRD/Manager, tercatat).
- Uji fisik printer XP-420B + bagikan PDF di HP asli.

## Ditahan / ditunda
- **M2 + M3**: Owner 10 Des minta dikerjakan bersama (BUG-17 ikut). ACC Owner 10 Des (1 A, 2 B Beban Karyawan, 3 A: PM boleh gabung P35 setelah CI hijau + peninjau kedua, 4 A: mockup M0–M3 disetujui, jalankan `gpt-6.2-sol` high). **Diluncurkan:** C#1 P35 lalu P36, C#2 P37, C#3 P38. Owner tidur: PM memantau dan memutuskan hal teknis; hal yang butuh Owner dilewati dan dikumpulkan. P36–P38 **tidak digabung** tanpa OK Owner.
- **Wallet**: tes nyata kedua + persiapan Prod dikerjakan saat naik Prod (backlog).
- **Rilis v1.0 Prod**: terkunci `PROD_AKTIF=false` sampai v1.2 dicek; buka kunci sebelum impor data; sisa langkah di arsip baris "Rilis v1.0".
- **P21j** runner VPS: blocked, mesin tambahan menunggu (backlog).
- **BUG-9** popup Atur dokumen: dihapus Owner 9 Des (modul Dokumen akan di-revamp).
- **Graphify**: batal (Owner 9 Des 3 A), diganti P25.

## Tindak lanjut terbuka
| Asal | Butir | Status |
|---|---|---|
| DEV-P9m C | 19 butir butuh keputusan, 27 butir butuh DB fase 2 | ikut skema fase 2 |
| DEV-P11a/c | Angka modal Bumbu Kencur belum terbukti (fixture belum lengkap) | tunggu fixture Owner |
| DEV-P11h | Persiapan resep impor hari-H (master produk, sub produk, kemasan, tinjau 25 Draf) | daftar hari-H (Owner/Manager) |
| DEV-P11p | Pindah menu pertama 0,45–1,4 dtk (target 0,5) | Owner nilai di HP asli |
| DEV-P11k | Tanggal mulai stok produksi tanpa layar Owner | PM isi saat rilis Prod |
| DEV-P11e | Riwayat Harga Jual tidak tampil | backlog (audit) |
| CI | WebKit-360 goyah saat laptop berat | pantau; mesin tambahan di backlog |
| Bersih-bersih | Worktree/cabang lama gabungan P10/P11 | belum |

## Urutan besar (Owner 4 Des)
v1.2 Finance → migrasi HRD dari Apps Script (M0/M1 → M2 → M4 → M5 live bersamaan, M3 menyusul) → modul baru (Inventory Outlet + POS atau Shopee/TikTok). Rincian: `docs/modul/hrd/peta-migrasi.md`.

## Keputusan pokok
Peran final Owner, Manager, HRD, Logistik, Inventory (26 Nov). Dasar stack `docs/kajian-stack.md` bagian 0 dan 10.12. Aturan kerja PM di `CLAUDE.md`.
