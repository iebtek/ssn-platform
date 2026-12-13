# DEV P89 · Revisi uji Alur 1 Putaran 1

## BUG-45 · Jam kerja

Perbaikan memakai pola grid formulir yang sudah dipakai pada editor Pengaturan jadwal. Empat label tetap dua kolom, dan setiap label mengisi tinggi baris dengan tiga bagian sehingga kotak input toleransi selalu berada pada garis bawah yang sama saat judul salah satunya membungkus.

- Berkas: `apps/web/app/head-office/pengaturan-jadwal/jam-kerja.tsx`
- Tes: `tests/p89-bug45-jam-kerja.spec.ts`
- Commit: dicatat setelah commit dibuat

## Inventaris BUG-46

Audit awal pemakai nama karyawan dan freelance mencakup daftar/detail Data Karyawan, persetujuan, onboarding, jadwal, absensi, pengajuan, gaji, transfer, Beranda Team Outlet, serta daftar dan formulir Freelance. Pemakai akan dicatat lagi bersama jalur berkas setelah helper domain diterapkan.

## BUG-50 · Keputusan PM

Panel Rekap gaji akan menampilkan periode dan jumlah temuan per Outlet. Teks mockup yang memuat `16 Des, 16.00 WIB` diganti menjadi `Anjuran tutup` dengan tanggal dari `periodeGaji(bulan).anjuranTutup`. Tampilan tidak memberi status terlambat atau warna bahaya karena tanggal itu bukan tenggat wajib.

Mockup P86 menampilkan tenggat pemeriksaan temuan gaji pada kepala panel dan setiap baris Outlet. P54 menyimpan tanggal anjuran tutup periode (tanggal 16), tanpa jam. Fungsi `periodeGaji` juga tidak punya tenggat pemeriksaan temuan. P89 meminta memakai aturan yang sudah ada dan menanyakan rincian mockup yang belum punya sumber.

- [Mockup P86](referensi-mockup/mockup-revisi-uji-alur2.html#dashboard)
- [Brief P54](../../brief/P54-periode-rekap-gaji.md)
- [Aturan periode gaji](../../../packages/domain/src/hrd/periode-gaji.ts)

Pilihan A (rekomendasi) menampilkan bulan periode dan jumlah temuan per Outlet, tanpa tenggat. Pilihan B menunggu PM menetapkan sumber dan aturan tenggat resmi.

## Status cabang

Cabang lokal `codex/p89` dimajukan ke `91e061d0` untuk memuat P88. Saat audit, referensi lokal `origin/main` masih di `c98a6828`. Implementasi, commit P89, QA, dan push menunggu keputusan PM.
