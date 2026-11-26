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

### 4. Revisi tampilan dari owner (26 Nov)
Gambar acuan ada di `docs/modul/platform/referensi-login-profil/`. **Gambar itu hanya acuan susunan.** Warna, huruf, ukuran, radius, dan komponen tetap memakai design system yang sudah ada (`packages/ui`, token tema, template B). Jangan menambah warna, font, atau gaya baru. Bila komponen yang dibutuhkan sudah ada di repo, pakai itu dan jangan membuat versi sendiri.

**a. Menu akun pindah ke kiri bawah sidebar**
- Sekarang menu akun ada di kanan atas header (`profil-header-sekarang.png`). Pindahkan ke **footer sidebar**, mengikuti pola NavUser di blok sidebar resmi shadcn (mis. `sidebar-07`).
- Susun dengan komponen yang sudah ada: `SidebarFooter`, `SidebarMenu`, `SidebarMenuButton`, dan `DropdownMenu` dari `packages/ui`. Bila perlu Avatar, tambahkan komponen resmi shadcn ke `packages/ui` lewat CLI, bukan membuat sendiri.
- Isi tombol: lingkaran inisial nama, lalu **nama** dan **peran** dua baris, dengan ikon panah atas-bawah di kanan. Klik membuka menu yang berisi nama, peran, dan **Keluar**.
- Saat sidebar diciutkan ke ikon, yang tampil hanya lingkaran inisial dengan tooltip. Di HP, menu akun ada di bagian bawah sidebar yang terbuka dari tombol menu.
- Header tetap berisi pencarian menu dan tombol tema. Ikon akun di header dihapus.
- Pengunjung Team Outlet/CK tanpa sesi tidak melihat menu akun. Sebagai gantinya ada tautan "Masuk (Head Office/CK)" (bagian 3).

**b. Halaman Masuk mengikuti susunan blok `login-05` shadcn**
- Acuan: `login-05-shadcn.png` (dari ui.shadcn.com/blocks/login, `npx shadcn@latest add login-05`). Blok itu boleh dipasang sebagai titik awal, lalu disesuaikan ke design system kita.
- Susunan: tanpa kartu, rata tengah di halaman. Dari atas ke bawah: logo Seblak Ngambek (`/brand/logo.png`), judul "Masuk ke SSN Platform", satu baris keterangan "Pakai akun Google yang sudah diundang Owner.", lalu satu tombol lebar penuh **Masuk dengan Google** dengan ikon Google.
- **Dihapus dari acuan**: isian email, tombol Login, garis "Or", tombol Apple, tautan Sign up, dan teks Terms/Privacy. Google tetap satu-satunya cara masuk.
- Pesan galat ("belum diundang", "dicabut", "belum disiapkan", "gagal") tampil di atas tombol dengan gaya peringatan dari design system. Tombol Keluar/coba akun lain tetap ada seperti di P1.
- Tombol tema tetap di kanan atas. Rapi di 360 px dan 1280 px, terang dan gelap.

**c. Halaman Kebijakan Privasi `/privasi/` (syarat Google untuk Publish login)**
- Halaman statis, terbuka **tanpa sesi**, gaya B, mudah dibaca di HP. Judul "Kebijakan Privasi SSN Platform" dan tanggal berlaku.
- Isi singkat dalam Bahasa Indonesia: data yang diambil saat masuk dengan Google (nama dan alamat email akun Google, tanpa password), gunanya (mencocokkan undangan dan peran, mencatat siapa yang menyimpan data), siapa yang bisa melihat (pengguna sesuai peran, Owner mengelola undangan), tempat penyimpanan (Supabase, wilayah Singapura) dan cadangan terenkripsi, data tidak dijual atau dibagikan ke pihak lain, cara meminta akses dicabut atau data dihapus (hubungi Owner perusahaan). Tanpa alamat email, nomor HP, atau nama orang.
- Tautan kecil "Kebijakan Privasi" di halaman Masuk (di bawah tombol Google) dan di beranda Team Outlet/CK.
- Alamat halaman ini dan beranda nanti diisi owner di Google Cloud (Branding) agar aplikasi bisa di-Publish.

### 5. Tes
- Playwright 360 dan 1280 px, terang dan gelap, untuk: pengunjung tanpa sesi (melihat Team Outlet/CK, tidak bisa membuka CK atau HO), dan masing-masing kelima peran (melihat area dan grup sesuai tabel bagian 1).
- Tautan aplikasi lama: alamat dari variabel, terbuka di tab baru, dan kartu nonaktif bila variabel kosong.
- Menu akun di footer sidebar: tampil nama dan peran, Keluar berfungsi, tampil benar saat sidebar diciutkan dan di HP. Tes P1 yang mencari menu akun di header disesuaikan.
- Halaman Masuk baru: semua pesan galat P1 tetap tampil, dan tidak ada isian email.
- `/privasi/` terbuka tanpa sesi, tautannya ada di halaman Masuk dan beranda Team Outlet/CK, dan axe lolos.
- axe lolos di beranda Team Outlet/CK, halaman "bukan untuk peranmu", halaman Masuk, dan menu akun yang terbuka.

## Kriteria selesai
- [ ] `pnpm install --frozen-lockfile && pnpm typecheck && pnpm lint && pnpm test && pnpm build` lolos. CI hijau di `codex/p1b`.
- [ ] Semua tes bagian 5 lulus di Chromium 360 dan 1280 px serta WebKit 360 px.
- [ ] Tangkapan di `docs/modul/produksi-ck/qa-screenshot/p1b/`: beranda Team Outlet/CK, pemilih area kerja untuk Owner dan untuk HRD, menu Head Office untuk Logistik, halaman "bukan untuk peranmu", halaman Masuk baru (tanpa galat dan dengan galat), menu akun di footer sidebar (tertutup, terbuka, dan sidebar diciutkan), serta halaman `/privasi/`. Terang dan gelap, 360 dan 1280 px.
- [ ] Tidak ada warna, font, atau komponen tiruan baru. Komponen tambahan hanya komponen resmi shadcn yang dipasang ke `packages/ui`.
- [ ] `git diff --stat main...codex/p1b` tidak menyentuh `supabase/**`, `packages/db/**`, atau `packages/domain/**`.
- [ ] `DEV.md` dan `QA.md` diperbarui untuk P1b, termasuk nama variabel `NEXT_PUBLIC_APLIKASI_LAMA_URL`.
- [ ] Setelah CI hijau: jalankan pratinjau lokal, sediakan cara mudah mencoba sebagai pengunjung tanpa sesi dan sebagai beberapa peran fiktif, tulis tautannya di laporan, lalu **tunggu owner mencoba**.

## Di luar lingkup
Membangun ulang absensi, pengajuan, atau data karyawan; tabel dan fungsi database; halaman CK sungguhan (P3–P5).
