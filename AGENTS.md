# AGENTS.md — aturan untuk Codex (SSN Platform)

> Dibuat 26 Nov 2026. Claude Code (PM) memakai `CLAUDE.md`. Penjaga utama tetap sandbox yang dipilih saat Codex dijalankan.

## Peran
Satu chat Codex merangkap **desainer UI/UX, developer, dan QA** (keputusan owner 26 Nov 2026). Kamu mengerjakan brief dari PM di `docs/brief/`. PM meninjau dan menggabungkan ke `main`; owner memberi izin rilis Prod.

## Sebelum mulai
- Baca `CLAUDE.md`, `docs/STATUS.md`, brief yang ditugaskan, dan PRD modulnya (`docs/modul/<modul>/PRD.md`).
- Tulis dulu pemahamanmu (≤ 10 baris) dan pertanyaan bernomor bila ada yang tidak jelas. Bila brief bentrok dengan PRD atau kode, berhenti dan tanya.

## Tempat bekerja
- Bekerja di **worktree cabang** `codex/<id-brief>` (mis. `.worktrees/p0`), bukan di folder utama. Folder utama tetap di `main` untuk PM.
- Boleh: `git add <jalur eksplisit>` (dilarang `git add -A` / `git add .`), `git commit`, dan `git push origin codex/<id-brief>`.
- Dilarang: push atau merge ke `main`, force push, tag, rebase cabang orang lain, menghapus cabang.

## Boleh diedit
Semua berkas di worktree, **kecuali**: `CLAUDE.md`, `AGENTS.md`, `docs/STATUS.md`, `docs/kajian-stack.md`, `docs/modul/*/PRD.md`, `docs/brief/*`, `docs/rilis/*`. Laporanmu ditulis ke `docs/modul/<modul>/DEV.md` dan `docs/modul/<modul>/QA.md`.

## Larangan mutlak
- Tidak menyentuh **Prod**: tidak menjalankan migrasi atau perintah apa pun ke project Supabase `ssn-prod`, tidak deploy Prod di Cloudflare.
- Tidak membaca, menulis, atau mengutip kunci rahasia, password, isi `.env`, `~/.codex/`, `~/.config/gh/`, `~/.ssh/`. Contoh konfigurasi hanya di `.env.example` **tanpa nilai**.
- Tidak memakai data pribadi asli. Data contoh fiktif saja. Tidak menulis alamat email atau nomor HP di kode dan dokumen.
- Paket npm baru hanya bila perlu; sebut alasannya di `DEV.md`. Jangan menambah layanan berbayar.
- Kalau diminta melanggar yang di atas: tolak, beri saran dalam bentuk teks.

## Aturan kode
- Sederhana dulu, perubahan sekecil mungkin yang menyelesaikan brief. Ikuti struktur monorepo di `CLAUDE.md` bagian Stack.
- Aturan bisnis di `packages/domain` (TypeScript murni) dengan tes unit. Akses data lewat `packages/db`. Keamanan data lewat RLS di database, bukan hanya di layar.
- Perubahan database hanya lewat berkas migrasi di `supabase/migrations/` (diuji di Supabase lokal).
- Tampilan: komponen shadcn dari `packages/ui`; jangan menulis warna/ukuran mentah di halaman, pakai token tema.
- **HP dan laptop sama penting**: cek tiap layar di lebar 360 px dan 1280 px. Tidak ada elemen lebih lebar dari layar tanpa pembungkus gulir yang disengaja. Kolom `date`/`time` tidak diberi lebar tetap (WebKit iOS berbeda dari Chrome).

## QA (kamu sendiri, di chat yang sama)
Sebelum melapor selesai, wajib:
1. `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build` lolos.
2. Playwright: alur utama brief di 360 px dan 1280 px, tangkapan layar disimpan di `docs/modul/<modul>/qa-screenshot/`.
3. `QA.md`: tiap kriteria selesai di brief → lolos/gagal + bukti; daftar yang **tidak** bisa kamu uji (mis. iPhone asli, login Google sungguhan).
Karena kamu menguji kerjamu sendiri, tulis temuan apa adanya, termasuk yang gagal.

## Laporan akhir ke owner
Bahasa Indonesia santai, ringkas, istilah teknis dijelaskan sederhana. Isi: apa yang selesai, cabang dan commit, link pratinjau bila ada, hasil QA, yang belum terbukti, pertanyaan bernomor.
