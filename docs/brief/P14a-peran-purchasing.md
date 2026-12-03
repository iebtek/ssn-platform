# P14a: peran Purchasing (v1.2 tahap 1)

> Dibuat PM 3 Des 2026. **Diluncurkan 3 Des malam (owner 1 A), hanya ke Staging; Prod tidak tersentuh.** Dasar: `docs/modul/finance/PRD.md` (bagian 1, 9 Q11–Q14, T7), owner ACC PRD + mockup 3 Des. Tahap berikut: P14b (foto nota + AI + cek harga), P14c (Finance + Wallet + Keuangan di Head Office + ganti nama workspace "Crew").

## Tujuan
Orang HO yang memesan barang ke supplier punya peran sendiri, **Purchasing**, dengan hak di atas Inventory untuk urusan pesanan dan harga. Inventory CK fokus menerima barang.

## Lingkup
1. **Peran baru `purchasing`** di enum `public.peran` (migrasi baru, tanpa mengubah data lama). Owner bisa mengundang dengan peran **Purchasing** dari layar undangan yang ada (label "Purchasing").
2. **Akses Purchasing = semua akses Inventory** (semua menu dan RPC CK yang sekarang diizinkan untuk Inventory, termasuk melihat harga), **ditambah** hak di bawah.
3. **Hak yang sekarang hanya untuk Owner, Manager, Purchasing** (Inventory kehilangan hak ini bila sekarang punya):
   - Buat, ubah, simpan Final, dan Kirim ke WA **Purchase Order**. Inventory tetap bisa **melihat** daftar dan detail PO, mencetak, dan membuat Faktur dari PO.
   - **Void PO dan Void Faktur.**
   - **Ubah harga beli** di Bahan Baku (satuan bertingkat).
4. **Tidak berubah di tahap ini**: Inventory tetap membuat Faktur (dari PO dan tanpa PO), mengisi jumlah diterima, dan mengisi/mengubah harga di form Faktur sebelum Final (kartu Perlu cek harga datang di P14b). PPIC tetap memakai akun Inventory. Finance belum ada.
5. **Penegakan di server**, bukan hanya layar: RPC menolak aksi di atas untuk Inventory dengan pesan Indonesia yang jelas; tombol yang tidak boleh **disembunyikan** (bukan dinonaktifkan) untuk Inventory, mengikuti pola akses peran yang ada (keputusan CK 80).
6. Kolom "Dibuat oleh" berisi peran (P12) mengenali **Purchasing**.

## Wilayah berkas
`supabase/migrations/` (migrasi baru `2026…_peran_purchasing.sql`), fungsi akses `public.peran_saya`/`ck.periksa_akses` dan RPC PO/Faktur/Bahan Baku yang terdampak, `packages/domain` (tipe `Peran`), `apps/web` (undangan, label peran, tombol PO/Void/harga beli), tes `supabase/tests/p14a_*.test.sql`, `tests/p14a-*.spec.ts`, `docs/modul/finance/DEV-P14a.md`, `QA-P14a.md`.

## Uji
- **SQL** `p14a_peran_purchasing.test.sql`: matriks peran × aksi (owner, manager, purchasing, inventory) untuk buat/ubah/final PO, Void PO, Void Faktur, ubah harga beli, buat Faktur, lihat harga; Inventory ditolak tepat di 3 hak baru, sisanya tetap boleh. `undangan.test.sql` diperbarui bila perlu.
- **Playwright** Chromium 360/1280 + WebKit 360: login Purchasing membuat PO sampai Final; login Inventory melihat PO tanpa tombol Buat/Ubah/Void, tetap bisa Buat faktur dari PO; undangan peran Purchasing.
- Regresi: semua spes PO, Faktur, Bahan Baku, undangan, akses peran.

## Kriteria selesai
Semua uji lulus, full `supabase test db` lulus, `DEV-P14a.md` (+ "Sisa untuk PM") dan `QA-P14a.md`. Commit, push `codex/p14a`, lapor singkat, berhenti.
