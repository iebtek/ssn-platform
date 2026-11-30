# P9x: Dialog Void dan Hapus seragam (design system)

> Dibuat PM 30 Nov 2026 dari temuan owner. Untuk **C#2**, cabang `codex/p9x` dari `origin/main` (`.worktrees/p4`, jalur 2).
> Gambar acuan: `docs/modul/produksi-ck/referensi-owner-fase2-minor/13-hapus-bahan-saldo-buka.png` dan `14-void-po-ukuran-dialog.png`.

## Latar
Popup alasan Void dan popup Hapus dibuat terpisah di tiap menu, sehingga bentuknya berbeda-beda:

- **Isian alasan Void:**
  - PO, Faktur, Penjualan, dan `_bersama/dokumen.tsx` memakai `Dialog` dengan isian satu baris (`Input`), dan footer di PO berlatar abu.
  - Log Produksi dan Stok Opname memakai `AlertDialog` dengan `Textarea`.
  - Void Rencana tidak meminta alasan.
- **Popup Hapus Bahan Baku saat bahan masih dipakai** (`_bersama/induk.tsx:345–380`):
  - Isinya mentah: "Data masih dipakai dalam transaksi." lalu "Saldo · 1 Buka".
  - Tautan **Buka** mengarah ke `inventori-stok/?id=…`, padahal halaman itu membaca `?stok=` (`inventori-stok/page.tsx:220`). Akibatnya owner hanya mendarat di daftar, bukan Detail Stok.

Keputusan owner 30 Nov:
- (2 A) Alasan Void memakai **kotak 3 baris**, meniru Log Produksi/Stok Opname.
- (3 B) Hapus yang tertolak cukup menampilkan **pesan jelas + tautan yang benar**, tanpa tombol Nonaktifkan.

## Lingkup
1. **Komponen bersama** di `apps/web/app/central-kitchen/_bersama/`, misalnya `dialog-konfirmasi.tsx`. Tiru kelas dan struktur `stok-opname/konfirmasi-stok.tsx` (AlertDialog, FieldLabel, Textarea) dan tulis di DEV berkas:baris yang ditiru.
   - **`DialogVoid`**:
     - judul "Void <nama dokumen>?", deskripsi satu kalimat, isian **Alasan Void** (Textarea `rows={3}`, wajib);
     - tombol **Batal** dan **Void** (merah, nonaktif selama alasan kosong atau sedang menyimpan);
     - lebar sama dengan AlertDialog bawaan (`sm:max-w-lg`), tanpa footer berlatar abu.
   - **`DialogHapus`**:
     - judul "Hapus <nama>?", deskripsi, tombol **Batal** dan **Ya, hapus**;
     - **mode tertolak** saat RPC mengembalikan `MASIH_DIPAKAI`: tampilkan kalimat yang bisa dibaca orang awam dan daftar pemakai yang rapi, lalu sembunyikan "Ya, hapus".
2. **Teks mode tertolak.** Contohnya: "Air Galon tidak bisa dihapus karena masih dipakai:", lalu daftar seperti berikut.
   - "Stok masih **1 Galon**" dengan tautan **Lihat Detail Stok** → `/central-kitchen/inventori-stok/?stok=<id yang benar>`. Periksa format nilai `stok` yang dipakai `inventori-stok/page.tsx:230`; jangan menebak.
   - "PO Draf **PO-…**" dengan tautan **Buka PO** → alamat detail PO yang benar.
   - "Faktur Draf **FP-…**" dengan tautan **Buka Faktur**.
   - Satuan saldo diambil dari satuan dasar bahan. Kata "Saldo" tidak tampil ke pengguna.
3. **Ganti semua pemakai.** Audit seluruh `central-kitchen/**` dan tulis tabelnya di DEV (menu, berkas:baris lama, sudah diganti). Yang minimal harus diganti:
   - Void: PO dan Faktur (`purchase-order/isian-pembelian.tsx` sekitar baris 632–762), Penjualan ke Outlet (`penjualan-ke-outlet/page.tsx:302–333`), Log Produksi (`log-produksi/form-log.tsx:482–500`), Stok Opname (`stok-opname/konfirmasi-stok.tsx`), Stok Terbuang (cari), `_bersama/dokumen.tsx:143–184`, dan Void Rencana (`rencana-produksi/form-rencana.tsx:174–181`).
   - Void Rencana kini **juga meminta alasan** (keputusan PM untuk keseragaman). Simpan alasan ke data contoh rencana. Kolom database ikut skema fase 2.
   - Hapus: `_bersama/induk.tsx` (Bahan Baku, Supplier, Data Pembeli) serta dialog Hapus Draf PO/Faktur/Penjualan/Stok Opname/Stok Terbuang yang ada.
   - Teks tombol dan judul per menu boleh berbeda (nama dokumen), tapi bentuknya harus satu.
4. **Tes penjaga statis.** Contohnya `tests/dialog-seragam.test.mjs`, meniru `isian-angka-satu-pintu.test.mjs`:
   - gagal bila ada isian bernama/berlabel "Alasan Void" di luar `DialogVoid`;
   - gagal bila ada `DialogTitle`/`AlertDialogTitle` berawalan "Hapus" atau "Void" di luar komponen bersama.
   - Daftarkan tes ini di CI seperti tes penjaga lain.
5. **Catat di AGENTS.md.** Tambah satu baris di bagian aturan UI: "Popup Void/Hapus hanya lewat `DialogVoid`/`DialogHapus`."

## Koordinasi
- **C#1 mengerjakan P9y** (logika Void Rencana dan daftar Log) di `rencana-produksi/form-rencana.tsx` dan `log-produksi/page.tsx`.
- P9x hanya mengganti *komponen dialog*, bukan logika siapa yang di-Void.
- Bila terjadi bentrok saat rebase, pertahankan logika P9y dan komponen P9x.

## Di luar lingkup
- Logika bisnis Void/Hapus dan RPC.
- Tombol Nonaktifkan.
- Tata letak halaman lain.

## Tes
- Spec `tests/p9x-dialog-seragam.spec.ts`, Chromium 360 dan 1280:
  - Void di PO, Penjualan, Log, dan Stok Opname memakai kotak 3 baris dengan ukuran dialog yang sama. Bandingkan lebar kotak dialog antar menu (selisih ≤ 1 px).
  - Tombol Void nonaktif selama alasan kosong.
  - Hapus bahan yang masih punya stok menampilkan kalimat tertolak dan tautan "Lihat Detail Stok". Klik tautan membuka **Detail Stok** bahan itu (heading Detail Stok + nama bahan).
- Regresi spec menu yang tersentuh tetap lulus.

## Wilayah berkas
- `_bersama/**` dan berkas dialog di menu yang disebut di atas.
- Tes baru.
- `AGENTS.md` (satu baris).
- `docs/modul/produksi-ck/DEV-P9x.md`, `QA-P9x.md`, dan `qa-screenshot/p9x/` (tangkapan dialog Void PO, Log, Penjualan, Stok Opname, serta Hapus tertolak, ukuran 360 dan 1280).

## Kriteria selesai
- Semua popup Void dan Hapus di CK memakai komponen yang sama, dibuktikan dengan tabel audit di DEV dan tes penjaga.
- Typecheck, lint, unit, build, dan spec terkait lulus.
- DEV memuat bagian "Sisa untuk PM".
- Commit, push, lapor singkat, berhenti. Owner meninjau pratinjau sebelum digabung.
