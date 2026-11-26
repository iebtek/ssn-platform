# Brief P6a — Cadangan database tiap malam ke Cloudflare R2 + uji pulih bulanan

> Dari PM, 26 Nov 2026. Untuk Codex **C#3**, **chat baru**. Baca `AGENTS.md` dulu.
> Cabang: `codex/p6a` dari `main`. Worktree: `.worktrees/p6a`.
> Berjalan paralel dengan C#1 (P2a, `packages/domain`) dan C#2 (P1, login + Staging). Aturan anti-tabrakan di "Batas berkas" **wajib** diikuti.

## Latar
Supabase Free tidak punya cadangan otomatis. Keputusan proyek: tiap malam GitHub Actions menyalin database (terenkripsi) ke Cloudflare R2, menyimpannya 30 hari, dan menguji pemulihannya sebulan sekali. Ini **wajib aktif sebelum data asli masuk** (`CLAUDE.md` bagian Stack, `docs/kajian-stack.md` 10.11 dan 10.12 Q6). Bagian P6 ini ditarik maju karena tidak bergantung pada P1/P2.

Sasaran sekarang `ssn-staging`. Saat P6, owner cukup mengganti secret supaya sasaran pindah ke `ssn-prod`. Kode tidak berubah, dan **Codex tidak pernah menjalankan apa pun ke `ssn-prod`**.

## Batas berkas (anti-tabrakan)
- **Boleh dibuat atau diubah:** `.github/workflows/cadangan.yml`, `.github/workflows/uji-pulih.yml` (nama boleh disesuaikan, asalkan berkas baru), `scripts/cadangan/**`, dan laporan baru di `docs/modul/platform/` (`DEV-cadangan.md`, `QA-cadangan.md`, `PULIH.md`).
- **Jangan diubah:** `.github/workflows/ci.yml` dan workflow lain milik C#2, `apps/**`, `packages/**`, `supabase/**`, `tests/**`, `wrangler.jsonc`, `package.json` di akar, `pnpm-lock.yaml`, `DEV.md`, dan `QA.md` modul lain.
- Jangan menambah paket npm. Pakai alat yang sudah tersedia di runner GitHub atau dipasang di workflow (mis. `postgresql-client` versi 17, `aws` CLI untuk API S3 R2, `age` atau `gpg`). Sebut alasannya di `DEV-cadangan.md`.
- Bila ternyata perlu menyentuh berkas di luar batas, berhenti dan tanya PM.

## Lingkup

### 1. Cadangan tiap malam (`cadangan.yml`)
- Jadwal sekitar 02.00 WIB (tulis jam UTC-nya), plus tombol jalankan manual (`workflow_dispatch`).
- Salin database lengkap: peran, skema, dan data, **termasuk data skema `auth`** (pengguna dan identitasnya), supaya login dan undangan ikut pulih. Jelaskan di `DEV-cadangan.md` skema mana yang disalin dan yang sengaja dilewati beserta alasannya.
- Koneksi lewat **Session pooler** Supabase (IPv4), karena runner GitHub tidak punya IPv6. Cek ini di dokumentasi Supabase dan tulis sumbernya.
- Hasil salinan dienkripsi sebelum keluar dari runner. Isi bucket R2 saja tidak cukup untuk membaca cadangan. Usulkan cara kunci (mis. pasangan kunci `age`: kunci publik boleh di repo, kunci rahasia disimpan owner dan di GitHub Secret untuk uji pulih) dan jelaskan untung-ruginya.
- Unggah ke R2 lewat API S3, dengan nama berkas bertanggal dan berjam. Simpan juga **berkas ringkasan** (manifest): waktu, ukuran, checksum, versi Postgres, dan jumlah baris per tabel.
- Simpan 30 hari. Lebih disukai aturan siklus hidup (lifecycle rule) R2 yang dipasang owner. Skrip memeriksa dan melaporkan bila ada berkas lebih tua dari 31 hari.
- Gagal di langkah mana pun membuat workflow merah, sehingga GitHub mengirim email kegagalan ke pemilik repo. Log tidak boleh memuat kunci, password, atau string koneksi.

