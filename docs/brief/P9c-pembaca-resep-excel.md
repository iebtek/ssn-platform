# P9c — Pembaca resep dari Excel (impor Acuan Produksi sebagai Draf)

> Dibuat PM 29 Nov 2026 (owner T1 = 1 A: resep diimpor otomatis sebagai Draf, owner cek lalu Aktifkan; owner 1 A malam ini: mulai sekarang). Satu agent: C#1, cabang `codex/p9c` (`.worktrees/p3`, jalur 1) dari `origin/main` terbaru.
> Pola sama dengan **P3i** (impor data induk fase 1): logika murni TypeScript + laporan + skrip cek lokal yang hanya mencetak angka. **Tanpa migrasi database**, karena tabel fase 2 belum final (`docs/modul/produksi-ck/skema-fase2.md`, DRAF). Penyimpanan ke database dikerjakan saat integrasi fase 2 memakai kontrak dari brief ini.

## Sumber
- Berkas `CK Stock (4).xlsx`, tab `HPP Database` (resep/BOM per produk), di laptop owner: `~/Documents/claude-project/SN-Sistem/data-sumber/`. **Boleh dibaca, jangan disalin ke repo, jangan mencetak isi** selain angka ringkasan, nama kolom, dan nama produk/bahan yang masuk laporan masalah.
- Aturan: PRD bagian 7 "Fase 2" butir impor (61 → 55 → 52 produk, Bumbu Kuah Creamy Kerry, 99 bahan unik, sub-resep "Liat Resep X diatas", CK-Adonan Wonton koreksi M75), PRD 162–164, 170, 174, keputusan 48, `ISIAN-OWNER-FASE2.md` (B2–B15 produk Dagang dinonaktifkan, bagian C resep turunan), `scripts/ck/cek-impor.py` (cara membaca xlsx tanpa paket baru).

## Lingkup
1. **Logika murni** `packages/domain/src/impor/resep.ts`:
   - Masukan: larik baris sel dari tab `HPP Database`, daftar bahan dan produk yang sudah ada di database (nama, SKU, satuan dasar), dan tabel padanan (bila ada).
   - Keluaran per produk: satu **Draf versi 1**, berisi jenis (Produk / Sub Produk), satuan dasar, hasil standar (kolom M), hasil real awal, biaya tambahan %, toleransi 5%, dan baris resep (bahan atau produk sumber + takaran satuan dasar).
   - **Laporan**: produk terbaca, dilewati beserta alasannya (Old/Riset, tiga produk usang, Dagang PRD 164), bahan cocok otomatis (beda huruf/spasi, tanpa SKU), bahan **tidak cocok** (satu per satu), sub-resep yang ditautkan, koreksi impor, peringatan (mis. hasil standar > hasil real awal), dan **daftar produk yang Kemasan jual-nya perlu diisi owner** (Acuan Packing tidak ada di Excel, jangan ditebak).
2. **Aturan khusus**:
   - Baris "Liat Resep X diatas" menjadi baris sumber Sub Produk X, bukan bahan hilang. Produk yang dipakai sebagai sumber di resep lain berjenis **Sub Produk**.
   - "Kulit sisa produksi Minyak Bawang" = **hasil sampingan** Minyak Bawang (PRD 163), bukan bahan tidak cocok. Laporkan sebagai usulan hasil sampingan.
   - CK-Adonan Wonton: M75 kosong → hasil standar 24.000 g dari koreksi impor (keputusan 48), hasil real awal 24.375 g, dan disebut di laporan. Bila M75 kelak terisi angka lain, nilai Excel yang dipakai dan selisihnya dilaporkan.
   - Baris dua produk dalam satu baris dilaporkan, tidak dipecah sendiri.
   - "Dimsum Goreng Keju" (Adonan Wonton tanpa daun pre, `ISIAN-OWNER-FASE2.md` bagian C) masuk laporan sebagai **pertanyaan owner**.
   - Putaran sub-resep atau > 3 tingkat ditolak dengan pesan (pakai validasi P9a1 `packages/domain/src/produksi/acuan.ts` bila cocok).
   - Impor dijalankan dua kali memberi hasil sama.
3. **Contoh kasus** `packages/domain/fixtures/impor/resep-contoh.json` dengan data **buatan** (bukan isi Excel owner), yang menutup semua aturan di atas.
4. **Skrip cek lokal** `scripts/ck/cek-impor-resep.*`: membaca berkas asli dan mencetak **angka saja**, yaitu jumlah produk per tahap (61/55/52), Draf terbentuk, Sub Produk, sub-resep tertaut, bahan unik, cocok otomatis, tidak cocok, dan koreksi. Bila tidak cocok dengan PRD, laporkan bedanya. Jangan menebak.
5. **DEV-P9c.md**: kontrak keluaran (bentuk JSON per Draf) untuk RPC impor saat integrasi fase 2, plus daftar keputusan owner yang muncul dari laporan.

## Wilayah berkas
`packages/domain/src/impor/resep*.ts` (+ tes), `packages/domain/fixtures/impor/resep*`, `packages/domain/src/index.ts` atau ekspor `./impor` (satu baris), `scripts/ck/cek-impor-resep*`, `docs/modul/produksi-ck/DEV-P9c.md`, `QA-P9c.md`.

## Kriteria selesai
- `pnpm --filter @ssn/domain test` + `typecheck` lolos, cakupan ≥ 90%.
- Skrip cek dengan berkas asli menghasilkan angka di `QA-P9c.md` (angka saja), dengan selisih terhadap PRD dijelaskan.
- Laporan masalah untuk owner ditulis ringkas di QA (nama produk/bahan boleh, tanpa takaran/harga).
- Commit, push, lapor singkat ke PM.
