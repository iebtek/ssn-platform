# P9y: Log Void tetap tampil, Void Rencana yang sudah berjalan jelas

> Dibuat PM 30 Nov 2026 dari temuan owner. Untuk **C#1**, cabang `codex/p9y` dari `origin/main` setelah P9v digabung (`.worktrees/p3`, jalur 1).
> Gambar acuan: `docs/modul/produksi-ck/referensi-owner-fase2-minor/15-log-void-tersembunyi.png`.

## Latar
1. **Daftar Log Produksi menyembunyikan Log Void** saat filter Status kosong (`log-produksi/page.tsx:51`: `status.length ? … : r.status !== "Void"`). Ini mengikuti PRD keputusan 63(4) tanggal 16 Nov, "Void tersembunyi".
   - Owner 30 Nov (5 A) mengganti keputusan itu: **semua status tampil secara bawaan**, dan baru tersembunyi bila disaring lewat filter Status.
   - Menu daftar lain sudah begitu. PM mengecek dengan grep `!== "Void"` di `central-kitchen/**` dan hanya Log Produksi yang berbeda.
2. **Void Rencana** (`rencana-produksi/form-rencana.tsx:174–181`) hanya membatalkan produk yang belum dimasak (`!terkunci`). Produk yang sudah dimasak tetap berjalan, sehingga status rencana tetap "Berjalan". Masalahnya, pesannya berbunyi "Rencana produksi di-Void." dan membuat owner mengira Void gagal.

Keputusan owner 30 Nov (4 A): perilakunya dipertahankan, yaitu hanya produk yang belum dimasak yang batal, tapi semuanya dibuat jelas.

## Lingkup
1. **Log Produksi**:
   - Filter kosong = semua status tampil, termasuk Void. Pilihan "Void" di filter Status tetap ada.
   - Lencana Void memakai komponen `Status` yang sudah ada.
2. **Tes penjaga keseragaman status.** Tambah satu pemeriksaan ke `tests/keseragaman-daftar.spec.ts` (atau spec baru yang meniru polanya): untuk tiap menu daftar yang punya data contoh berstatus Void (PO, Faktur, Penjualan, Stok Opname, Stok Terbuang, Rencana, Log), baris Void tampil tanpa menyentuh filter.
   - Bila data contoh suatu menu tidak punya baris Void, tulis di DEV. Jangan menambah data asli.
3. **Void Rencana**:
   - **Bila semua produk sudah dimasak**, tombol Void Rencana tidak tampil. Pembatalan dilakukan lewat Void Log masing-masing.
   - **Bila sebagian sudah dimasak**:
     - Deskripsi dialog menyebut jumlah dan nama produk yang akan dibatalkan dan yang tetap berjalan. Contoh: "2 produk belum dimasak akan dibatalkan: A, B. 1 produk sudah dimasak tetap berjalan: C. Untuk membatalkannya, Void Log-nya."
     - Pesan setelah simpan: "2 produk dibatalkan. 1 produk sudah dimasak tetap berjalan."
   - **Bila belum ada yang dimasak**, perilaku tetap seperti sekarang: seluruh rencana Void.
   - **Status rencana** setelah Void sebagian mengikuti produk yang tersisa (Berjalan/Selesai). Di detail rencana, baris produk yang dibatalkan memakai lencana Void.
   - Logika hitung status di `rencana-produksi/page.tsx:53` disesuaikan bila perlu. Tambah tes unit domain bila aturannya ada di `packages/domain`.
4. **PRD**: jangan ubah PRD. PM yang memperbarui keputusan 63.

## Koordinasi
- **C#2 mengerjakan P9x**, yang mengganti semua dialog Void/Hapus dengan komponen bersama dan menambahkan isian alasan ke Void Rencana.
- Di P9y, ubah logika dan teks saja. Biarkan markup dialog Void Rencana memakai `AlertDialog` yang ada.
- Bila P9x sudah masuk main saat kamu bekerja, rebase dan pakai `DialogVoid`.

## Di luar lingkup
- Komponen dialog.
- Database dan RPC (Rencana dan Log masih prototipe).
- Menu lain selain tes penjaga.

## Tes
- `tests/p9y-void-log-rencana.spec.ts`, Chromium 360 dan 1280:
  - Log contoh berstatus Void tampil di daftar tanpa filter. Filter Status "Void" saja menampilkan baris itu saja.
  - Rencana dengan 1 produk sudah dimasak dan 1 belum: dialog menyebut keduanya; setelah Void, status Berjalan dan produk yang belum dimasak berlencana Void.
  - Rencana yang semua produknya sudah dimasak tidak menampilkan tombol Void Rencana.
- Regresi `p9m-log-produksi`, spec Rencana, dan `keseragaman-daftar` tetap lulus.

## Wilayah berkas
- `apps/web/app/central-kitchen/log-produksi/page.tsx` dan `apps/web/app/central-kitchen/rencana-produksi/**`.
- Data contoh terkait dan `packages/domain` bila aturan status ada di sana.
- Tes.
- `docs/modul/produksi-ck/DEV-P9y.md`, `QA-P9y.md`, dan `qa-screenshot/p9y/`.

## Kriteria selesai
- Owner melihat Log Void di daftar tanpa menyentuh filter, dan pesan Void Rencana tidak lagi menyesatkan.
- Typecheck, lint, unit, build, dan spec terkait lulus.
- DEV memuat bagian "Sisa untuk PM".
- Commit, push, lapor singkat, berhenti. Owner meninjau pratinjau sebelum digabung.
