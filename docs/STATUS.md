# STATUS — SSN Platform

> Terakhir diperbarui: 27 Nov 2026 (langkah 1–8 selesai: Staging tayang dengan login Google, cadangan malam ke R2 aktif dan uji pulih lolos; berikutnya P3 Data induk).

## Ringkasan langkah menuju LIVE CK fase 1
Kerja paralel 3 agent Codex (C#1, C#2, C#3) dalam gelombang, tiap agent punya wilayah berkas sendiri supaya tidak bentrok (owner 1 A, 27 Nov). Aturan di `AGENTS.md` bagian "Kerja paralel 3 agent". Email stok menipis ditunda sampai setelah live (owner 2 A, keputusan 153). Owner mencoba hasil lewat link pratinjau Cloudflare per cabang (owner 3 A): `https://codex-<id>-stag.sngroup.workers.dev`, terbukti jalan 27 Nov setelah blok `previews` ditambahkan ke `wrangler.jsonc`.

| # | Langkah | PIC | Status |
|---|---|---|---|
| 1 | Akun Supabase, Cloudflare, GitHub | Owner | ✅ |
| 2 | Rumah proyek (aturan kerja, PRD, brief) | PM | ✅ |
| 3 | Kerangka aplikasi + gaya tampilan (P0–P0e) | Codex | ✅ |
| 4 | Login Google + peran + Staging (P1, P1b, P1c, P1d) | Codex, Owner | ✅ (owner uji ulang login setelah P1d) |
| 5 | Hemat menit CI (P0f) | Codex | ✅ |
| 6 | Aturan hitung stok dan harga (P2a) | Codex | ✅ |
| 7 | Database CK (P2b) | PM, Codex | ✅ |
| 8 | Cadangan malam ke R2 + uji pulih (P6a, P6b) | Codex, PM | ✅ aktif 27 Nov (Staging) |
| 9 | **Gelombang 0** · Fondasi layar CK: rute per menu, komponen bersama, data contoh, port lokal per agent (`P3a`) | C#1 | ✅ digabung 27 Nov (`6e650d0`): 7 rute CK, komponen bersama, 3 jalur lokal (33/33 tes serentak, 669 MB). Catatan: grup menu "Contoh gaya" wajib disembunyikan sebelum live |
| 10 | **Gelombang 0** · Logika impor data awal: 122 bahan + satuan + harga, 52 produk, 28 supplier (`P3i`) | C#2 | ✅ digabung 27 Nov (`addcdd8`): angka berkas asli cocok PRD (122/74/48/119, 52 produk, 28 supplier), RPC `ck_impor_awal` khusus Owner, telepon wajib simpan manual |
| 11 | **Gelombang 0** · Jalur Prod (migrasi, login, cadangan `ssn-prod`) ditulis tapi terkunci (`P6c`) | C#3 | ✅ digabung 27 Nov: kunci = `PROD_AKTIF` + cabang `prod` (GitHub Free tidak mendukung Environment di repo privat), izin rilis lewat chat, cadangan Prod otomatis setelah dibuka. Panduan buka kunci `docs/modul/platform/DEV-prod.md` |
| 12 | **Gelombang 1** · P3 Data induk: Bahan Baku, Supplier, dialog Impor (`P3`) | C#1 | 🔁 fungsi oke (owner), revisi UI = prototipe (Tambahan 2), belum digabung |
| 13 | **Gelombang 1** · P4 Pembelian: Purchase Order, Faktur (`P4`) | C#2 | 🔁 fungsi oke (owner), revisi UI = prototipe (Tambahan 2), belum digabung |
| 14 | **Gelombang 1** · P5 Stok: Daftar Stok, Detail Stok, Stok Opname (termasuk opname awal), Stok Terbuang (`P5`) | C#3 | 🔁 fungsi selesai (CI hijau), revisi UI = prototipe (Tambahan 2), owner cek fungsi + UI sekaligus |
| 15 | Uji alur lengkap PO → Faktur → Stok → Opname + perbaikan | C#1, C#2, C#3, PM | belum |
| 16 | Siapkan Prod: buka kunci jalur Prod, pemantauan galat, uji kecepatan HP 4G | PM, Owner, C#3 | belum |
| 17 | Uji owner + tim CK di Staging (HP asli, per peran) | Owner, tim CK | belum |
| 18 | Rilis note, izin owner, impor data ke Prod, Supplier, Stok Opname awal | PM, Owner | belum |
| 19 | 🚀 LIVE, lalu jalan paralel dengan Majoo ≥ 2 minggu | Tim CK | belum |

## Peta jalan sampai live (disetujui owner 26 Nov 2026)
"P0" = paket kerja nomor **nol** (bukan PO / Purchase Order).

| # | Tahap | Isi | Yang mengerjakan | Status |
|---|---|---|---|---|
| T0 | Akun | Supabase `SN Group` (Free) dengan `ssn-staging` dan `ssn-prod` (Singapore, RLS otomatis aktif, akses API tabel tidak otomatis); Cloudflare; repo private `iebtek/ssn-platform`; Docker Desktop | Owner | ✅ 26 Nov 2026 |
| T1 | Rumah proyek | `CLAUDE.md`, `AGENTS.md`, STATUS, salinan kajian + PRD CK + referensi Majoo, brief P0 | PM | ✅ 26 Nov 2026 |
| P0 | Kerangka + opsi gaya | Monorepo, Supabase lokal, CI, halaman `/gaya` data contoh | Codex | ⏳ kerangka lolos tinjauan PM (CI hijau, `8063bc8`, `1af7373`); **gaya belum cocok** (owner: masih "AI slop"), keputusan 26 Nov: dasar template **shadcn-admin** (salin, bukan desain ulang), brief **P0b** ke chat Codex baru (Astra), gabung `main` setelah P0b. Owner minta alternatif lagi → brief `docs/brief/P0b-tiga-alternatif-dari-template.md` (opsi A shadcn-admin, B next-shadcn-dashboard-starter, C shadcn Blocks resmi; salin, bukan desain), P0b selesai (CI hijau `b42c286`, lolos tinjauan PM); owner pilih **opsi B**. Brief `docs/brief/P0c-gaya-b-merek-dan-workspace.md`: logo, palet Terang 2 (tombol `#C8102E`) + Gelap 1, label peringatan kuning, menu bersubmenu, workspace Outlet/CK/HO. P0c selesai (CI hijau `e66cbf9`, lolos tinjauan PM 26 Nov: token warna sesuai tabel, menu 3 workspace sesuai brief, 34 tangkapan terang/gelap, WebKit ikut CI). Owner minta 5 revisi → brief `docs/brief/P0d-revisi-owner-gaya-b.md` (logo transparan, menu ala Prod SSN, breadcrumb bisa diklik, faktur kartu per bagian, status Normal hijau), lanjut di cabang `codex/p0c`. P0d + Tambahan 1 (isi putih wajah maskot) + Tambahan 2 (lubang huruf tetap transparan, tombol Hapus pendek) selesai, CI hijau `ab344d2`, lolos tinjauan PM (piksel logo dicek). Digabung ke `main` 26 Nov (`e906776`). ✅ |
| – | Coba di HP | Sambungkan Cloudflare ke repo, coba gaya B (P0c+P0d) di HP dan laptop | Owner (dipandu PM) | Cloudflare tersambung 26 Nov: Worker `app`, alamat https://app.sngroup.workers.dev (subdomain akun diganti ke `sngroup` atas keputusan owner; halaman 200, cek PM), pratinjau cabang aktif. Keputusan owner: Staging pakai alamat tetap `stag.sngroup.workers.dev` (dipasang awal P1). Owner minta revisi Faktur → brief `docs/brief/P0e-revisi-faktur-fokus.md` (kartu warna menu samping, tombol seragam, bilah Ringkasan menempel, Subtotal sejajar). P0e selesai (CI hijau `136e0fb`, lolos tinjauan PM), digabung ke `main` 26 Nov. P0e Tambahan 1 (tombol 36 px seperti Buat faktur, total 24/20 px, Subtotal rata kiri, Hapus turun 4 px): CI hijau `ed396f5`, owner mencoba lokal dan setuju, lolos tinjauan PM, digabung ke `main` 26 Nov. Catatan: pratinjau cabang Cloudflare gagal dibuat, log belum dibaca. ⏳ owner mencoba di HP |
| P1 | Login + peran + Staging | Login Google lewat undangan, peran Owner/Manager/HRD/Logistik/Inventory (RLS), halaman Pengguna khusus Owner, Staging tetap `stag.sngroup.workers.dev` + `ssn-staging`, alur rilis baru (`main` → Staging, `prod` → Prod). Kerangka navigasi tidak dipindah ke `packages/ui` dulu (belum ada aplikasi kedua) | Owner (kunci Google, dasbor), Codex C#2 | ✅ Digabung ke `main` 26 Nov (`6bcccdc`, Tambahan 1 `c2ab921`, CI hijau: 51 cek database, 24 tes browser). ✅ Worker `app` terbit dari cabang `prod` (owner 26 Nov). ✅ Secret migrasi GitHub terisi, migrasi P1 sudah terpasang di `ssn-staging`. ⏳ Google OAuth ditunda sampai halaman `/privasi/` (P1b) tayang, karena Google mewajibkan tautan privasi untuk Publish (owner 1 B); proyek Google Cloud `ssn-platform` dan authorized domain Supabase sudah dibuat. ✅ Worker `stag` dibuat owner 26 Nov, `stag.sngroup.workers.dev` tayang (halaman `/privasi/` aktif). ✅ Worker `stag`: 4 variabel build (produksi dan pratinjau), pratinjau `npx wrangler preview --env staging`; build pratinjau Worker `app` dimatikan (PM via Chrome owner, 26 Nov). ✅ Google Cloud: Branding (beranda + `/privasi/` Staging, domain `sngroup.workers.dev`), status In production, OAuth client `ssn-staging`, secret di GitHub. ✅ R2 siap (lihat P6a/P6b). ✅ Login Google sungguhan di Staging berhasil sebagai Owner (26 Nov) |
| P0f | Hemat menit CI | CI hanya menjalankan bagian yang terdampak di cabang `codex/*`, `main` tetap penuh, batalkan run lama, cache (owner 2 A) | Codex C#3 | ✅ Digabung 26 Nov (CI hijau `49c3bd5`). Perkiraan per push cabang: dokumen ±1 menit, database ±3, layar ±8; `main` tetap penuh. Cache browser dilepas (lebih lambat) |
| P1d | Perbaikan setelah login Staging | Owner berhasil login Google di Staging 26 Nov. Perbaiki alamat `/masuk/%2C` setelah callback dan alamat tak dikenal yang tampil sebagai "bukan untuk peranmu" (harus 404) | Codex C#2 | ✅ Digabung 26 Nov (CI hijau, 9 tes browser). Asal koma belum pasti (dugaan: daftar alamat Supabase dipisah koma saat pemasangan pertama); aplikasi kini merapikan alamat callback. ⏳ Owner uji ulang login di Staging |
| P1c | Pengaturan login Staging lewat repo | Hook undangan, Site URL, dan Redirect URLs `ssn-staging` ditulis di repo dan dipasang workflow GitHub (owner 1 A: tidak klik dasbor) | Codex C#3, Owner (Access Token + undangan Owner pertama) | ✅ Digabung 26 Nov (`236decf`). Token Supabase berlingkup ssn-staging dibuat owner; Auth Staging terpasang dan terverifikasi (hook undangan, Site URL, Redirect URLs, Google aktif). Catatan: baca ulang pertama sempat gagal karena jeda, run ulang cocok → tambah coba-ulang singkat di P0f. ✅ Owner pertama diundang, login Google di Staging berhasil |
| P1b | Area kerja per peran | Team Outlet/CK tanpa login (tautan ke aplikasi lama, menu gabungan absensi/pengajuan/data karyawan), Central Kitchen untuk Owner/Manager/Inventory, Head Office per peran (HRD, Logistik, Inventory; Owner/Manager semua); revisi owner: menu akun pindah ke kiri bawah sidebar, halaman Masuk ala blok login-05 | Codex C#2 | ✅ Digabung ke `main` 26 Nov (`6c8f6d8`, CI hijau, 66 tes browser, dicoba owner di pratinjau lokal). Termasuk halaman `/privasi/` untuk Publish login Google. ✅ `NEXT_PUBLIC_APLIKASI_LAMA_URL` terisi di Worker `stag` |
| P2a | Aturan hitung CK fase 1 | Satuan + konversi, harga modal rata-rata tertimbang (putar ulang saat Void), saldo + opname patokan + Telat Input, larangan minus, rekap Daftar Stok, sisa + status PO, sebagai TypeScript murni di `packages/domain` + contoh kasus bersama (fixture) | Codex C#1 | brief `docs/brief/P2a-aturan-stok-dan-harga.md` 26 Nov; dipecah dari P2 supaya paralel dengan P1. Selesai: 85 tes unit, cakupan 100%, 81 contoh kasus di `packages/domain/fixtures/` (dipakai lagi di P2b), CI hijau `7f442fd`, lolos tinjauan PM (kasus PRD 6.4 dan rumus 124 dicocokkan). Digabung ke `main` 26 Nov atas izin owner (tanpa perubahan tampilan) ✅ |
| P2b | Database CK fase 1 | PM tulis ulang PRD bagian 4 jadi skema Postgres; Codex: migrasi, RLS per peran (PPIC tanpa harga), fungsi database yang lolos fixture P2a, alat impor data awal | PM, Codex | ✅ Digabung ke `main` 26 Nov (`53496dd`). 6 migrasi CK, 206 cek database, 80/82 contoh P2a cocok di database (2 fase 2 dilewati), uji simpan bersamaan lolos, Void Opname minus ditolak (owner 1 A). Migrasi tayang ke `ssn-staging` lewat workflow. Catatan: CI kini ±20 menit per push, perlu penghematan menit GitHub Actions (repo private, jatah 2.000 menit/bulan) |
| P3 | Data induk | Bahan Baku (+ satuan), Supplier, dialog impor (keputusan 148–149) | C#1 (fondasi + layar), C#2 (logika impor) | belum |
| P4 | Pembelian | Purchase Order, Faktur Pembelian (final menambah stok + memperbarui harga modal) | C#2 | belum |
| P5 | Stok | Daftar Stok, Stok Opname, Stok Terbuang, email stok menipis ditunda setelah live (keputusan 153) | C#3 | belum |
| P6b | Cadangan pakai secret Staging | Run manual cadangan gagal 2× karena `BACKUP_DATABASE_URL` tempelan owner tidak cocok. Selama Staging, cadangan memakai `SUPABASE_STAGING_DB_URL` (terbukti jalan) + buang spasi di ujung alamat (owner 1 B) | Codex C#3 | brief `docs/brief/P6b-cadangan-pakai-secret-staging.md` 26 Nov. R2 siap: bucket `ssn-cadangan-staging`, aturan 30 hari, 2 kunci R2, kunci age, semua secret terisi. `CADANGAN_AKTIF` sementara `false`. ✅ Digabung 26 Nov (`f0843a6`, CI hijau), `BACKUP_DATABASE_URL` dihapus (owner 2 A). Run manual `45855657195`: salin database dari secret Staging berhasil, **unggah ke R2 gagal** tanpa keterangan → Tambahan 1 digabung (`f64161e`, CI hijau): run `45857584244` gagal `InvalidArgument`. Cek bentuk secret tanpa nilai: `R2_ACCESS_KEY_ID` panjang 64 (seharusnya 32, kemungkinan tertukar dengan Secret Access Key); kunci baca, endpoint, bucket benar. Owner isi ulang 2 secret R2 tulis (27 Nov). ✅ Cadangan manual `45931368395` berhasil, ✅ uji pulih `45931604232` berhasil (50 tabel cocok, termasuk Auth). ✅ `CADANGAN_AKTIF` = `true`: cadangan tiap malam 02.07 WIB, uji pulih tiap tanggal 2 |
| P6a | Cadangan | Cadangan malam terenkripsi ke R2 (30 hari) + uji pulih bulanan, sasaran `ssn-staging` dulu; cek project gratis tertidur | Codex C#3, Owner (R2 + secret) | brief `docs/brief/P6a-cadangan-r2.md` 26 Nov. Selesai: 28 tabel cocok termasuk Auth, 3 skenario gagal terdeteksi, sakelar `CADANGAN_AKTIF`, CI hijau `9856d80`, lolos tinjauan PM, digabung ke `main` 26 Nov. ✅ R2 + kunci age + secret terisi 26 Nov. Run manual pertama gagal 2× karena isi `BACKUP_DATABASE_URL` → diperbaiki di P6b |
| P6 | Siap Prod | Arahkan cadangan ke `ssn-prod`, pemantauan galat, siapkan `ssn-prod`, uji kecepatan HP 4G | C#3, PM, Owner | belum |
| – | Uji owner + tim | Semua menu fase 1 di Staging (HP asli), uji akses per peran | Owner, tim CK | belum |
| 🚀 | LIVE CK fase 1 | Rilis note, izin owner, undang tim, impor 122 bahan + 52 produk + 28 supplier, Stok Opname awal, lalu transaksi | PM, Owner | belum |
| – | Jalan paralel | Majoo tetap hidup; SSN dipakai harian ≥ 2 minggu sampai saldo cocok fisik | Tim CK | belum |
| P7 | Fase 2: Acuan | Acuan Produksi (resep berversi) | Codex | setelah fase 1 dipakai harian |
| P8 | Fase 2: Produksi | Rencana + Log Produksi + Daftar Log (potong stok bahan) | Codex | belum |
| P9 | Fase 2: Penjualan | Penjualan CK ke Outlet | Codex | belum |
| 🚀 | LIVE CK fase 2 | Uji, rilis note, izin owner | PM, Owner | belum |
| 🏁 | Matikan Majoo CK | Semua butir PRD 5.2 tercentang | Owner | belum |

Perkiraan kajian 7–10 minggu sampai fase 1 live; diukur ulang setelah P1 (P0 kode selesai ±25 menit, penentu kecepatan = uji owner).

## Agent Codex yang berjalan
| Nama | Gelombang 0 | Gelombang 1 |
|---|---|---|
| C#1 | ✅ P3a digabung | P3 Data induk (`.worktrees/p3`) |
| C#2 | ✅ P3i digabung | P4 Pembelian (`.worktrees/p4`) |
| C#3 | ✅ P6c digabung | P5 Stok (`.worktrees/p5`) |

Cara kerja baru mulai gelombang 1 (owner 27 Nov): PM menjalankan Codex langsung (`codex exec`), owner memantau lewat `python3 ~/Documents/claude-project/alat-pm/pantau-codex.py`. Nomor sesi agent di `~/Documents/claude-project/alat-pm/agents.json`. Sesi gelombang 1: C#1 `01a21b3d-0039-7772-8843-bb2759deba2d`, C#2 `01a21b3d-0039-70e1-8d6c-9a76e1a509e3`, C#3 `01a21b4a-b9d0-7980-b274-2c4e093eaa18`. 27 Nov 11.37: ketiganya berhenti karena kredit workspace Codex habis (`workspace_owner_credits_depleted`); kerja tersimpan di worktree, dilanjutkan dengan `codex exec resume <sesi>` setelah kredit tersedia. Brief gelombang 0: `docs/brief/P3a-fondasi-layar-ck.md`, `P3i-logika-impor-awal.md`, `P6c-jalur-prod-terkunci.md`. Semua tab lama boleh ditutup.

## Keputusan yang berlaku
- 26 Nov 2026 (owner): peran final **Owner, Manager, HRD, Logistik, Inventory** (PPIC dihapus, tugasnya ke Inventory). Area kerja: Team Outlet/CK tanpa login (seperti Prod), Central Kitchen dan Head Office lewat login Gmail sesuai peran. Undangan tanpa email otomatis; Owner mengabari lewat WA.
Ringkasan di `docs/kajian-stack.md` bagian 0 dan 10.12. Urutan modul: CK → Inventory Outlet → POS + Promo → Shopee/TikTok → HRD.

## Catatan
- PRD CK di `docs/modul/produksi-ck/PRD.md` adalah salinan dari SN-Sistem: aturan bisnis berlaku, keputusan tampilan lama tidak berlaku, bagian Apps Script akan ditulis ulang.
- Temuan tinjauan P0 (tes WebKit, `preview.css`) sudah beres di P0b/P0c.
- Catatan kecil tinjauan P0e Tambahan 1 (tidak menghalangi): kotak isian Faktur 32 px sedangkan tombol 36 px; diseragamkan saat Faktur asli dibangun (P4).
- Catatan kecil tinjauan P0c (tidak menghalangi): Dashboard Head Office hanya punya satu angka per kartu grup; logo di mode terang juga beralas putih (tampak kotak tipis di menu samping abu muda).
- Belum dicek: apakah R2 wajib kartu; apakah salinan malam dihitung aktivitas sehingga project gratis tidak dijeda saat libur panjang.
