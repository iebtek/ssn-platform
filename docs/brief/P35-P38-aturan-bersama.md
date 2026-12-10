# P35–P38 · Aturan bersama (baca bersama brief-mu)

> PM 10 Des 2026. Modul HRD M2 (Pengajuan) dan M3 (Maintenance, Logistik, Ambil barang) dikerjakan bersamaan (Owner 10 Des).

## Pembagian
| Brief | Agent | Isi | Mulai | Nomor migrasi |
|---|---|---|---|---|
| P35 | C#1 | Fondasi bersama + BUG-17 | duluan | `20261210000100`–`000999` |
| P36 | C#1 | M3 Maintenance | setelah P35 digabung | `20261210002000`–`20261210002300` (terpakai) |
| P37 | C#2 | M2 Pengajuan | bersamaan dengan P35 | `20261210002400_hrd_pengajuan_m2.sql`, `20261210002500_hrd_wallet_kompensasi.sql` (diurutkan ulang oleh P41) |
| P38 | C#3 | M3 Logistik + Ambil barang | bersamaan dengan P35 | `20261210004100`–`20261210004600` (terpakai) |

Sebelum cabang baru digabung, pastikan nomor tiap migrasi baru lebih besar dari nomor migrasi terakhir di `main` pada saat penggabungan.

## Alamat halaman (dipakai semua brief)
| Menu | Alamat | Brief |
|---|---|---|
| Team Outlet › Pengajuan saya, Perizinan, Banding, Kompensasi | `/outlet/pengajuan-saya/`, `/outlet/perizinan/`, `/outlet/banding/`, `/outlet/kompensasi/` | P37 |
| Team Outlet › Lapor kerusakan | `/outlet/lapor-kerusakan/` | P36 |
| Head Office › HRD › Verifikasi pengajuan | `/head-office/verifikasi-pengajuan/` | P37 |
| Head Office › Finance › Kompensasi | `/head-office/kompensasi/` | P37 |
| Head Office › Maintenance › Maintenance, Tugas maintenance | `/head-office/maintenance/`, `/head-office/tugas-maintenance/` | P36 |
| Head Office › Logistik › CheckPoint, Ambil barang, Laporan CheckPoint, Atur rute | `/head-office/checkpoint/`, `/head-office/ambil-barang/`, `/head-office/laporan-checkpoint/`, `/head-office/atur-rute/` | P38 |

Menu, grup, dan akses peran **hanya** diubah di P35 (kecuali butir yang disebut brief). Halaman sementara dibuat P35; kamu mengganti isinya.

## Acuan
- Mockup: `docs/modul/hrd/referensi-mockup/mockup-hrd-v3-m0-m3.html` (tiap layar punya `id`, disebut di brief). Teks keterangan di atas layar mockup adalah penjelasan, bukan bagian layar. Mockup bukan sumber komponen: pakai komponen aplikasi.
- Design system hub: `docs/panduan/design-system/index.html`.
- Bila mockup, PRD, dan kode bentrok: berhenti dan tanya PM.

## Wajib
1. Daftar data = `TabelCK`/`DaftarInduk`; pagination bersyarat; satu hasil aksi = satu pesan; **di HP tabel digeser ke samping** (kolom pertama beku, Status ke-2, Aksi kanan), termasuk di dalam kartu ringkasan. Pengecualian hanya tabel isian formulir.
2. Kartu ringkasan: `docs/panduan/desain-kartu-ringkasan.md` (bisa dibuka-tutup, pilihan diingat).
3. Aksi baris: ikon ghost 32 px + tooltip, ikon hanya dari `ikonAksi`; ≥3 aksi = menu ⋯. Label tombol simpan cukup **Simpan** (`Simpan draf` tetap).
4. Model pilihan: aturan "Memilih model pilihan" di hub (Switch/Toggle/Select/kartu).
5. Aturan bisnis di `packages/domain` + tes unit; **server menegakkan** (RPC + RLS), diuji per peran. Jam kejadian dari server.
6. Foto: bucket **privat** Supabase Storage, dibuka lewat tautan bertanda waktu, dikompres di peramban (pola bukti pembayaran/karyawan yang ada). Tidak memakai R2 di tahap ini.
7. Pemberitahuan: lonceng di aplikasi saja (fungsi dari P35). Bila P35 belum ada di `main` saat kamu butuh, kerjakan butir lain dulu; bila tetap belum, tulis di "Sisa untuk PM".
8. Data contoh fiktif. Tidak ada nama asli, rekening, email, atau koordinat asli di repo.
9. Perubahan komponen bersama atau aturan UI memperbarui halaman hub di commit yang sama.
10. Satu commit per butir. `database.types.generated.ts` dibuat ulang setelah menggabungkan `origin/main`.
11. QA: tes alur dan akses per peran; tangkapan 360 dan 1280 px; `tests/keseragaman-daftar.spec.ts` tetap lulus. Sebut di `QA` apa yang belum bisa diuji (GPS dan kamera HP asli, offline di HP asli, Wallet nyata).

## Tidak termasuk (semua brief)
Layar untuk mengubah angka pengaturan (nominal tunjangan, kuota izin, tenggat banding, nominal kompensasi, titik GPS): disimpan di tabel pengaturan dengan nilai awal; layarnya menyusul. Perhitungan KPI Logistik, gaji, dan absensi (M4, M5, modul KPI). Impor data lama.
