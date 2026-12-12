# STATUS — SSN Platform

> Berkas ini hanya **kondisi sekarang** (maks ±60 baris). Riwayat lengkap s.d. 9 Des ada di [arsip](status-arsip/STATUS-sd-2026-12-09.md). Aturan menulis: entri baru ganti yang lama di bagian yang sama; yang sudah selesai pindah ke arsip bulan berjalan (`status-arsip/2026-12.md`), bukan ditumpuk di atas.

Terakhir diperbarui: 12 Des 2026 (orchestrator#1).

## Sedang berjalan
| Agent | Tugas | Cabang | Chat |
|---|---|---|---|
| C#1 | **P47 Riwayat absen + Banding** · `22fdbb1b`, CI cabang hijau, tangkapan dicek PM. **Siap digabung; gabung ditolak pemeriksa auto mode, menunggu izin Owner.** | `codex/p47` | orchestrator#1 |
| C#2 | **P50 Pengaturan jadwal** · `2a8ee067` (Manager boleh ubah tab Jam kerja), CI hijau, tinjauan ulang tanpa blocker. Digabung setelah P47 (Owner 3 A). | `codex/p50` | orchestrator#1 |
| C#3 | **P71 Agent keempat** (brief [P71](brief/P71-agent-keempat.md), effort medium). | `codex/p71` | orchestrator#1 |

P68 dan P70 sudah di `main`. CI `main` `d9cdf071` hijau. **P46 siap diuji Owner di Staging** (bersama P52, P59). Antre: **P49** setelah P50 digabung, effort high (Owner 3 A). Mockup Runner CI v4 disetujui: **P72** ([brief](brief/P72-panel-web-mockup-v4.md)) antre setelah P71.

P36, P37, P38, P39 sudah di `main`. Staging pulih setelah P41: **P37, P38, P42 menunggu uji Owner di Staging** (P38 CheckPoint kini memakai titik GPS asli P43, radius 100 m). Review mockup M4/M5 sampai ronde 16 (keputusan 76–115; v15 **disetujui Owner** dan sudah di `main`); penugasan P44/P45 dikonfirmasi Owner, lihat tabel; BUG-18 batas banding tgl 2 menunggu "selesai tes" P37. Review berjalan (`docs/modul/hrd/referensi-review-m4/keputusan-review-m4.md`); Seluruh 11 paket M4–M6 menunggu aba-aba Owner tersendiri; jangan otomatis dijalankan setelah P44/P45.
Antrean M4–M6: **15 paket urut** di [antrean-m4-m6.md](modul/hrd/antrean-m4-m6.md) (Owner 1 A, 11 Des). Belum brief; mulai hanya setelah aba-aba Owner.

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
- **BUG-9** popup Atur dokumen: dihapus Owner 9 Des (modul Dokumen akan di-revamp).
- **Repo public** (Owner 1 A, 11 Des): **SUDAH PUBLIC 12 Des** (riwayat dibersihkan, Pull Requests mati, CI di GitHub; lihat `docs/serah-terima-pm-codex-astra-20261212.md`). Catatan lama: Urutan: bersihkan data orang (audit gambar berjalan; hapus/tulis ulang riwayat perlu izin khusus), matikan Pull Request, baru public. Runner setelah public (Owner 2, 11 Des): CI pindah ke runner GitHub, **1 runner laptop tetap sebagai cadangan**, runner laptop kedua dilepas. Audit gambar lanjut dengan Codex Sol. Audit 473 gambar acuan selesai (39 sensitif, 42 ragu); Owner 1 A: ke-81 dipindah ke `../referensi-lokal/`, Owner izinkan hapus dari riwayat git setelah P46 masuk dan tanpa agent bekerja.
- **Graphify**: batal (Owner 9 Des 3 A), diganti P25. **codebase-memory-mcp** 0.13.0 diuji di folder asli 11 Des: 3 soal tetap benar, tetapi token di luar cache naik 69.525 → 137.071 (+97%) dan waktu 68 → 116 dtk; 17 migrasi SQL gagal diurai. Dicopot sesuai patokan 4 A, pengaturan kembali sama dengan cadangan `../alat-pm/cadangan-cbm-20261211/`.

## Tindak lanjut terbuka
| Asal | Butir | Status |
|---|---|---|
| Owner 11 Des (hemat token magpie) | **Percobaan RTK** dinyalakan 11 Des 13:53 untuk Claude Code saja (`brew install rtk`, `magpie library rtk on claude`), selesai **12 Des 13:53**. Saat itu: kartu `P65` di papan diganti `giliran: Owner`, PM menulis evaluasi (token Claude per jam kerja & per permintaan dari `magpie usage --csv` vs 24 jam sebelumnya, `rtk gain`), Owner memutuskan. Bila cron chat hilang, chat PM berikutnya yang menjalankannya. Sesudahnya tahap 2: `conciseOutput` 24 jam (berlaku juga C#1–C#3). `redactPersonal` dikeluarkan (Owner). Matikan: `magpie library rtk off claude`. | berjalan |
| DEV-P9m C | 19 butir butuh keputusan, 27 butir butuh DB fase 2 | ikut skema fase 2 |
| DEV-P11a/c | Angka modal Bumbu Kencur belum terbukti (fixture belum lengkap) | tunggu fixture Owner |
| DEV-P11h | Persiapan resep impor hari-H (master produk, sub produk, kemasan, tinjau 25 Draf) | daftar hari-H (Owner/Manager) |
| DEV-P11p | Pindah menu pertama 0,45–1,4 dtk (target 0,5) | Owner nilai di HP asli |
| DEV-P11k | Tanggal mulai stok produksi tanpa layar Owner | PM isi saat rilis Prod |
| DEV-P11e | Riwayat Harga Jual tidak tampil | backlog (audit) |
| CI | WebKit-360 goyah saat laptop berat | pantau; mesin tambahan di backlog |
| CI | `CI_LIMPAH=off` sejak 10 Des (Owner 1 A): menit GitHub Desember 1.515/1.500. Semua CI di 2 laptop | nyalakan lagi awal Januari |
| CI | batas 7 mnt job migrasi Staging terlewati sekali (pnpm install 4 mnt) | bila terulang: tugas teknis naikkan batas |
| Bersih-bersih | Worktree/cabang lama gabungan P10/P11 | belum |

## Urutan besar (Owner 4 Des)
v1.2 Finance → migrasi HRD dari Apps Script (M0/M1 → M2 → M4 → M5 live bersamaan, M3 menyusul) → modul baru (Inventory Outlet + POS atau Shopee/TikTok). Rincian: `docs/modul/hrd/peta-migrasi.md`.

## Keputusan pokok
Peran final Owner, Manager, HRD, Logistik, Inventory (26 Nov). Dasar stack `docs/kajian-stack.md` bagian 0 dan 10.12. Aturan kerja PM di `CLAUDE.md`.

**Serah terima PM (12 Des):** lihat `docs/serah-terima-pm-codex-astra-20261212.md` untuk konteks. Ketiga run GitHub P69/P47/P50 (48861780754, 48861788745, 48861796016) selesai merah di tiga tes WebKit yang sama. Runner laptop tetap mati. Urutan setelah perbaikan: P69 → verifikasi `main` + migrasi Staging → P46 siap uji → P47 → P50.

**Repo public (Owner 12 Des, 1 A, 2 A) [SELESAI, catatan rencana]:** P49, P51, P68 ditahan. Urutan: P69, P50, P47 selesai dan digabung → semua agent berhenti → cadangan mirror → `git filter-repo` 81 gambar → force-push → Pull Requests dimatikan → konfirmasi Owner → public → runner GitHub (P67), 1 laptop cadangan. P47 boleh digabung PM setelah peninjau kedua, `main` hijau, temuan penting beres (Owner 2 A). Banding atas penolakan HRD sebelum tenggat tgl 2 tetap harfiah (keputusan 51, Owner 12 Des 1 A).

**Rencana 6 agent tanpa runner laptop (Owner 12 Des, Q1–Q5 ya):** (1) setelah repo public semua CI di komputer GitHub; layanan runner laptop dimatikan (bukan dihapus), dihapus setelah 2 minggu aman; syarat: WebKit terbukti jalan di Linux GitHub. (2) Agent di laptop hanya menjalankan tes terkait perubahan, tes penuh di CI GitHub; aturan ditulis di `AGENTS.md`; ukur RAM saat 4 agent sebelum 6. (3) Naik bertahap 3 → 4 → 6, tiap tahap diamati sehari; berhenti bila agent sering kena batas Codex. (4) Tetap **satu orchestrator** (`orchestrator#1`) memegang semua agent, tanpa chat PM kedua (Owner 12 Des, Q4 diubah); merge ke `main` satu per satu. Beban PM naik, jadi jawaban agent dan merge dipadatkan lewat skrip. (5) Agent baru dibuat **setelah** repo public. Peta tugas yang bisa jalan serentak setelah P47+P50 masuk: P49 (butuh P50), P51 dan P56 (butuh P46, ada), P48 dan P53 (butuh P47; P53 juga P50 dan P52), P68 panel runner; P48/P53/P56 masih ⏸ menunggu aba-aba G3 Owner. Tanpa aba-aba G3, hanya P49, P51, P68 yang terisi (3 tugas).
