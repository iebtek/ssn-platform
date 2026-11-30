# P10c: Detail Stok — kartu Informasi stok baru, angka rata kanan; kolom "Dijual ke Outlet" di Bahan Baku

> Dibuat PM 30 Nov 2026 dari temuan owner (2 A, 5 A) dan sisa P9z. Untuk **C#3**, cabang `codex/p10c` dari `origin/main` setelah P9x digabung (`.worktrees/p5`, jalur 3).
> Acuan:
> - Masalah: `docs/modul/produksi-ck/referensi-owner-fase2-minor/19-pergerakan-stok-rata.png` dan `20-informasi-stok-lama.png`.
> - **Mockup yang disetujui owner**: `docs/modul/produksi-ck/referensi-owner-fase2-minor/mockup-22-detail-stok.html`, tab **Usulan A · ringkas**.

## Lingkup
1. **Pergerakan Stok** (`inventori-stok/page.tsx`): kolom Perubahan dan Stok Setelah rata kanan lewat `kolomAngka`, seperti tabel Riwayat Harga Beli di halaman yang sama. Angka negatif tetap memakai tanda minus yang sekarang.
2. **Kartu Informasi stok** mengikuti Usulan A.
   - Nama barang tidak diulang, karena sudah ada di `KepalaDetail`.
   - **Baris atas**: "Stok sekarang" angka besar plus satuan dasar, garis kecil seberapa jauh stok dari minimum, dan teks "Min 10.000 ml · kurang 9.989 ml".
     - Bila minimum kosong, garis dan teks kurang tidak tampil, dan teksnya "Min —".
     - Bila stok ≥ minimum, teks "kurang" tidak tampil.
   - Di sebelah stok: "Harga modal rata-rata", per satuan dasar (tebal) dan per satuan lain (redup). Hanya tampil bila `data.harga` (izin harga) seperti sekarang.
   - **Garis pemisah**, lalu grid label di atas dan nilai tebal di bawah. Polanya meniru `<dl>` di `log-produksi/form-log.tsx` sekitar baris 219: SKU, Jenis, Kategori, Satuan dasar, Konversi satuan ("1 Liter = 1.000 ml" sebagai lencana kecil).
   - Grid 3 kolom di laptop, 2 kolom di 360 px. Pakai token tema, tanpa warna mentah. Warna garis stok mengikuti status (Menipis/Habis/Aman) dari token lencana yang sudah ada.
3. **Kolom "Dijual ke Outlet" di daftar Bahan Baku** (sisa P9z).
   - `DaftarInduk` (`_bersama/induk.tsx`) mendapat tombol **Kolom** opsional, meniru `ProductFilter columns` di `purchase-order/daftar.tsx`. Tombol hanya muncul bila halaman memberi daftar kolom opsional.
   - Bahan Baku memberi kolom opsional "Dijual ke Outlet" (Ya/—), **tersembunyi secara bawaan**.
   - Supplier dan Data Pembeli tidak berubah.

## Di luar lingkup
- Daftar Inventori Stok.
- Isi Pergerakan Stok selain perataan.
- Perhitungan harga modal.

## Tes
- `tests/p10c-detail-stok.spec.ts`, Chromium 360 dan 1280:
  - Perubahan dan Stok Setelah rata kanan (cek `text-align` atau kelas `kolomAngka`).
  - Kartu menampilkan label SKU, Jenis, Kategori, Satuan dasar, dan Konversi satuan.
  - Nama barang tidak muncul dua kali di kartu.
  - Teks "kurang" muncul untuk barang menipis.
  - Bahan Baku: kolom "Dijual ke Outlet" tersembunyi, lalu muncul setelah dicentang di Kolom.
- Regresi `p9u-*`, `p5-stok`, `p3-data-induk`, `p9z`, dan `keseragaman-daftar`.

## Wilayah berkas
- `apps/web/app/central-kitchen/inventori-stok/page.tsx`, `inventori-stok/tampilan.tsx`.
- `_bersama/induk.tsx` (hanya tombol Kolom opsional), `bahan-baku/page.tsx`.
- Tes.
- `docs/modul/produksi-ck/DEV-P10c.md`, `QA-P10c.md`, dan `qa-screenshot/p10c/`.

## Kriteria selesai
- Kartu sama dengan mockup Usulan A.
- Typecheck, lint, unit, build, dan spec terkait lulus.
- DEV memuat bagian "Sisa untuk PM".
- Commit, push, lapor singkat, berhenti.
