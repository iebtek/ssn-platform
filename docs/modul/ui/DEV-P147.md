# DEV-P147 · Tabel belang dan warna filter Status

Cabang `codex/p147`. Hanya tampilan, tanpa migrasi, pustaka baru, atau perubahan data.

## P147 · Tabel tidak belang di mode gelap
- CSS acuan `referensi-p147/tabel-beku.css.txt` disalin ke `apps/web/app/central-kitchen/_bersama/tabel-beku.css` (hanya komentar judul yang disesuaikan) dan diimpor sekali di `globals.css`.
- `stok-opname/rincian-opname.css`: pembungkus `.opname-tabel` mengecat latarnya sendiri, jadi diberi `--latar-tabel` yang sama. Tanpa ini sel bekunya mengikuti warna kartu.
- Sumber lain yang diaudit (`tabel-geser.css`, `isian.css`, `tabel.tsx`, `kartu-ringkas-bertab.tsx`, inventori-stok, bahan-baku, `tabel-pola.tsx`, `stock-table.tsx`) tidak diubah.
- Layar contoh: CSS mockup yang disetujui. Tidak ada tata letak, tombol, atau dialog baru.
- Hub: `design-system/tabel.html`.

## P148 · Warna filter Status
- `status.tsx`: mendaftarkan nama dari popup filter Status yang belum ada. Warna mengikuti label di tabel. Nama yang tabelnya abu-abu tetap abu-abu.
- `ProductFilter` mendapat `varianStatus` untuk nama yang warnanya berbeda dari daftar bersama di tabel menu tertentu: Laporan CheckPoint (Perlu dicek), Rencana Produksi (Draf), Freelance, Maintenance. Warna tabel dan status lama tidak diubah.
- Hub: `design-system/status.html`.

## Sisa untuk PM
- Nama status yang sama berbeda warna antarmenu (sudah begitu di tabel): Menunggu HRD (Freelance ungu, Pengajuan kuning), Perlu dicek (CheckPoint kuning, menu lain ungu), Draf (ikon jam di Rencana, pensil di menu lain), Dikecualikan (Maintenance merah, Pengantaran abu).

## Perbaikan CI 51725291719
- `tabel-beku.css` berbeda satu selektor dari CSS acuan: tabel ber-`tabelLatar` (Rencana, Log Produksi) dikecualikan dari sorotan `--muted` penuh, karena sel bekunya jadi beda warna dari sel lain.
- `tests/p91-rute-koreksi.spec.ts`: sejak P139 (`82d0d63a`) tugas tanpa PO bertanggal hari ini tampil di Catat. Tes kini memeriksa menu barisnya tanpa Koreksi. PM perlu memastikan tugas berstatus Terambil memang boleh tampil di Catat.
- Job `check` gagal karena batas unduh image Docker (`toomanyrequests`), tanpa perubahan kode.

## Popup Status bayar, Status Wallet, Wallet (Owner 25 Des, 1 A)
- `filter.tsx`: ketiga popup memakai tampilan filter Status (lencana berwarna, kotak centang, "n dipilih" pada tombol).
- Status Wallet dan Wallet memakai `varianFilterWallet` dari pemetaan yang sama dengan label di tabel. Status bayar memakai `status.tsx`. Warna tabel tidak berubah.
- Layar: Pembayaran karyawan, Laporan Pembayaran, daftar pengajuan untuk Finance.
- `tests/p57-transfer-karyawan.spec.ts`: nama tombol menjadi "Filter Status bayar 1 dipilih".

## Temuan peninjau kedua: mode terang
- CSS acuan tidak berlapis, sehingga mengalahkan `group-hover:bg-muted` (sel beku #F5F5F5 menjadi #FAFAFA) dan memberi warna `--sidebar` pada sel di mode terang. Seluruh isi `tabel-beku.css` kini di dalam `:where(.dark)`, tanpa menambah spesifisitas.
- Di mode terang, sel beku yang dulu tidak ikut tersorot (mis. saat menu baris terbuka) tetap seperti sebelum P147.
