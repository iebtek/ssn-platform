# P35 · Fondasi bersama M2 + M3, dan BUG-17 (C#1, cabang `codex/p35`)

**Tujuan:** menyiapkan bagian yang dipakai tiga brief lain supaya tiga agent bisa bekerja bersamaan tanpa saling menimpa, sekaligus membereskan tabel kartu yang masih bertumpuk di HP.

Baca dulu: `docs/brief/P35-P38-aturan-bersama.md`. Kerjakan secepat mungkin: P36 dan sebagian P38 menunggu brief ini digabung.

## Butir (satu commit per butir)
1. **BUG-17**: `docs/brief/bug/BUG-17-kartu-ringkasan-hp-bertumpuk.md`. Tujuh tabel di empat menu ikut beres lewat `TabelKartuRingkas`. Laptop tidak berubah.
2. **Centang banyak baris di `TabelCK`** (opsional per halaman): kotak di kolom pertama, hanya baris yang memenuhi syarat bisa dicentang (lainnya mati, dengan alasan di tooltip), "pilih semua" hanya memilih yang memenuhi syarat, bilah `N dipilih · dari N yang <syarat> · Batal pilih · [aksi] [aksi utama]`. Pemakai `TabelCK` yang lama tidak berubah. Acuan: layar `mtValidasi` dan `cpLaporan`. Catat di hub `tabel.html`.
3. **Menu, akses, halaman sementara** untuk semua alamat di aturan bersama (`apps/web/app/gaya/workspaces.ts`, pakai `SegeraHadir`):
   - Team Outlet: grup **Pengajuan** (4 menu; Kompensasi hanya jabatan SPV/Wakil SPV) dan **Lapor kerusakan**. Akses mengikuti `PRD-M2.md` bagian 3.
   - Head Office: **Verifikasi pengajuan** (Owner, Manager, HRD), Finance **Kompensasi** (Finance; Owner dan Manager melihat), grup **Maintenance** (Maintenance: Owner, Manager; Tugas maintenance: Logistik), grup **Logistik** (CheckPoint, Ambil barang: Logistik, Owner, Manager; Laporan CheckPoint, Atur rute: Owner, Manager).
   - Menu lama "Logistik & Maintenance" diganti dua grup baru. Selama halaman pengganti belum jadi, halaman sementaranya tetap menyediakan tautan ke aplikasi lama (`alamatLama`). Grup Inventory (Request jemput barang) dihapus oleh P38, bukan di sini.
4. **Pemberitahuan di lonceng**: tabel pemberitahuan per akun, fungsi database untuk membuatnya (hanya dipanggil dari fungsi server lain: penerima per akun atau per peran, judul, teks pendek, alamat tujuan), tandai dibaca, tampil di lonceng yang sama bersama pengumuman dengan gaya baris yang sama, hitungan belum dibaca digabung. Perilaku pengumuman tidak berubah. Tulis cara memanggilnya di `DEV-P35.md`.

## Wilayah berkas
`apps/web/app/gaya/workspaces.ts`, `apps/web/app/[workspace]/**`, halaman sementara di alamat di atas, `central-kitchen/_bersama/{tabel*,kartu-ringkas-bertab,kartu-ringkas-hari-ini}.tsx`, `_hrd/lonceng-pengumuman.tsx`, `packages/domain` (peran) + tes, `supabase/migrations/` (rentang P35), tipe database, tes, hub.

## Selesai bila
- 7 tabel kartu digeser ke samping di 360 px (tangkapan tiap kartu dibuka).
- Menu tampil per peran sesuai butir 3, dites; Crew tidak melihat menu Head Office.
- Satu pemberitahuan uji muncul di lonceng penerima yang benar saja (tes database).
- Catatan di `docs/modul/hrd/DEV-P35.md` dan `QA-P35.md`.

## Mockup

Tangkapan dari mockup desain asli dengan data contoh atau disamarkan. Klik gambar untuk memperbesar.

### Centang banyak baris — Maintenance

[![Mockup Centang banyak baris — Maintenance](../modul/hrd/referensi-mockup/p36/mtValidasi.png)](../modul/hrd/referensi-mockup/p36/mtValidasi.png)

### Centang banyak baris — Laporan CheckPoint

[![Mockup Centang banyak baris — Laporan CheckPoint](../modul/hrd/referensi-mockup/p38/cpLaporan.png)](../modul/hrd/referensi-mockup/p38/cpLaporan.png)

[File sumber HTML](../modul/hrd/referensi-mockup/mockup-hrd-v3-m0-m3.html) — GitHub menampilkan kode sumbernya.
