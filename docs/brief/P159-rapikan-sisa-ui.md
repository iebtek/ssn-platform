# P159 · Rapikan sisa UI (cabang `codex/p159`)

**Tujuan:** menutup dua sisa tampilan yang tercatat dari P156 dan P143, sebelum pekerjaan Outlet. Owner `LOCK P159` 25 Des 2026. Hanya tampilan.

## Bacaan
- `apps/web/app/head-office/periode-gaji/rekap.tsx`
- `apps/web/app/head-office/seblak-berkah/` (cari keadaan kosong di kedua layarnya)
- `apps/web/app/central-kitchen/faktur-pembelian/layar-cek-harga.tsx` (sekitar baris 483)
- `apps/web/tests/p156-kosong.spec.ts` dan komponen keadaan kosong bersama yang dipakainya

## Diminta
1. Keadaan kosong (data belum ada, dan pencarian/filter tanpa hasil bila layar punya) di Rekap gaji dan dua layar Seblak Berkah memakai komponen dan pola Hub yang sama dengan P156. Jangan membuat komponen baru.
2. Tombol "Pakai Penyesuaian Harga" tidak terpotong di lebar 360 pada nota AI dan Faktur CK. Ini baru laporan agent: buktikan dulu dengan tangkapan. Bila tidak terulang, tulis buktinya dan jangan ubah.

## Tidak termasuk
Hitungan gaji, data, database, hak akses, teks status, Production.

## Cara uji Owner
Buka Rekap gaji dan Seblak Berkah saat datanya kosong atau pencarian tanpa hasil; buka nota AI dan Faktur CK di HP, tombolnya utuh.

## Bukti
Tes browser 1280 dan 360, tema terang dan gelap, tangkapan sebelum/sesudah. typecheck, lint, build. DEV-P159 dan QA-P159 di `docs/modul/hrd/`. Push sekali.
