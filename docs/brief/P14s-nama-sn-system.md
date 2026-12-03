# P14s: ganti nama aplikasi menjadi "SN System"

> Dibuat PM 4 Des 2026 atas keputusan owner (K14 di `docs/modul/hrd/peta-migrasi.md`, owner 1 A). Hanya ke Staging.

## Lingkup
1. Semua teks yang tampil ke pengguna "SSN Platform" → **"SN System"**: judul tab (`apps/web/app/layout.tsx`, jadi "SN System · Seblak Ngambek"), halaman Masuk ("Masuk ke SN System"), halaman Kebijakan Privasi (judul, metadata, isi).
2. Cari juga di `apps/web/public` (manifest, ikon berlabel) dan teks lain yang tampil; jangan ubah nama repo, paket, folder, variabel, atau dokumen di `docs/`.
3. Tata letak halaman Masuk **tidak** diubah di tugas ini (desain login-04 menyusul di M0).
4. Perbarui tes yang mencari teks lama (`tests/akses.spec.ts`, `tests/area.spec.ts`, `tests/p9b-aktivitas-sesi.spec.ts`, dan lainnya bila ada).

## Uji
Playwright Chromium 360/1280 + WebKit 360 untuk spes yang diubah + `rg "SSN Platform" apps tests` kosong. Typecheck, lint, build.

## Kriteria selesai
Commit, push `codex/p14s`, lapor singkat, berhenti. Tanpa DEV/QA terpisah (catat ringkas di pesan commit).
