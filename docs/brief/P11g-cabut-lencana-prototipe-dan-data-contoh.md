# P11g: Cabut lencana "Prototipe" dan data contoh fase 2

> Dibuat PM 30 Nov 2026. Untuk **C#1**, cabang `codex/p11g` dari `origin/main` **setelah P11d, P11e, P11f digabung** (PM mengabari). `.worktrees/p3`, jalur 1.
> Dasar: `skema-fase2.md` bagian 9.4 ("Setelah gelombang 3: lencana Prototipe hilang dari semua menu fase 2"). Owner 30 Nov: cek Staging sekali, lalu uji tim CK (langkah 17).

## Lingkup
1. Hapus `LencanaPrototipe` (`rencana-produksi/tampilan.tsx`) dan semua pemakaiannya (Rencana, Log, detail QC, serta lencana serupa di Acuan, Penjualan, Harga Produk, Inventori Stok, Beranda bila ada).
2. Hapus data contoh fase 2 yang tidak lagi dipakai layar: `contoh.ts`/`contoh-kelompok.ts` di `acuan-produksi`, `log-produksi`, `rencana-produksi`, `penjualan-ke-outlet`, `inventori-stok`, `beranda`, serta cabang kode `[Contoh]` di layar. Data contoh yang masih dipakai tes dipindah ke `tests/` atau fixture database.
3. Tidak ada teks `[Contoh]` atau "Prototipe" yang tampil ke pengguna di menu Central Kitchen.
4. Tampilan lain tidak berubah.

## Tes
- Tes penjaga statis: tidak ada `LencanaPrototipe`, `[Contoh]`, atau impor `contoh` di `apps/web/app/central-kitchen/**` (kecuali `contoh-komponen/` halaman gaya bila memang tersembunyi dari menu; sebut di DEV).
- Playwright Chromium 360/1280: tiap menu fase 2 terbuka tanpa lencana dan tanpa `[Contoh]`.
- Regresi penuh lulus; typecheck, lint, unit, build lulus.

## Wilayah berkas
- `apps/web/app/central-kitchen/**` (hapus lencana dan contoh saja), `tests/`, `docs/modul/produksi-ck/DEV-P11g.md`, `QA-P11g.md`.

## Kriteria selesai
- Semua menu fase 2 tampil sebagai fitur jadi, memakai data database.
- Commit, push, lapor singkat, berhenti.
