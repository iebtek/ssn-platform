# BUG-76 · Kompensasi: tanggal depan tidak bisa dipilih di pemilih tanggal

**Status:** Draf · belum Lock (18 Des 2026). **Modul:** HRD (Pengajuan saya). **Asal:** temuan uji P122 (#578).

**Tujuan:** Crew tidak bisa memilih tanggal yang belum terjadi pada pengajuan Kompensasi karena belum terbukti orangnya tidak masuk; kesalahan dicegah di pemilih, bukan galat setelah kirim.

## Temuan Owner
"Untuk Kompensasi, tanggal berikutnya tidak bisa dipilih, karena belum terbukti orangnya tidak benar-benar masuk." (Gambar #578 tidak ikut terkirim; arti temuan dikonfirmasi lewat jawaban 3 C.)

## Keputusan Owner (3 C, 18 Des 2026)
**Hari ini tetap boleh dipilih.** Hanya tanggal setelah hari ini yang dinonaktifkan di pemilih tanggal Kompensasi. Server tetap menolak tanggal depan (aturan P122/PRD M2 baris 46 tidak berubah).

## Acuan kode (`origin/main` 2550aa2d)
- `apps/web/app/outlet/pengajuan-saya/formulir.tsx`: `PilihTanggal` (baris ±143); galat setelah kirim di baris ±95-96 ("Tanggal kompensasi tidak boleh di masa depan.").
- `apps/web/app/central-kitchen/_bersama/pilih-tanggal.tsx` (hanya punya `min`, tidak punya batas atas) dan `rentang-tanggal.tsx` (`PemilihKalender`). 39 pemakai `PilihTanggal`: tambahan `maks` harus opsional dan tidak mengubah pemakai lain.
- Server: `supabase/migrations/20261222000000_p122_kompensasi_pribadi.sql` dan pendahulunya (`if awal>hari_ini then raise exception 'Tanggal kompensasi tidak boleh di masa depan.'`). Tidak ada perubahan database.

## Hasil diminta
Tambahkan batas atas opsional (`maks`) pada `PilihTanggal`/`PemilihKalender`, dipakai Kompensasi dengan `data.hari_ini` (WIB dari server). Hari setelahnya tampak nonaktif dan tidak bisa diklik atau diketik. Pertahankan pengecekan galat sebagai jaring pengaman. Hub: dokumentasikan keadaan tanggal nonaktif pada pemilih tanggal.

## Tidak termasuk
Menahan Kompensasi hari ini, mengubah aturan duplikat/satu orang satu tanggal, perubahan server, pengajuan lain (Perizinan, Banding).

## Cara uji Owner
Pengajuan saya → Kompensasi → buka pemilih tanggal: hari ini bisa dipilih, besok dan seterusnya tampak nonaktif. Pilih hari ini, kirim: berhasil seperti sebelumnya. Perizinan dan Banding tidak berubah. HP 360 dan laptop.

## Dependensi dan bukti
Komponen bersama `PilihTanggal`: uji 39 pemakai tidak berubah (default tanpa `maks`). Tes Playwright: besok nonaktif, hari ini aktif; gagal sebelum, lulus sesudah.
