# P182-A · Perbaikan audit HRD tanpa database

**Tujuan:** menutup temuan audit HRD vs mockup yang bisa membuat HRD salah melihat tanggal atau tidak bisa menyaring foto.

Keputusan Owner 28 Des 2026: Jadwal pilihan A, tiga butir ini jalan sekarang, Rekap absen dibiarkan dan mockupnya yang disesuaikan.

## Bacaan
`docs/brief/draf-audit-hrd-vs-mockup-28des.md` (baris Periode gaji, Jadwal, Periksa foto, Rekap absen).

## Lingkup
1. **Periode gaji → Periksa foto** (`apps/web/app/head-office/periode-gaji/periode.tsx`, `periksa-foto/page.tsx`): tautan "Foto belum dicek" membawa tanggal awal dan akhir periode yang dipilih. Periksa foto memakai rentang itu (tanggal 1 sampai akhir bulan, termasuk 31 hari dan Februari). Tanpa parameter, perilaku lama tetap. Cocokkan hitungan temuan dengan daftar pada cakupan yang sama; bila satuannya beda, laporkan, jangan ubah aturan hitung.
2. **Jadwal** (`packages/domain/src/hrd/jadwal.ts`, `apps/web/app/head-office/jadwal/**`): urutan hari di Analisa dan kepala tabel pola maju dari tanggal "Berlaku mulai" (contoh Sel 29 Des, Rab 30, ... Sen 4 Jan). Kolom Masuk/Libur mengikuti urutan yang sama. **Arti data tidak berubah:** pola tersimpan tetap indeks Sen–Min; hanya urutan tampilnya. Uji mulai Senin (tidak berubah), tengah pekan, dan lintas tahun, termasuk bahwa klik kolom mengubah hari yang benar.
3. **Periksa foto**: saringan **Penanda** (GPS gagal, luar radius, telat, dan penanda lain yang sudah tampil di kolom) memakai komponen saringan yang sudah ada di halaman itu, sesuai mockup v15 `#foto`. Kolom "Atribut tidak dipakai" di mockup TIDAK dikembalikan.
4. **Mockup** (`docs/modul/hrd/referensi-mockup/mockup-hrd-v4-m4.html`): hapus tombol Unduh dan saringan Jabatan dari Rekap absen (aplikasi tidak diubah); urutan hari Jadwal dan penghapusan kolom atribut di Periksa foto disamakan dengan aplikasi.

## Tidak termasuk
Database, migrasi, aturan hitung gaji/absen, hak akses, Rekap absen di aplikasi.

## Hak akses
Tidak berubah.

## Lulus bila
Ketiga butir benar di 1280 dan 360, tes regresi ditambah, `pnpm typecheck`, `lint`, `test`, `build` dan e2e terkait lulus, tangkapan sebelum/sesudah di `docs/modul/hrd/qa-screenshot/p182-a/` (data uji), DEV/QA ditulis, mockup selaras. Daftar Dihapus dan Ditambah disebut di QA.

## Cara uji Owner
1. Periode gaji bulan November, klik "Periksa foto": tanggal 1–30 Nov.
2. Jadwal, draf berlaku mulai tengah pekan: hari urut maju.
3. Periksa foto: saring Penanda "Luar radius".
