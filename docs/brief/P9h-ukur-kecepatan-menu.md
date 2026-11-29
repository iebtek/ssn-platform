# P9h — Ukur kecepatan semua menu CK (hanya laporan)

> Dibuat PM 29 Nov 2026 (owner 2 A). Untuk **C#3**, setelah P9d digabung. Cabang `codex/p9h` dari `origin/main` (`.worktrees/p5`, jalur 3). **Tanpa mengubah kode aplikasi.** Boleh menambah skrip ukur.

## Tujuan
Target CLAUDE.md di HP 4G: **buka ≤ 2 dtk, pindah layar ≤ 0,5 dtk, simpan ≤ 1 dtk**. P6k sudah mengukur sebagian menu fase 1. Sekarang ukur **semua menu** di sidebar CK, yaitu fase 1, Beranda baru P9d, dan prototipe fase 2, supaya yang lambat ketahuan sebelum live.

## Cara ukur
- Sama persis dengan P6k (`docs/modul/produksi-ck/QA-P6k.md`):
  - Chromium 360 px, CPU 4× lebih lambat, unduh 9 Mbps / unggah 1,5 Mbps, latensi 20 ms + 150 ms per permintaan Supabase.
  - Median tiga percobaan.
  - Database lokal jalur 3 baru direset dan diisi fixture P6k (120 bahan, 30 supplier, 50 dokumen per menu transaksi).
  - Pakai ulang skrip P6k bila ada. Bila belum ada, buat skrip di `scripts/ukur/` supaya bisa diulang.
- Untuk tiap menu, ukur:
  - **Buka**: konteks browser baru sampai isi tampil.
  - **Pindah pertama** dan **pindah ulang** dari menu lain lewat sidebar.
  - **Simpan**: hanya untuk menu fase 1 yang sudah tersambung database.
  - **JS gzip** sampai isi tampil.
  - **Jumlah permintaan Supabase**.
- Prototipe fase 2 (data contoh) tetap diukur waktu buka/pindah dan JS-nya. Tandai "data contoh" karena angkanya belum termasuk database.

## Isi `docs/modul/produksi-ck/QA-P9h.md`
1. Tabel per menu: semua angka di atas, plus tanda ✅/❌ terhadap target.
2. Untuk tiap ❌: dugaan penyebab dengan bukti (chunk terbesar, permintaan berurutan, data terlalu banyak) dan usulan perbaikan satu baris dengan besarnya (kecil/sedang/besar). **Jangan memperbaiki.**
3. Bandingkan dengan angka P6k untuk menu yang sama. Sebut bila ada yang memburuk.

## Wilayah berkas
`scripts/ukur/**` (baru), `docs/modul/produksi-ck/QA-P9h.md`, `DEV-P9h.md` (cara menjalankan skrip). Dilarang mengubah `apps/**`, `packages/**`, `supabase/**`, dan `tests/**`.

## Kriteria selesai
Semua menu sidebar CK terukur. Matikan Supabase jalur 3, commit, push `codex/p9h`, lapor singkat (jumlah menu ✅/❌ + 3 terlambat), lalu berhenti.