### 2. Uji pulih bulanan (`uji-pulih.yml`)
- Jadwal sebulan sekali plus tombol manual.
- Ambil cadangan terbaru dari R2, dekripsi, lalu pulihkan ke Postgres sementara di dalam runner (container service Postgres 17). **Bukan** ke `ssn-staging` atau `ssn-prod`.
- Bandingkan jumlah baris per tabel dengan manifest. Selisih apa pun membuat workflow merah.
- Tulis ringkasan hasil di halaman ringkasan workflow (job summary).

### 3. Project gratis tidak tertidur
- Supabase Free menjeda project setelah sekitar 1 minggu tanpa aktivitas. Cari di dokumentasi Supabase apa yang dihitung sebagai aktivitas dan apakah koneksi cadangan malam sudah cukup.
- Bila tidak cukup atau tidak jelas, tambahkan panggilan ringan harian yang aman (tanpa mengubah data) di workflow cadangan. Tulis sumber dan kesimpulannya di `DEV-cadangan.md`.

### 4. Bukti tanpa akun asli
Codex tidak punya kunci R2 atau Supabase cloud. Buktikan alurnya secara lokal dan di CI cabang:
- Sumbernya Supabase lokal (`supabase start`) yang diisi tabel dan baris contoh (dibuat di dalam skrip uji, bukan migrasi di `supabase/`), termasuk satu pengguna `auth` contoh dengan domain `example.test`.
- Tujuannya penyimpanan tiruan S3, mis. MinIO dalam container, atau folder lokal di balik variabel yang sama.
- Jalankan salin → enkripsi → unggah → unduh → dekripsi → pulihkan → cocokkan jumlah baris. Uji juga skenario gagal: kunci salah, berkas rusak (checksum), dan jumlah baris berbeda. Ketiganya harus merah.
- Uji ini berjalan di workflow milik C#3 sendiri pada push ke `codex/p6a`, bukan di `ci.yml`.

### 5. Panduan pulih untuk manusia (`docs/modul/platform/PULIH.md`)
Langkah bernomor dalam bahasa sederhana untuk memulihkan database bila terjadi musibah: siapa memegang kunci, cara mengambil berkas dari R2, cara memulihkan ke project Supabase baru, dan cara memeriksa hasilnya. Tidak memuat nilai kunci apa pun.

## Kriteria selesai
- [ ] Alur lengkap bagian 4 lolos di lokal dan di workflow C#3 pada `codex/p6a`, termasuk tiga skenario gagal yang harus merah. CI `ci.yml` tetap hijau.
- [ ] Data skema `auth` contoh ikut pulih (dibuktikan dengan jumlah baris).
- [ ] Daftar nama GitHub Secrets dan pengaturan R2 yang harus diisi owner tertulis di `DEV-cadangan.md`, tanpa nilai.
- [ ] Kesimpulan "project tertidur" beserta sumbernya ada di `DEV-cadangan.md`.
- [ ] `git diff --stat main...codex/p6a` hanya menyentuh berkas yang diizinkan.
- [ ] `PULIH.md` bisa diikuti orang awam.
- [ ] `QA-cadangan.md`: tiap kriteria → lolos/gagal + bukti, dan daftar yang belum bisa diuji (R2 dan `ssn-staging` asli, yang diuji setelah owner mengisi secret dan cabang digabung).
- [ ] Tidak ada layar yang berubah, jadi tidak perlu pratinjau lokal. Laporkan hasilnya ke owner dan PM.

## Yang dikerjakan owner (dipandu PM, bukan Codex)
1. Cloudflare: mengaktifkan R2, membuat bucket dan token API khusus bucket itu, dan memasang aturan hapus otomatis 30 hari.
2. Membuat dan menyimpan kunci enkripsi sesuai cara yang dipilih.
3. GitHub: mengisi secret (koneksi `ssn-staging` lewat pooler, kunci R2, kunci enkripsi).
4. Setelah cabang digabung: menjalankan workflow manual sekali, lalu PM memeriksa hasilnya.

## Di luar lingkup
`ssn-prod`, penyimpanan berkas (Supabase Storage, belum dipakai), pemantauan galat (Sentry), dan uji kecepatan HP.
