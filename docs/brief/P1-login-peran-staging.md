# Brief P1 — Login Google lewat undangan, peran, dan Staging tetap

> Dari PM, 26 Nov 2026. Untuk Codex **C#2** (desainer + developer + QA), **chat baru**. Baca `AGENTS.md` dulu.
> Cabang: `codex/p1` dari `main`. Worktree: `.worktrees/p1`.
> Berjalan paralel dengan C#1 (P0e Tambahan 1 di `codex/p0e`, halaman Faktur). Jangan mengubah halaman Faktur (`apps/web/app/gaya/invoice.tsx`, `apps/web/app/gaya/b/faktur/`) atau tesnya. Setelah P0e digabung ke `main`, gabungkan `main` ke cabang ini.

## Latar
Sejauh ini semua halaman terbuka tanpa login dan berisi data contoh. P1 memasang pintu masuk: hanya akun Google yang diundang yang bisa masuk, dan tiap orang punya satu peran (Owner, Manager, Inventory, PPIC). P1 juga menyiapkan Staging dengan alamat tetap `stag.sngroup.workers.dev` yang tersambung ke Supabase `ssn-staging`, supaya alurnya menjadi **lokal → Staging → Prod**.

Keputusan yang sudah ada:
- Login pribadi dengan akun Google masing-masing, lewat undangan. Peran ditetapkan saat mengundang (`docs/kajian-stack.md` bagian 0, butir 4 B).
- Keamanan data ditegakkan di database (RLS), bukan hanya di layar. PPIC tidak boleh melihat harga. Inventory, Owner, dan Manager boleh melihat harga beli serta nilai PO/Faktur (PRD CK keputusan 80).
- Aplikasi tetap **ekspor statis** di Cloudflare. Layar memanggil Supabase langsung dari browser. Tanpa server Next.js (Server Actions, route handler, middleware).
- Project Supabase cloud dibuat dengan "akses API tabel tidak otomatis", jadi tiap tabel atau fungsi yang dipakai layar butuh `GRANT` eksplisit di migrasi.

## Lingkup

### 1. Database: undangan, profil, peran (migrasi di `supabase/migrations/`)
- Jenis peran: `owner`, `manager`, `inventory`, `ppic`. Label di layar: Owner, Manager, Inventory, PPIC.
- Tabel undangan: Gmail (disimpan huruf kecil, unik), peran, status aktif/dicabut, diundang oleh, dan waktu. Alamat Gmail hanya ada di data database, tidak pernah di kode, seed, tes, atau dokumen. Data tes memakai domain contoh (mis. `@example.test`).
- Akun Google yang **tidak ada di undangan aktif ditolak di database**, misalnya lewat Auth Hook "Before User Created" atau cara lain yang setara. Tidak ada profil atau sesi yang terbuat untuk akun itu. Pilih caranya sendiri dan jelaskan di `DEV.md`.
- Profil per pengguna yang tertaut ke `auth.users`, dengan peran diambil dari undangan.
- Fungsi bantu untuk RLS dan layar:
  - `peran_saya()` mengembalikan peran pengguna yang sedang masuk, atau kosong bila tidak diundang atau dicabut.
  - `boleh_lihat_harga()` bernilai benar untuk Owner, Manager, dan Inventory, dan salah untuk PPIC. P2 akan memakainya di tabel harga.
- RLS:
  - Semua pengguna aktif boleh membaca profilnya sendiri.
  - Hanya Owner yang boleh membaca dan mengubah daftar undangan (mengundang, mengganti peran, mencabut).
  - Owner tidak bisa mencabut atau menurunkan peran Owner terakhir.
- Akses yang dicabut langsung berlaku: pengguna yang dicabut tidak bisa membaca data apa pun walau sesinya masih ada, dan layarnya menampilkan pesan "Akses kamu sudah dicabut".
- Tes database (pgTAP lewat `supabase test db`, atau cara setara) membuktikan tiap aturan di atas per peran, termasuk akun tanpa undangan dan akun yang dicabut.

