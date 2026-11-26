# Brief P1b — Area kerja baru dan menu sesuai peran

> Dari PM, 26 Nov 2026. Untuk Codex **C#2** (lanjutan P1). Baca `AGENTS.md` dulu.
> Cabang: `codex/p1b` dari `main` **setelah P1 digabung**. Worktree: `.worktrees/p1b`.
> Berjalan paralel dengan C#1 (P2b database di `codex/p2b`). Jangan mengubah `supabase/**`, `packages/db/**`, atau `packages/domain/**`. Bila perlu fungsi database baru, berhenti dan tanya PM.

## Latar
Keputusan owner 26 Nov 2026, disalin dari cara kerja Prod SN-Sistem (PRD fondasi: tim outlet dan CK membuka aplikasi tanpa kode, sedangkan pintu HO memakai kode per peran). Di aplikasi baru, kode HO diganti login Gmail lewat undangan (P1). Peran final: **Owner, Manager, HRD, Logistik, Inventory**.

## Lingkup

### 1. Susunan area kerja
| Area kerja | Isi menu | Masuk | Siapa |
|---|---|---|---|
| **Team Outlet/CK** (pengganti workspace Outlet) | Absensi (satu menu untuk outlet dan CK), Absen freelance, Pengajuan (Perizinan, Banding absensi, Kompensasi), Lapor kerusakan, Update data karyawan | **Tanpa login** | Semua tim di tablet atau HP |
| **Central Kitchen** | Stok, Pembelian, Bahan Baku, Produksi, Penjualan ke Outlet. Grup Absensi, Pengajuan, dan Menu lain **dihapus dari sini** karena pindah ke Team Outlet/CK | Login Gmail | Owner, Manager, Inventory |
| **Head Office** | HRD, Logistik & Maintenance, Inventory, Pengguna | Login Gmail | HRD → grup HRD. Logistik → grup Logistik & Maintenance. Inventory → grup Inventory. Owner dan Manager → semua grup. Pengguna → Owner saja |

- Menu yang sama untuk outlet dan CK cukup **satu** (mis. satu "Absensi", bukan "Absen Team Outlet" dan "Absen Team CK").
- Beranda Team Outlet/CK berisi kartu menu yang besar dan mudah diketuk di tablet (pola kartu grup Dashboard Head Office). Tidak ada angka atau data contoh yang menyesatkan.
- Nama dan subjudul di pemilih area kerja: "Team Outlet/CK" dengan subjudul "Absen & pengajuan". Dua area lain tetap.

### 2. Menu Team Outlet/CK = tautan ke aplikasi lama
- Semua menu Team Outlet/CK membuka **Web App Apps Script SN-Sistem** di tab baru, dengan label "di aplikasi lama" seperti sekarang. Fiturnya dibangun ulang nanti di fase HRD.
- Web App lama tidak mendukung tautan langsung ke layar tertentu (dicek PM: `doGet()` tanpa parameter), jadi semua menu membuka halaman awalnya. Tulis keterangan singkat di kartu, mis. "Buka aplikasi lama, lalu pilih Absensi".
- Alamat Web App diambil dari variabel build `NEXT_PUBLIC_APLIKASI_LAMA_URL` (diisi owner di Cloudflare, tidak ditulis di repo). Bila kosong, kartu tampil nonaktif dengan keterangan "Alamat aplikasi lama belum diatur".
- Menu HRD dan Logistik di Head Office yang masih berlabel "di aplikasi lama" memakai cara yang sama.

### 3. Pintu masuk
- Halaman Team Outlet/CK dan beranda-nya terbuka **tanpa sesi**. Semua halaman lain tetap memakai pintu P1.
- Halaman awal (`/`) untuk pengunjung tanpa sesi membuka **Team Outlet/CK**, dengan tautan kecil "Masuk (Head Office/CK)" ke `/masuk/`. Pengguna yang sudah masuk diarahkan ke area kerja pertama yang boleh ia buka.
- Pemilih area kerja hanya menampilkan area yang boleh dibuka. Team Outlet/CK selalu tampil.
- Membuka alamat halaman yang bukan haknya menampilkan pesan "Halaman ini bukan untuk peranmu" dengan tautan ke area kerjanya, bukan halaman kosong. Database tetap menjadi penjaga utama: P2b menolak data CK untuk HRD dan Logistik.

### 4. Tes
- Playwright 360 dan 1280 px, terang dan gelap, untuk: pengunjung tanpa sesi (melihat Team Outlet/CK, tidak bisa membuka CK atau HO), dan masing-masing kelima peran (melihat area dan grup sesuai tabel bagian 1).
- Tautan aplikasi lama: alamat dari variabel, terbuka di tab baru, dan kartu nonaktif bila variabel kosong.
- axe lolos di beranda Team Outlet/CK dan halaman "bukan untuk peranmu".

## Kriteria selesai
- [ ] `pnpm install --frozen-lockfile && pnpm typecheck && pnpm lint && pnpm test && pnpm build` lolos. CI hijau di `codex/p1b`.
- [ ] Semua tes bagian 4 lulus di Chromium 360 dan 1280 px serta WebKit 360 px.
- [ ] Tangkapan di `docs/modul/produksi-ck/qa-screenshot/p1b/`: beranda Team Outlet/CK, pemilih area kerja untuk Owner dan untuk HRD, menu Head Office untuk Logistik, dan halaman "bukan untuk peranmu". Terang dan gelap, 360 dan 1280 px.
- [ ] `git diff --stat main...codex/p1b` tidak menyentuh `supabase/**`, `packages/db/**`, atau `packages/domain/**`.
- [ ] `DEV.md` dan `QA.md` diperbarui untuk P1b, termasuk nama variabel `NEXT_PUBLIC_APLIKASI_LAMA_URL`.
- [ ] Setelah CI hijau: jalankan pratinjau lokal, sediakan cara mudah mencoba sebagai pengunjung tanpa sesi dan sebagai beberapa peran fiktif, tulis tautannya di laporan, lalu **tunggu owner mencoba**.

## Di luar lingkup
Membangun ulang absensi, pengajuan, atau data karyawan; tabel dan fungsi database; halaman CK sungguhan (P3–P5).
