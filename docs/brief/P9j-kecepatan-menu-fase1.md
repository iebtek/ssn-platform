# P9j — Percepat menu fase 1 sebelum live

> Dibuat PM 29 Nov 2026 (owner 3 A). Untuk **C#3**, cabang `codex/p9j` dari `origin/main` (`.worktrees/p5`, jalur 3). Dasar: `docs/modul/produksi-ck/QA-P9h.md` (angka, jejak, dan usulan) dan pola optimasi P6k (`DEV-P6k.md`). **Tanpa perubahan tampilan atau aturan bisnis.** Yang dilihat pengguna harus sama persis, hanya lebih cepat.

## Target (simulasi P9h yang sama, median tiga percobaan)
| Menu | Sekarang | Target |
|---|---|---|
| Purchase Order: buka / simpan | 2.418 / 1.071 ms | ≤ 2.000 / ≤ 1.000 |
| Faktur Pembelian: buka / simpan | 2.316 / 1.294 ms | ≤ 2.000 / ≤ 1.000 |
| Stok Terbuang: simpan | 1.144 ms | ≤ 1.000 |
| Pindah pertama, semua menu | 513–1.606 ms | turun sebanyak mungkin, target 500 ms. Bila tidak tercapai, jelaskan sisa penghalangnya |

## Lingkup
1. **Kenaikan JS bersama ±31 KiB sejak P6k** di semua menu: cari asalnya (bandingkan chunk build P6k `a4b1e32`-putaran-2 dengan `main`), lalu kembalikan bila bisa.
2. **Pisahkan kode form dari daftar** di Purchase Order, Faktur Pembelian, Stok Opname, dan Stok Terbuang (muat saat form dibuka). Faktur: baca data PO hanya saat pengguna memilih "dari PO".
3. **Ambil data bersamaan, bukan bergantian** bila tidak saling bergantung (mis. izin harga + satuan di PO, saldo + harga di Bahan Baku). Daftar dasar boleh tampil dulu, lalu kolom yang dilindungi izin harga menyusul (pola memuat yang sudah ada).
4. **Simpan**:
   - PO dan Faktur: pesan berhasil tampil begitu RPC simpan selesai, lalu daftar terkait disegarkan di latar (pola `cache-ck.ts`).
   - Stok Terbuang: foto mulai diunggah setelah dipilih. Aturan foto wajib tetap berlaku, dan unggahan yang dibatalkan tetap dibersihkan.
5. **Beranda**: unduhan Recharts ditunda sampai kartu tugas tampil.
6. **Pemanasan satuan dari Beranda** dibatasi hanya untuk rute yang memerlukannya.
7. Ukur ulang dengan `scripts/ukur/menu-p9h.mjs`. Tabel sebelum/sesudah ditulis di QA-P9j untuk 15 menu.

## Batasan
- Jangan menambah migrasi. Bila perlu, lapor ke PM dulu, karena urutan migrasi bentrok dengan cabang P9f yang ditahan.
- Pesan, urutan elemen, dan perilaku tombol tidak berubah. Semua tes Playwright fase 1 yang ada tetap lolos tanpa mengubah harapan tampilannya.

## Wilayah berkas
`apps/web/app/central-kitchen/{purchase-order,faktur-pembelian,stok-opname,stok-terbuang,bahan-baku,daftar-stok,supplier,data-pembeli}/**`, `apps/web/app/central-kitchen/page.tsx` dan `beranda/**`, `apps/web/app/central-kitchen/_bersama/**` (koordinasi: C#2 tidak menyentuh `_bersama` di P9i), konfigurasi build `apps/web/next.config.*` bila perlu, `scripts/ukur/**`, `tests/p9j-*`, `DEV-P9j.md`, `QA-P9j.md`. Jangan menyentuh layar fase 2 (`acuan-*`, `rencana-*`, `log-*`, `penjualan-*`, `harga-produk`).

## Kriteria selesai
Target di atas tercapai, atau sisa penghalang dijelaskan dengan bukti. Typecheck, lint, build, dan seluruh Playwright fase 1 + gaya lolos di 360/1280. Commit, push, lapor singkat (tabel target sebelum/sesudah), berhenti.
