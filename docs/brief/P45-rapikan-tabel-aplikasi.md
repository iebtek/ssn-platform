# P45 — Rapikan tabel aplikasi: aturan ⋯, tab tabel, kotak geser, toggle

**Tujuan:** layar yang sudah ada di Staging belum seragam (sebagian baris memakai ikon dan sebagian ⋯ dalam satu tabel, dua tabel bertumpuk, kotak geser dipakai untuk pindah tampilan, kotak centang untuk on/off). Owner menetapkan satu aturan untuk semua (keputusan 101–103, 105, 106, 110).

Cabang `codex/p45` dari `origin/main`. Tampilan saja: **tanpa migrasi** dan tanpa perubahan aturan bisnis, hak akses, atau data.

## Acuan
- Design system: `docs/panduan/design-system/index.html` (aturan ⋯, tab, filter di atas tab, toggle).
- Keputusan 101–103, 105, 106, 110, 113 di `docs/modul/hrd/referensi-review-m4/keputusan-review-m4.md`.
- Nomor baris di bawah adalah perkiraan di `origin/main`; periksa dulu sebelum mengubah.

## Lingkup (di `apps/web/app/`)

### 1. Aturan ⋯
Bila satu baris saja di tabel punya lebih dari 2 aksi, **semua** baris tabel itu memakai ⋯. Aksi yang tidak berlaku tidak dimunculkan. Sama di HP dan laptop. Pakai komponen `AksiBaris`.
- `central-kitchen/acuan-produksi/page.tsx` (~244)
- `head-office/ambil-barang/layar.tsx` (~179)
- `head-office/laporan-checkpoint/layar.tsx` (~136)
- `central-kitchen/penjualan-ke-outlet/page.tsx` (~592)
- `head-office/maintenance/page.tsx` (~108)
- `outlet/pengajuan-saya/bersama.tsx` (~133): ubah **hanya** penentuan jumlah aksi
- `central-kitchen/purchase-order/daftar.tsx` (~115, ~277–279): `>= 2` menjadi aturan di atas; baris Void + WA tidak dipecah dua `AksiBaris`
- `central-kitchen/inventori-stok/tampilan.tsx` (~99–110): menu ⋯ buatan sendiri diganti `AksiBaris`

### 2. Dua tabel bertumpuk → tab garis bawah
- `head-office/atur-rute/layar.tsx` (~119, ~127): Hari rute dan Pengecualian rute.
- Periksa `penjualan-ke-outlet/page.tsx` (~135, ~476) dan `data-karyawan/detail.tsx` (~74, ~89); ubah hanya bila memang dua tabel daftar di satu halaman.
- **Tidak dihitung:** tabel di dalam kartu ringkasan, dokumen/slip, dialog, dan isian formulir.

### 3. Filter di atas tab
Halaman bertab tabel: judul → bilah filter (cari, filter, Kolom) → tab → tabel. Satu bilah untuk semua tab; filter yang tidak berlaku di tab aktif disembunyikan. Sisir semua halaman bertab.

### 4. Kotak geser hanya untuk pilihan di formulir
- `central-kitchen/beranda/ringkasan.tsx` (~47): pilihan 7 hari / 30 hari / 3 bulan menjadi tab garis bawah.
- `head-office/dokumen/page.tsx` (~48): periksa; bila itu filter, biarkan dan laporkan.

### 5. On/off memakai toggle
- `head-office/broadcast/page.tsx` (~129): Wajib konfirmasi baca
- `central-kitchen/bahan-baku/form.tsx` (~211): bisa dijual ke outlet
- `central-kitchen/acuan-produksi/detail.tsx` (~180): Menyusut
Kotak centang untuk memilih baris, penerima, hari, atau daftar periksa tetap.

## Di luar lingkup
- `_finance/laporan-pembayaran.tsx`, `_finance/pengaturan-wallet.tsx`, `head-office/kompensasi/` (dikerjakan P44).
- Teks kotak cari (Owner: biarkan dulu).
- Temuan lain (mis. tabel tanpa judul kolom "Aksi") cukup **dilaporkan** di DEV, jangan diubah.

## Kriteria selesai
- Tiap butir diterapkan atau dijelaskan di DEV mengapa tidak perlu.
- Perilaku aksi, izin, dan data tidak berubah; tes yang memilih tombol lama disesuaikan tanpa melemahkan pemeriksaan.
- Aturan UI: daftar memakai tabel bersama; Pagination hanya bila baris > ukuran halaman terkecil; satu hasil aksi = satu pesan; di HP tabel melebar ke samping, bukan kartu.
- Tempat kerja karyawan disebut **Outlet**, bukan "unit".
- Typecheck, lint, Playwright terdampak di tiga profil lulus.
- Design system hub diperbarui bila komponen bersama berubah.
- `docs/modul/ui/DEV-P45.md` dan `QA-P45.md`, dengan tangkapan HP dan laptop tiap layar yang berubah dan daftar uji Owner di Staging.

## Cara uji
`supabase db reset`, lalu Playwright terdampak di tiga profil. Commit per butir, push cabang `codex/p45`.
