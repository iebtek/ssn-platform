# P13f: kartu ringkas tidak menggeser tabel saat dimuat

> Dibuat PM 3 Des 2026 dari temuan CI gabungan P13 (p8b WebKit 360, commit `6b13457`) dan keputusan owner "1a". Untuk **C#2**. Cabang `codex/p13f` dari `origin/codex/p13-gabung` (sudah berisi P13a–e). Keputusan: **PRD 211**.

## Masalah
Tiga kartu lipat memakai `_bersama/kartu-ringkas-hari-ini.tsx` (`KartuRingkasHariIni`): **Opname hari ini** (`stok-opname/kartu-opname-hari-ini.tsx`), **Produksi hari ini** (`log-produksi/kartu-produksi.tsx`), **PO belum difakturkan** (`purchase-order/kartu-po-belum-difaktur.tsx`). Saat halaman dibuka, kartu tampil kecil ("Memuat…") atau tidak tampil sama sekali (`if (!data) return null`), lalu membesar setelah data datang. Tabel di bawahnya terdorong turun ±75 px; di HP, ketukan pada baris bisa mengenai baris lain (terbukti di tes p8b WebKit 360).

## Lingkup
1. Kerangka (skeleton) saat memuat dibuat **di komponen bersama** `KartuRingkasHariIni`, bukan ditambal per kartu: prop mis. `memuat` → kartu tampil dengan judul, ikon, keterangan asli, lalu kotak abu kerangka di posisi angka besar, garis segmen, dan legenda, dengan **tinggi sama dengan kartu tertutup berisi data** (laptop dan HP). Pola kerangka mengikuti `_bersama/muat.tsx` yang sudah ada (warna, animasi, `aria-busy`).
2. Bila kartu tersimpan **terbuka** (localStorage `ssn:kartu-ringkas:<kunci>`), kerangka juga memesan tempat isi: kerangka baris tabel/daftar setinggi isi maksimum yang sudah dipakai kartu itu (tinggi maks area gulir saat ini), supaya tabel halaman tidak terdorong saat data datang.
3. Ketiga kartu memakai kerangka ini selama data pertama belum ada. Muat ulang (↻, refresh 15 menit, setelah simpan) **tidak** kembali ke kerangka; data lama tetap tampil.
4. Galat tetap memakai pola satu kotak galat yang sudah ada (P13e/Stok Opname), tidak berubah.
5. Keadaan kosong ("Semua PO sudah difakturkan", "Belum ada Rencana Produksi hari ini", dst.) boleh lebih pendek dari kerangka; geser **ke atas** karena kosong diterima.
6. Tes `tests/p8b-produksi.spec.ts` yang dibuat menunggu kartu di `6b13457` boleh dibiarkan (tidak wajib dicabut).

## Tidak berubah
Tampilan kartu setelah data datang (sama persis dengan mockup 206/208/210 dan hasil P13b/c/e), Beranda, halaman lain, database.

## Wilayah berkas
`_bersama/kartu-ringkas-hari-ini.tsx`, tiga berkas kartu di atas, `_bersama/muat.tsx` hanya bila perlu ekspor kelas kerangka, `tests/p13f-*`, `docs/modul/produksi-ck/DEV-P13f.md`, `QA-P13f.md`, `qa-screenshot/p13f/`.

## Uji
- **Tes penjaga** `tests/p13f-kartu-tanpa-geser.spec.ts`: untuk ketiga halaman (Stok Opname, Log Produksi, Faktur Pembelian), di Chromium 360/1280 dan WebKit 360, kartu tertutup dan terbuka: tahan respons RPC kartu (route delay) → catat posisi atas tabel halaman → lepas respons → posisi atas tabel bergeser **≤ 2 px** saat data berisi (≥ 5 baris). Daftar halaman dalam satu tabel di tes supaya kartu baru mudah ditambahkan.
- Tes kerangka punya `aria-busy="true"` dan judul kartu sudah terbaca saat memuat.
- Regresi: p13a–p13e, p8b, memuat-ck di tiga proyek; axe kontras tetap lulus.
- Tangkapan `qa-screenshot/p13f/`: tiap kartu saat memuat vs setelah data (360 dan 1280, tertutup), bersebelahan.

## Kriteria selesai
Semua uji lulus, `DEV-P13f.md` (+ "Sisa untuk PM") dan `QA-P13f.md`. Commit, push `codex/p13f`, lapor singkat, berhenti.