### 2. Layar masuk dan pintu halaman
- Halaman `/masuk/` memakai gaya B, logo, dan satu tombol **Masuk dengan Google**. Tidak ada isian email atau password.
- Semua halaman lain hanya tampil setelah sesi diperiksa. Selama diperiksa, tampil kerangka kosong singkat. Tanpa sesi, pengguna diarahkan ke `/masuk/` lalu kembali ke halaman asalnya setelah masuk.
- Pesan yang jelas untuk: akun belum diundang ("Akun Google ini belum diundang. Minta Owner mengundangmu."), akses dicabut, dan gagal masuk. Tombol untuk keluar dan mencoba akun lain.
- Di header: nama dan peran pengguna serta menu **Keluar**.
- Berkas statis halaman hanya memuat data contoh atau kerangka. Data asli kelak hanya datang dari Supabase lewat RLS.

### 3. Halaman Pengguna (khusus Owner)
- Menu baru **Pengguna** di workspace Head Office. Menu ini hanya muncul untuk Owner, dan database tetap menolak peran lain.
- Isi halaman: daftar undangan (Gmail, peran, status, tanggal), tombol **Undang** (Gmail + peran), ganti peran, dan cabut atau aktifkan lagi dengan konfirmasi.
- Tampilan mengikuti komponen template B yang sudah dipakai (tabel Daftar Stok, Card, Dialog). Di HP tetap nyaman dipakai.
- Menu lain untuk sementara tampil sama untuk semua peran. Aturan menu per peran dan harga menyusul di P2 bersama tabelnya.

### 4. Lingkungan dan Staging
- Konfigurasi Supabase lokal (`supabase/config.jsonc`): penyedia Google memakai `env(...)` untuk client ID dan secret, dengan contoh nama variabel di `.env.example` **tanpa nilai**. Alamat kembali (redirect) lokal mencakup `http://127.0.0.1:4173`.
- `wrangler.jsonc`: tambah lingkungan Staging untuk Worker bernama `stag`, dengan aset yang sama. Worker `app` (calon Prod) tetap ada. Cek di dokumentasi Cloudflare cara yang benar untuk dua Worker dari satu repo dengan Workers Builds, lalu tulis perintah build dan deploy untuk tiap Worker di `DEV.md`.
- Alur rilis baru (PM akan memandu owner mengubah pengaturan di dasbor Cloudflare):
  - Cabang `main` otomatis tayang di **Staging** `stag.sngroup.workers.dev`.
  - Cabang `codex/*` mendapat link pratinjau dari Worker `stag`.
  - **Prod** `app.sngroup.workers.dev` hanya diperbarui dari cabang `prod`, setelah owner memberi izin. Sampai P6, Prod tetap menampilkan versi data contoh terakhir.
- URL Supabase dan kunci publik (publishable/anon) masuk ke build lewat variabel lingkungan yang diisi owner di dasbor Cloudflare, bukan ditulis di repo. Tulis daftar nama variabelnya di `DEV.md`.
- Pratinjau cabang Cloudflare saat ini gagal dan lognya belum dibaca. PM akan menempelkan log dari owner ke chat ini. Bila penyebabnya di repo, perbaiki. Bila di pengaturan dasbor, tulis sarannya di laporan.
- Migrasi ke `ssn-staging`: buat workflow GitHub Actions yang menjalankan `supabase db push` ke `ssn-staging` setiap kali `main` berubah. Workflow memakai GitHub Secrets yang diisi owner (nama secret ditulis di `DEV.md`), dan berhenti dengan pesan jelas bila secret belum ada. **Tidak ada workflow atau perintah apa pun ke `ssn-prod`.**

### 5. Tes dan CI
- CI menjalankan Supabase lokal (`supabase start`), menerapkan migrasi, lalu menjalankan tes database.
- Playwright memakai Supabase lokal. Untuk mendapat sesi pengguna tes, boleh memakai cara khusus lokal (mis. API admin Supabase lokal), asalkan cara itu **tidak ikut** dalam build yang tayang dan tombol Google tetap satu-satunya cara masuk di layar.
- Tes Playwright yang sudah ada tetap lulus setelah halaman dikunci (masuk sebagai pengguna tes dulu).
- Alur yang diuji di 360 px dan 1280 px, terang dan gelap:
  1. Tanpa sesi, membuka Beranda diarahkan ke `/masuk/`.
  2. Pengguna tanpa undangan melihat pesan "belum diundang" dan tidak bisa membuka halaman.
  3. Owner masuk, membuka Pengguna, mengundang, mengganti peran, mencabut, dan mengaktifkan lagi.
  4. PPIC tidak melihat menu Pengguna, dan permintaan langsung ke tabel undangan ditolak database.
  5. Pengguna yang dicabut melihat pesan "akses dicabut".
  6. Keluar mengembalikan ke `/masuk/`.
