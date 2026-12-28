# DEV P180 · Paket perbaikan kecil Outlet 28 Des

Dasar cabang `codex/p180` berada di `5687acc1`. Satu commit dibuat per butir perbaikan sesuai brief `docs/brief/P180-perbaikan-kecil.md`.

## Ringkasan perubahan

1. **BUG-85 · snapshot nama pemasok PO** (`bdc9fc8d`)
   `apps/web/app/outlet/purchase-order/formulir.tsx` menghapus lookup nama master pada mode baca saja dan menampilkan `awal?.supplier_nama ?? "—"`, sama seperti tampilan cetak `.po-cetak`.
   `tests/p176b-po-outlet.spec.ts` menambahkan verifikasi bahwa nama di layar detail dan cetak tetap memakai snapshot sesudah master pemasok berubah.

2. **BUG-86 · pemasok historis di filter riwayat PO** (`c15df171`)
   Migrasi `supabase/migrations/20261228010000_p180_po_supplier_historis.sql` memperbarui `public.outlet_opsi_po` agar daftar `supplier` untuk PO baru tetap mengecualikan pemasok terhapus lunak, sambil menambahkan `supplier_filter` yang memuat pemasok terhapus lunak bila masih dirujuk `outlet.purchase_order` (ditandai `status = 'nonaktif'`).
   `apps/web/app/outlet/purchase-order/data.ts` menambahkan field opsional `supplier_filter?: SupplierPO[]` dan `daftar.tsx` memakainya pada saringan riwayat.
   Tes pgTAP ditambahkan di `supabase/tests/p176b_po_outlet.test.sql` dan tes layar di `tests/p176b-po-outlet.spec.ts`.

3. **BUG-87 · penolakan nama Central Kitchen di server** (`b82614f2`)
   Migrasi `supabase/migrations/20261228010100_p180_tolak_supplier_central_kitchen.sql` memasang trigger `supplier_cegah_nama_sistem` (`BEFORE INSERT OR UPDATE OF nama`) pada `ck.supplier` yang memanggil `ck.cegah_nama_supplier_sistem()`. Saat `lower(btrim(new.nama)) = 'central kitchen'`, server menolak dengan `message = 'SUPPLIER_KEMBAR'` dan `detail = 'Central Kitchen adalah pemasok sistem.'`.
   Tes pgTAP ditambahkan di `supabase/tests/p176a_supplier_outlet.test.sql`.

4. **Saringan Metode bayar kosong di Supplier Outlet** (`77c5e1c9`)
   `apps/web/app/outlet/supplier/page.tsx` menghapus state `metodeKosong`, predikat saringan, impor `Button`, dan tombol saringannya. Halaman Supplier Central Kitchen tetap sama.
   `tests/p176a-supplier-outlet.spec.ts` memeriksa bahwa tombol itu hilang di `/outlet/supplier/` dan masih berfungsi di `/central-kitchen/supplier/`.

5. **Tinggi kotak Ambil kapan dan Diantar ke** (`8581f144`)
   `apps/web/app/central-kitchen/faktur-pembelian/pengambilan.tsx` merapikan mode Otomatis di `IsianJadwalAmbil` memakai label `Ambil kapan` di atas kotak `div.rupa-isian flex h-9 min-w-0 items-center gap-2 bg-card px-2.5 font-medium` dengan ikon kalender dan teks terpotong rapi, serta teks bantu `Dihitung dari hari rute Logistik.` di bawahnya. Peringatan rute kosong memakai `min-h-9`.
   `docs/panduan/design-system/index.html` ikut diperbarui pada bagian `#pilihan-jadwal-ambil`.
   Catatan perilaku pemakai: pada Faktur CK (`apps/web/app/central-kitchen/purchase-order/pembelian.tsx:155`), `PanelPengambilan` selalu menerima `bacaSaja = true`. Kotak `IsianJadwalAmbil` tampil di Faktur CK saat penjadwalan ulang (`JadwalkanUlang`) tanpa kolom `Diantar ke` di sebelahnya. Pada PO CK dan PO Outlet, kedua kotak tampil berdampingan dan setinggi `36 px`.

6. **Lebar kotak satuan RincianOpname** (`a6b9b4ca`)
   `apps/web/app/central-kitchen/stok-opname/rincian-opname.tsx` menambahkan kelas `isianFisik = isian + " text-right sm:w-32 sm:shrink-0"`, membungkus isian edit maupun baca saja dalam `flex min-w-0 items-center justify-end`, dan mengatur label satuan desktop menjadi `hidden w-14 shrink-0 text-left text-xs whitespace-nowrap text-muted-foreground sm:inline`.
   Catatan ukuran mobile: pada layar di bawah `640 px`, aturan bersama `apps/web/app/central-kitchen/_bersama/tabel-geser.css:100-102` memberi `min-height: 2.75rem` (`44 px`) untuk target sentuh di dalam sel tabel. Tinggi `Catatan` besar dan cabang cetak teks biasa tetap sama.

## Tes tambahan

- `tests/p180-perbaikan-kecil.spec.ts` menguji tinggi dan sejajar atas kotak Pengambilan pada PO CK, Faktur CK (`JadwalkanUlang`), dan PO Outlet, serta keseragaman lebar dan tinggi kotak `liter`, `ml`, `kg`, dan `gram` pada CK detail, CK cetak, CK edit, Outlet detail, dan Outlet edit (HP edit memakai `KartuBarangHP`).
- `tests/p176b-po-outlet.spec.ts` memakai `.first()` pada pemeriksaan `supplier_nama` karena string snapshot tampil di elemen detail dan elemen tersembunyi `.po-cetak`.

## Sisa untuk PM

- `packages/db/src/galat-ck.ts:18,79-86` berada di luar wilayah berkas P180. Kode tersebut memetakan `SUPPLIER_KEMBAR` menjadi `"Nama supplier sudah dipakai."` dan mengabaikan `details`, sehingga pesan khusus `"Central Kitchen adalah pemasok sistem."` dari trigger BUG-87 belum diteruskan ke layar. Bila pesan khusus itu diinginkan di UI, perlu penyesuaian di `packages/db/src/galat-ck.ts`.
- Folder mockup eksternal `/Users/iebtek/Documents/claude-project/acuan-p146` memuat `supplier/page.tsx` dan `stok-opname/rincian.tsx` yang belum diubah pada cabang ini. Bila prototipe arsip perlu ikut diselaraskan, PM dapat memutuskan pembaruannya secara terpisah.
