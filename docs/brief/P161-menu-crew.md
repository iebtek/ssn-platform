# P161 · Rapikan menu Crew (cabang `codex/p161`)

**Tujuan:** menu Crew lebih sedikit dan semua pengajuan lewat satu pintu. Owner `LOCK P161` 26 Des 2026, mockup disetujui. Hanya susunan menu.

## Bacaan
- `apps/web/app/gaya/workspaces.ts` (grup `outlet`, `areaPeran`, `menuItems`) dan `workspaces.test.mjs`
- `apps/web/app/[workspace]/[menu]/page.tsx`, `apps/web/app/gaya/menu-ikon.ts`
- Mockup (hanya di laptop): `/Users/iebtek/Documents/claude-project/acuan-menu-crew/hp-sesudah.png` dan `laptop-sesudah.png`

## Diminta
Susunan menu ruang Crew:
- Beranda Crew
- **Aktivitas:** Panduan, Riwayat absen, Jadwal, Pengajuan saya, Lapor kerusakan
- **Akun:** Payslip saya, Data diri

Menu Perizinan, Banding, dan Kompensasi hilang dari menu samping dan pencarian menu. Rutenya tetap ada dan tetap dijaga aksesnya: **Buat pengajuan** dan tombol Banding di Riwayat absen harus tetap berfungsi. Nama tombol **Buat pengajuan** tidak diubah. Jejak halaman (breadcrumb) mengikuti nama kelompok baru.

## Yang tidak boleh berubah
`areaPeran` sekarang menyaring hak lihat berdasarkan **nama kelompok** ("Absensi", "Panduan", "Pengajuan", "Lapor kerusakan", "Data diri"), termasuk rute tersembunyi Absen, Freelance, SPK, dan Onboarding. Untuk tiap peran (owner, manager, hrd, crew, finance, logistik, inventory, purchasing), tertaut atau tidak, dengan dan tanpa `bolehKompensasi`: **daftar halaman yang terlihat dan bisa dibuka harus sama persis seperti sekarang**, selain tiga menu di atas yang pindah jadi rute tersembunyi. Kelompok tanpa isi tidak ditampilkan.

Contoh wajib: manager tertaut tidak melihat Lapor kerusakan; finance tanpa tautan hanya Payslip saya dan Data diri; akun tanpa hak Kompensasi tidak bisa memilih Kompensasi.

## Tidak termasuk
Isi formulir, aturan pengajuan, database, ruang Head Office dan Central Kitchen, kartu di Beranda.

## Catatan
P146 (cabang `codex/p146`) sedang berjalan dan mungkin menyentuh berkas menu. Jaga perubahan sekecil mungkin.

## Cara uji Owner
Buka menu di HP dan laptop, cocokkan dengan mockup; buat Izin, Banding, Kompensasi dari Buat pengajuan; coba tombol Banding di Riwayat absen.

## Bukti
Tes unit per peran membandingkan daftar halaman sebelum dan sesudah; tes browser 360 dan 1280; typecheck, lint, build. Tangkapan sesudah dengan akun uji. DEV-P161 dan QA-P161 di `docs/modul/hrd/`. Push sekali.
