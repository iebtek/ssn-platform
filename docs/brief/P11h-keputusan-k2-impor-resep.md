# P11h: Terapkan keputusan owner K2 pada pembaca resep impor

> Dibuat PM 30 Nov 2026. Untuk **C#2**, cabang `codex/p11h` dari `origin/main` (`.worktrees/p4`, jalur 2).
> Dasar: laporan K2 di `DEV-P11c.md` dan keputusan owner 30 Nov (di bawah). Pembaca: `packages/domain/src/impor/resep.ts` (`bacaResepImpor`, P9c).

## Keputusan owner K2 (30 Nov 2026)
| # | Hal | Keputusan |
|---|---|---|
| 1 | **Bumbu Kuah Creamy Kerry** (tanpa awalan "CK-") | **Ikut diimpor** sebagai produk CK. |
| 2 | **CK-Dimsum Goreng Keju** memakai Adonan Wonton tanpa daun Pre | Sub-resep terpisah **"Adonan Wonton tanpa daun Pre"**; takarannya diisi Owner/Manager di aplikasi setelah impor. |
| 3 | 10 kemasan jual tanpa isi per kemasan dan komposisi packing | Diisi di aplikasi setelah impor (Kemasan jual + Acuan Packing). |
| 4 | 24 Draf perlu ditinjau | Impor sebagai Draf; Owner/Manager cek satu per satu sebelum Aktifkan. |

## Lingkup
1. Butir 1: `bacaResepImpor` tidak lagi melewati Bumbu Kuah Creamy Kerry (`produk-tanpa-awalan-perlu-keputusan` untuk nama itu). Produk lain tanpa awalan "CK-" tetap dilewati dengan kode yang sama.
2. Butir 2: pertanyaan `adonan-wonton-tanpa-daun-pre` diganti hasil yang mengikuti keputusan: Draf Dimsum Goreng Keju menunjuk sub-resep "Adonan Wonton tanpa daun Pre" yang ikut dibuat sebagai Draf **perlu ditinjau** (salinan Adonan Wonton tanpa baris daun Pre bila takaran tersedia; bila tidak, Draf kosong perlu ditinjau). Bila ini tidak mungkin tanpa mengubah RPC `ck_impor_resep_draf`, tulis di "Sisa untuk PM" dan biarkan Draf menunjuk Adonan Wonton dengan tanda perlu ditinjau.
3. Butir 3 dan 4 tidak mengubah kode; pastikan Draf terkait tetap bertanda perlu ditinjau dan dialog Impor P11c menampilkan namanya.
4. Perbarui angka di `DEV-P11c.md` bagian K2 lewat `DEV-P11h.md` (jumlah Draf, perlu tinjau) dengan `python3 scripts/ck/cek-impor-resep.py --masalah` (jumlah dan nama saja, tanpa takaran/harga). Workbook tidak disalin ke repo.

## Tes
- Unit domain: Bumbu Kuah Creamy Kerry menjadi Draf; produk tanpa awalan lain tetap dilewati; Dimsum Goreng Keju sesuai butir 2.
- Fixture sintetis P9c diperluas seperlunya (tanpa data owner).
- Typecheck, lint, unit, build lulus; spec impor P11c tetap lulus.

## Wilayah berkas
- `packages/domain/src/impor/`, tesnya, `scripts/ck/cek-impor-resep.*` bila perlu, `docs/modul/produksi-ck/DEV-P11h.md`.

## Kriteria selesai
- Commit, push, lapor singkat, berhenti.
