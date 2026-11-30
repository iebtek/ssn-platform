# P10e: Bilah cari dan filter selalu satu baris di laptop

> Dibuat PM 30 Nov 2026 dari temuan owner. Untuk **C#3**, cabang `codex/p10e` dari `origin/main` setelah P10 digabung (`.worktrees/p5`, jalur 3).

## Latar
- Di Supplier, PO, dan Stok Opname, kotak cari berlebar tetap (`h-8 w-40 lg:w-56`, contoh di `stok-opname/layar.tsx`). Kotak cari dan filter jadi satu baris.
- **Harga Produk, Penjualan ke Outlet, Log Produksi, dan Rencana Produksi** memberi `Input` tanpa batas lebar ke `TabelCK cari=`. Akibatnya kotak cari memenuhi baris dan filter turun ke baris kedua.
- Acuan Produksi dan Acuan Packing memakai `md:max-w-sm`, jadi lebarnya juga berbeda.
- Owner minta semuanya seragam satu baris dan tidak terulang.

## Lingkup
1. **Atur lebar di satu tempat.** `_bersama/bilah-filter.tsx` (`BilahFilter`) membungkus slot `cari` dengan lebar standar yang sama dengan Supplier/PO, dan input di dalamnya mengisi pembungkus itu.
   - Di HP, perilaku sekarang dipertahankan: cari di baris 1 bersama Kolom, filter di baris 2 yang bisa digulir.
   - Bila daftar seperti Supplier/PO/Faktur/Inventori tidak memakai `BilahFilter`, cari pola bilahnya dan samakan lebarnya. Sebut di DEV.
2. **Hapus kelas lebar buatan halaman** pada input cari (mis. `md:max-w-sm`, `w-40 lg:w-56`) bila sudah diatur pembungkus, supaya tidak ada dua sumber lebar.
3. **Tinggi input** cari seragam dengan tombol filter (`h-8`), seperti Stok Opname.
4. **Tes penjaga** di `tests/keseragaman-daftar.spec.ts`, untuk semua menu daftar sidebar di 1280 px: kotak cari dan tombol filter pertama berada di baris yang sama (selisih `top` ≤ 2 px), dan lebar kotak cari sama dengan Supplier (selisih ≤ 2 px).
5. **Aturan tetap**: satu baris di `AGENTS.md` bagian Aturan kode:
   > "**Bilah cari satu pintu (owner 30 Nov)**: lebar kotak cari diatur `BilahFilter`; halaman tidak memberi kelas lebar sendiri; di laptop cari dan filter selalu satu baris (dijaga `keseragaman-daftar`)."

## Di luar lingkup
- Isi filter.
- Logika cari.
- Kolom tabel (P10f).

## Tes
- `keseragaman-daftar` dengan pemeriksaan baru.
- Regresi `p8g3-*`, `p9n-*`, `p10a`, `p10b`, `p8a-acuan`, `p9m-log-produksi`, dan spec Penjualan, di Chromium 360/1280 dan WebKit 360.

## Wilayah berkas
- `apps/web/app/central-kitchen/_bersama/bilah-filter.tsx`.
- Props/kelas `cari` di `harga-produk/page.tsx`, `penjualan-ke-outlet/page.tsx`, `log-produksi/page.tsx`, `rencana-produksi/page.tsx`, `acuan-produksi/page.tsx`, `acuan-packing/page.tsx`, `stok-opname/layar.tsx`, `purchase-order/daftar.tsx`, `inventori-stok/page.tsx`, `_bersama/dokumen.tsx`. Hanya bagian input cari.
- `AGENTS.md` (satu baris).
- Tes.
- `docs/modul/produksi-ck/DEV-P10e.md`, `QA-P10e.md`, dan `qa-screenshot/p10e/` (Harga Produk, Penjualan, Log, Rencana di 1280 dan 360, bersebelahan dengan Supplier).

## Kriteria selesai
- Semua menu daftar CK satu baris di 1280.
- Tes penjaga lulus dan terbukti gagal bila satu halaman diberi `w-full` (cek manual, sebut di QA).
- Commit, push, lapor singkat, berhenti.
