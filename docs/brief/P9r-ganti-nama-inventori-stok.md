# P9r — Menu "Daftar Stok" diganti "Inventori Stok" (nama dan alamat)

> Dibuat PM 30 Nov 2026, feedback minor owner. Keputusan owner: tulisan **dan** alamat link ikut diganti. Ejaan persis **"Inventori Stok"**. Untuk **C#2**, cabang `codex/p9r` dari `origin/main` (`.worktrees/p4`, jalur 2). **Mulai setelah P9j digabung ke main**, karena P9j mengubah `daftar-stok/page.tsx` dan `central-kitchen/page.tsx`.

## Lingkup
1. **Ganti semua tulisan yang terlihat** "Daftar Stok" menjadi "Inventori Stok" di `apps/web/app/central-kitchen/`:
   - menu samping dan pencarian menu
   - judul halaman dan tombol kembali (`asal`)
   - nama tabel (`aria-label`)
   - tautan Beranda "Buka Daftar Stok" → "Buka Inventori Stok"
   - Acuan Produksi "Nama di Daftar Stok" → "Nama di Inventori Stok"
   - panduan pengguna CK, bila ada
   - Cari dengan `git grep -n "Daftar Stok"`.
   - Halaman contoh gaya lama `apps/web/app/gaya/` ikut diganti bila memang tampil sebagai menu CK. Bila hanya arsip gaya, sebut keputusannya di DEV.
2. **Ganti alamat** `/central-kitchen/daftar-stok/` menjadi `/central-kitchen/inventori-stok/`.
   - Pindahkan folder rute.
   - Perbarui semua tautan: `_bersama/induk.tsx` (`Saldo: "daftar-stok"`), Beranda, PO, Penjualan, Stok Opname, dan `stok-opname/transaksi.ts`. Cari dengan `git grep -n "daftar-stok"`.
   - Parameter alamat yang ada, misalnya filter atau `?bahan=`, tetap berfungsi di alamat baru.
3. **Alamat lama tetap jalan.** Membuka `/central-kitchen/daftar-stok/`, termasuk dengan parameter, harus diarahkan ke `/central-kitchen/inventori-stok/` dengan parameter yang sama. Tim mungkin sudah menyimpan link lama.
   - Aplikasi diekspor statis dan disajikan Cloudflare (`wrangler.jsonc`). Pilih cara pengalihan yang paling sederhana dan andal, misalnya `_redirects` aset statis atau halaman pengalih kecil.
   - Jelaskan pilihannya di DEV dan buktikan di pratinjau cabang.
4. **Tes**:
   - Perbarui semua spec dan fixture yang memakai tulisan atau alamat lama, mis. `tests/daftar-stok-fixture.ts`, `akses-peran-ck`, `gaya`, `p5-*`, `p6k-*`, `alur-stok`, `ck-tema-gelap`, `p8a-acuan`.
   - Tambahkan satu tes kecil: buka alamat lama berparameter → mendarat di alamat baru dengan judul "Inventori Stok".
   - Tes `keseragaman-daftar.spec.ts` (P9n) tetap lulus untuk menu yang berganti nama.

## Di luar lingkup
- Tidak mengubah tata letak, kolom, atau perilaku halaman.
- Nama tabel database dan RPC tetap, karena ini hanya label dan rute.
- Dokumen lama di `docs/brief/` tidak perlu diubah.

## Wilayah berkas
- Folder rute `daftar-stok/` → `inventori-stok/`.
- Berkas CK yang memuat tulisan atau alamat lama (hasil `git grep`).
- Konfigurasi pengalihan statis.
- Spec dan fixture terkait.
- `docs/modul/produksi-ck/DEV-P9r.md` dan `QA-P9r.md`.

## Kriteria selesai
- `git grep -n "Daftar Stok\|daftar-stok" -- apps tests` hanya menyisakan pengalihan alamat lama dan pengecualian yang disebut di DEV.
- Typecheck, lint, unit, build, dan spec terkait lulus di Chromium 360/1280.
- Alamat lama terbukti dialihkan di pratinjau `https://codex-p9r-stag.sngroup.workers.dev/central-kitchen/daftar-stok/`.
- DEV memuat bagian "Sisa untuk PM".
- Commit, push, lapor singkat, berhenti.