- axe lolos di halaman Masuk dan Pengguna, dalam mode terang dan gelap.

## Kriteria selesai
- [ ] `pnpm install --frozen-lockfile && pnpm typecheck && pnpm lint && pnpm test && pnpm build` lolos.
- [ ] Tes database membuktikan aturan bagian 1 untuk keempat peran, akun tanpa undangan, dan akun yang dicabut.
- [ ] Enam alur bagian 5 lulus di Playwright Chromium 360 dan 1280 px serta WebKit 360 px. CI hijau di `codex/p1`.
- [ ] Tangkapan di `docs/modul/produksi-ck/qa-screenshot/p1/`: halaman Masuk, pesan belum diundang, pesan dicabut, halaman Pengguna (daftar dan dialog Undang), dan header dengan menu Keluar. Terang dan gelap, 360 dan 1280 px.
- [ ] Tidak ada alamat email asli, kunci, atau isi `.env` di repo. `.env.example` hanya berisi nama variabel.
- [ ] `DEV.md` memuat: cara penolakan akun tanpa undangan, nama variabel lingkungan (lokal, Cloudflare, GitHub Secrets), perintah build dan deploy untuk Worker `app` dan `stag`, serta langkah menjalankan login Google lokal bila owner mengisi client ID sendiri.
- [ ] `QA.md` per kriteria, termasuk yang tidak bisa diuji Codex: login Google sungguhan dan Staging cloud (diuji owner).
- [ ] Setelah CI hijau: jalankan pratinjau lokal, tulis tautan lokalnya di laporan, dan **tunggu owner mencoba**. Cabang ini tidak digabung ke `main` sebelum owner setuju.

## Yang dikerjakan owner (dipandu PM, bukan Codex)
1. Google Cloud: membuat OAuth client untuk login Google.
2. Supabase `ssn-staging`: menyalakan login Google, mengisi Site URL dan daftar alamat kembali (Staging, pratinjau cabang, lokal), lalu mengundang dirinya sendiri sebagai Owner pertama lewat Supabase Studio.
3. Cloudflare: membuat Worker `stag`, mengisi variabel build, dan memindah cabang Prod `app` ke `prod`.
4. GitHub: mengisi secret untuk migrasi `ssn-staging`.

## Di luar lingkup
Tabel CK dan aturan harga per tabel (P2), menu per peran, `ssn-prod`, domain sendiri, cadangan R2, perubahan halaman Faktur.

## Tambahan 1 (keputusan owner 26 Nov, setelah mencoba pratinjau)
Lanjut di cabang `codex/p1`.

1. **Peran final menjadi lima: Owner, Manager, HRD, Logistik, Inventory.** PPIC dihapus. Ubah jenis peran di migrasi P1 (cabang belum digabung, jadi migrasi yang ada boleh diubah langsung), label di layar, pilihan di dialog Undang, `boleh_lihat_harga()` (tetap benar untuk Owner, Manager, dan Inventory), `peran.ts`, serta semua tes yang memakai PPIC. Tes "peran tanpa hak" memakai HRD atau Logistik.
2. **Pesan galat spesifik di halaman Masuk.** Bila penyedia Google belum aktif atau konfigurasi Supabase kosong, tampilkan "Login Google belum disiapkan di lingkungan ini. Hubungi PM." Galat lain tetap memakai pesan umum.
3. Undangan tidak mengirim email (keputusan owner). Owner mengabari orangnya sendiri. Tidak ada perubahan kode untuk poin ini, cukup dicatat di `DEV.md`.
4. Susunan area kerja dan menu per peran **tidak** dikerjakan di sini. Itu masuk brief P1b setelah P1 digabung.
5. CI hijau, lalu laporkan singkat. Tidak perlu pratinjau ulang (PM memeriksa).
