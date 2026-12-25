# DEV P163 · Popup Buat pengajuan

Cabang `codex/p163`. Brief `docs/brief/P163-popup-buat-pengajuan.md`.

## Ringkasan perubahan

- `apps/web/app/gaya/b/_ui/dialog.tsx`
  - Menambah `pointer-events-auto` pada backdrop dan popup Base UI agar pemilih tanggal di HP tetap menerima klik saat dibuka dari dalam dialog Radix.
- `apps/web/app/outlet/pengajuan-saya/formulir.tsx`
  - Menambah komponen `PopupPengajuan` dan mode `popup` pada `Form`, memakai komponen Hub yang sudah ada (`PilihTanggal`, `PilihJam`, `Pilihan`, `ToggleGroup`, `TombolAksi`, `Dialog`, `AlertDialog`).
  - HP (`< sm`): sheet naik dari bawah hampir selayar penuh (`h-[calc(100dvh-1.125rem)]`), isi dapat digulir, footer kirim menempel di bawah.
  - Laptop (`>= sm`): dialog di tengah (`840px` untuk Perizinan dua kolom dengan kartu Alur/Aturan, `560px` untuk Banding dan Kompensasi). Footer rata kiri-kanan (`flex flex-col ... sm:flex-row sm:items-center sm:justify-between`).
  - Popup tidak memakai `key` yang berubah oleh isian sehingga latar gelap tidak berkedip saat mengisi.
  - Menutup saat isian berubah (X, Esc, klik luar, Batal) memunculkan `AlertDialog` **Buang isian?** (`Lanjut mengisi` / `Buang`).
  - Guard `adaPopupAnakTerbuka` menahan penutupan parent saat pemilih anak (`popover-content`, `select-content`, `alert-dialog-content[data-state="open"]`, atau dialog bersarang) aktif.
  - `FormPengajuanM2` tetap diekspor sehingga rute lama `/outlet/perizinan/`, `/outlet/banding/`, dan `/outlet/kompensasi/` tetap bekerja.
- `apps/web/app/outlet/pengajuan-saya/page.tsx` dan `apps/web/app/outlet/pengajuan-saya/bersama.tsx`
  - Menu **Buat pengajuan** menampilkan ikon dan keterangan singkat tiap jenis (mengikuti hak akses yang ada termasuk `bolehKompensasi`), dan membuka `PopupPengajuan`.
  - Menambah `aria-labelledby` dan `aria-describedby` pada tiap item menu agar nama aksesibel tetap persis nama jenis (`Perizinan`, `Banding`, `Kompensasi`).
  - Menambah prop opsional `versiSegar` pada `DaftarM2` untuk menyegarkan daftar setelah pengajuan terkirim.
- `apps/web/app/outlet/riwayat-absen/page.tsx`
  - Aksi **Banding** membuka `PopupPengajuan` langsung di layar Riwayat absen dengan tanggal dan rincian terkunci, menampilkan banner **Pengajuan terkirim · <nomor>**, lalu menyegarkan daftar.
- `tests/p163-popup-pengajuan.spec.ts` dan `tests/p47-riwayat-banding.spec.ts`
  - Menambah tes browser 360 dan 1280 untuk semua skenario wajib P163 dan menyesuaikan `p47-riwayat-banding.spec.ts` dengan alur tombol popup baru.

## Komponen yang tidak diubah

- Isian, urutan, validasi, aturan bisnis, hak akses (`bolehKompensasi` dan P122), database, menu samping (`workspaces.ts`), formulir Head Office, dan pola tabel HP (geser samping dengan kolom Nomor dan Aksi menempel serta Status sebelum Aksi) tidak diubah.

## Sisa untuk PM

- Tidak ada berkas di luar wilayah P163 yang perlu diubah.
