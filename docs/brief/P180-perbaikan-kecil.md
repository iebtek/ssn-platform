# P180 · Paket perbaikan kecil Outlet 28 Des

## Tujuan
Menutup tiga BUG hasil pemeriksaan 28 Des dan tiga perbaikan kecil tampilan Outlet.
Acuan bug: `docs/TEMUAN-UJI-2026-12-28.md` no. 8, 9, 11 dan bagian E.

## Diminta
1. **BUG-85 · nama pemasok PO.** Detail baca PO Outlet memakai snapshot `supplier_nama` yang sama dengan cetak, sehingga nama tetap sama setelah master pemasok berubah.
2. **BUG-86 · pemasok historis.** Filter riwayat PO Outlet tetap menawarkan pemasok yang sudah dihapus lunak bila masih dirujuk PO lama. Pemasok itu tidak boleh dipilih untuk PO baru.
3. **BUG-87 · nama Central Kitchen.** Server menolak nama pemasok luar yang sama dengan `Central Kitchen` tanpa membedakan huruf besar-kecil, dengan pesan galat yang dapat dibaca.
4. **Supplier Outlet.** Hapus saringan **Metode bayar kosong** hanya dari `/outlet/supplier/`. Saringan yang sama di Central Kitchen tetap ada dan berfungsi.
5. **Pengambilan.** Pada komponen Pengambilan bersama, samakan tinggi kotak **Ambil kapan** dengan **Diantar ke** pada tiga layar pemakai, yaitu PO CK, Faktur CK, dan PO Outlet. Ikuti token Hub.
6. **Rincian Opname.** Samakan lebar kotak isian per satuan liter, ml, kg, dan gram di `RincianOpname` pada semua konteks pemakainya, termasuk CK edit/detail/cetak serta Outlet edit/detail. Kotak Catatan besar dan tinggi isian tidak diubah.

## Wilayah berkas
`apps/web/app/outlet/purchase-order/**`, `apps/web/app/outlet/supplier/**`, komponen Pengambilan bersama dan pemakainya di `apps/web/app/central-kitchen/{faktur-pembelian,purchase-order}/`, serta `apps/web/app/central-kitchen/stok-opname/{rincian-opname.tsx,isian-stok.tsx,cetak.tsx}` dan `apps/web/app/outlet/stok-opname/{formulir.tsx,detail.tsx}`. Bila BUG-86/87 memerlukan server, buat migrasi baru dan tes pgTAP di wilayah P176 terkait. Perbarui `docs/panduan/design-system/` dan mockup acuan `/Users/iebtek/Documents/claude-project/acuan-p146` bila tampilan terkait berubah, mengikuti pola yang sudah ada. Laporan dan tangkapan berada di `docs/modul/outlet/{DEV-P180.md,QA-P180.md,qa-screenshot/p180/}`.

## Tes yang boleh diubah
Hanya `tests/p176a-supplier-outlet.spec.ts`, `tests/p176b-po-outlet.spec.ts`, `tests/p176c-opname.spec.ts`, `tests/p38-pengambilan-faktur.spec.ts`, tes pgTAP `supabase/tests/p176a_supplier_outlet.test.sql` dan `supabase/tests/p176b_po_outlet.test.sql`, serta tes baru `tests/p180-*.spec.ts` bila asersi belum tersedia. Tes Central Kitchen untuk saringan metode bayar tetap menjadi regresi dan tidak dilonggarkan. Jangan menghapus asersi lama yang tidak terkait.

## Skenario lulus/gagal
| Area | Gagal bila | Lulus bila |
|---|---|---|
| BUG-85–87 | Detail/cetak berbeda, pemasok historis hilang, atau nama `Central Kitchen` lolos. | Snapshot PO konsisten, pemasok lama hanya terbaca di riwayat, dan duplikat ditolak server.
| Tampilan | Saringan hilang di CK, dua kotak Pengambilan beda tinggi, atau lebar satuan berbeda. | Scope Outlet tepat, tiga layar setinggi, semua konteks `RincianOpname` seragam, Catatan dan tinggi isian tetap.
| Layar | Ada luapan atau perubahan tak terkait pada 360/1280 px. | Tes terkait lulus dan tampilan terang 360/1280 px tetap rapi.

## Cara uji Owner
Di Staging sebagai Owner, ubah nama pemasok uji lalu bandingkan detail dan cetak PO, hapus lunak pemasok yang masih dirujuk PO lama, dan coba buat pemasok bernama `Central Kitchen`. Buka Supplier Outlet dan Supplier Central Kitchen untuk memastikan saringan hanya hilang di Outlet. Buka tiga layar Pengambilan, lalu CK dan Outlet Opname pada edit, detail, serta cetak. Bandingkan tinggi/lebar kotak pada 360 dan 1280 px, pastikan Catatan tetap besar dan tinggi isian tidak berubah.

## Bukti wajib
Jalankan typecheck, lint, test, build, dan e2e layar yang disentuh. Simpan tangkapan terang 360/1280 px untuk perubahan tampilan, tulis hasil per skenario di QA, dan sebutkan uji yang belum bisa dilakukan.
