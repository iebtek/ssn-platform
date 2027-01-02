# BUG-88 · Kotak Voucher per bulan selebar kolom

**Status: Locked (Owner 2 Jan 2027, `LOCK BUG-88`).** Cabang `codex/bug-88`, agent C#3, effort medium.

## Bacaan
`apps/web/app/head-office/seblak-berkah/pengaturan.tsx`, `packages/ui/src/components/field.tsx`, `packages/ui/src/components/toggle-group.tsx`, gambar di bawah. Aturan kerja: `AGENTS.md`.

![Pembanding](../../modul/hrd/referensi-mockup/bug-88/pembanding.png)

## Masalah
Head Office → Komponen Gaji → Seblak Berkah → Pengaturan → Umum. Latar abu-abu pilihan 1/2 melebar satu kolom dan tombolnya menumpuk di kiri.

## Harapan
Latar hanya selebar kedua tombol (mockup `docs/modul/hrd/referensi-mockup/p101/komponen-gaji.html?tampilan=pengaturan`), di laptop dan HP.

Dari mockup hanya **lebarnya** yang ditiru. Segmen terpilih hitam dengan centang (P123), ukuran tombol, teks "Jumat ke-2 dan ke-4" dan keadaan nonaktif tetap.

## Sebab
`ToggleGroup` (`packages/ui/src/components/toggle-group.tsx`) sudah `w-fit`. `Field` vertikal (`packages/ui/src/components/field.tsx`, `[&>*]:w-full`) yang dipakai `Isian` menimpanya menjadi selebar kolom.

## Implementasi
- Ubah **hanya** `apps/web/app/head-office/seblak-berkah/pengaturan.tsx` (ToggleGroup "Voucher per bulan"): paksa lebar mengikuti isi, mis. `className="w-fit!"`. Pastikan `id` dari `Isian` tetap terpasang pada grup.
- Jangan mengubah `Field`, `Isian` atau `ToggleGroup` bersama.
- Percobaan lama `567ba81b` (dua tombol direntangkan selebar kolom) **bukan** perbaikannya dan sudah dikembalikan di `e122d16b`.

## Selesai bila
- Lebar latar = lebar isi, dibuktikan tangkapan 1280 px dan 360 px, sebelum dan sesudah, termasuk opsi 2 nonaktif.
- Pilih 1/2 dan Simpan tetap jalan; CI hijau.

## Di luar lingkup
Pemakai `ToggleGroup` lain di dalam `Isian` mungkin melebar juga. Belum dicek; catat bila ditemukan, jangan diubah di tugas ini.
