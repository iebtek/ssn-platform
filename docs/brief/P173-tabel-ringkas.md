# P173 · Tabel ringkas: kode, SKU atau ID di bawah nama (cabang `codex/p173`)

**Tujuan:** tabel sejenis tampil ringkas seperti daftar Master Resep. Owner 27 Des 2026: "yang jelas eksekusi, yang ragu tidak usah".

## Diminta (lima layar; acuan bentuk: `outlet/master-resep/page.tsx`)
1. Central Kitchen, Bahan Baku: SKU di bawah Nama.
2. Head Office, Data Karyawan: ID di bawah Nama.
3. Head Office, Periode Gaji (Rekap gaji): ID di bawah Nama. **Berkas CSV tidak berubah** (kolom ID tetap; pisahkan daftar kolom CSV dari kolom tabel).
4. Popup pilih barang Purchase Order dan Faktur: SKU di bawah Nama.
5. Popup pilih barang Stok Opname dan Terbuang: SKU di bawah Nama.

Cari, urut, saring dan nama aksesibel tetap membaca SKU atau ID. HP: kolom nama tetap lengket. Angka dan status tidak disembunyikan.

## Tidak termasuk
Tujuh tempat ragu (daftar nama barang di dokumen, penerima Broadcast, Atur Rute, dan sejenisnya), cetak dan PDF, layar Outlet (dikerjakan P171), database.

## Tes yang boleh diubah
Hanya asersi urutan atau adanya header SKU dan ID (`p32-tabel-hrd`, `p4-ui`, `p54-periode-gaji`, dan yang sejenis). Sebut tiap asersi (lama ke baru). Tes CSV tidak boleh diubah.

## Cara uji Owner (Staging)
1. Data Karyawan: ID tampil di bawah nama.
2. Periode Gaji, unduh CSV: kolom ID masih ada.
3. Purchase Order, buat dokumen, pilih barang: SKU di bawah nama, pencarian SKU masih jalan.

## Bukti
Tes browser 1280 dan 360, typecheck, lint, tes, build lewat `scripts/lokal/jalur.mjs` jalur sendiri; tangkapan data buatan; `docs/modul/ui/DEV-P173.md` dan `QA-P173.md`. Perintah yang butuh Docker, jaringan atau menulis di luar worktree minta persetujuan eskalasi biasa. Matikan Supabase sesudahnya.
