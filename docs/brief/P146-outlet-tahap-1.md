# P146 tahap 1a · Pilihan outlet dan Daftar Outlet (cabang `codex/p146`)

**Tujuan:** dasar modul Outlet (Inventory dan Produk) sebelum stok. Owner `LOCK P146` 25 Des 2026. Tahap berikutnya (Bahan Baku, Inventori Stok) memakai pilihan outlet dan data outlet ini.

## Bacaan
Dokumen dan mockup hanya ada di laptop (jangan disalin ke repo, repo publik):
- `/Users/iebtek/Documents/claude-project/ssn-platform/docs/modul/outlet/PRD-O1-inventory.md` bagian 2.1, 2.2, 2.3, US-10, dan 4
- Mockup yang sudah di-ACC: `/Users/iebtek/Documents/claude-project/acuan-p146/kode-prototipe/outlet/` (`_layar/daftar-outlet/`, `_bersama/pilih-outlet.tsx`, `_kerangka/`)
Di repo: `apps/web/app/_kerangka/workspace-shell.tsx`, `apps/web/app/outlet/`, `supabase/migrations/20261204001100_hrd_karyawan.sql` (`hrd.outlet`), tabel jam kerja dan titik lokasi outlet.

## Diminta
1. **Pilihan outlet di navbar** untuk modul Outlet: Semua Outlet atau satu outlet, bertahan saat pindah menu. Crew melihat outletnya sendiri dan tidak bisa mengganti. Tidak tampil di Daftar Outlet.
2. **Daftar Outlet** (daftar, tambah, lihat, ubah, hapus) sesuai US-10 dan mockup, di atas `hrd.outlet` yang sama, bukan tabel salinan. Titik lokasi yang sudah ada tetap menjadi sumber absen dan CheckPoint; jangan menyalinnya.
3. Menu yang belum dibuat (stok, pengadaan, produk) jangan ditampilkan.

## Hak akses (diperiksa di menu, tautan langsung, tombol, dan fungsi server)
| Aksi | Boleh | Ditolak |
|---|---|---|
| Daftar Outlet: tambah, ubah, Buka/Tutup, hapus, lihat | Manager, Owner | Crew, Purchasing, Finance, HRD, Logistik, Inventory, Freelance |
| Pilihan outlet (semua) | Purchasing, Manager, Finance, Owner | |
| Pilihan outlet (terkunci ke outletnya) | Crew aktif (Staff, Kasir, Wakil SPV, SPV) | Freelance, Crew yang sudah resign |

## Aturan database
- Migrasi baru bernomor sesudah `20261226010000`. Hanya menambah; jangan mengubah data outlet, jam kerja, titik absen, atau stok CK yang ada.
- Tulis lewat fungsi `security definer` yang memeriksa peran; `revoke` dari `public, anon, authenticated`.
- Tiap perubahan outlet mencatat siapa, kapan, nilai lama, nilai baru.
- Outlet baru berstatus **Belum lengkap**; baru bisa Buka setelah lokasi, jam kerja, dan akun Wallet terisi.
- Kode tidak bisa diubah setelah dipakai. Hapus hanya untuk outlet yang belum pernah dipakai; selain itu Tutup.
- Outlet `00` (Central Kitchen) dan `HO` tidak ikut pilihan outlet dan Daftar Outlet.
- Radius awal 100 m. Peringatkan sebelum menyimpan titik atau radius baru karena absen ikut berubah. Tautan Maps dibaca tanpa layanan berbayar; tautan tidak terbaca = titik lama tetap.
- **Jangan mengubah batasan kode outlet di Wallet** (`hrd.wallet_outlet`). Pembukaan Wallet untuk kode baru dikerjakan terpisah. Bila tahap ini tidak bisa selesai tanpa itu, berhenti dan lapor.

## Skenario wajib (pgTAP dan browser)
Lulus: Manager menambah outlet 06 lalu statusnya Belum lengkap; ubah nama tampil di HRD; Crew outlet 02 melihat pilihan terkunci di 02.
Gagal yang harus ditolak: Purchasing/Crew/HRD memanggil fungsi ubah outlet; Buka outlet yang belum lengkap; hapus outlet yang sudah punya karyawan; ubah kode outlet terpakai.
Regresi: tes absen, CheckPoint, jadwal, dan CK tetap lulus.

## Tidak termasuk
Bahan Baku, stok, dokumen pengadaan, Produk, POS, pembayaran, data asli, Production. Telepon, WhatsApp, dan email outlet asli tidak masuk repo; tes memakai data buatan.

## Cara uji Owner
Di Staging: ganti pilihan outlet di navbar lalu pindah menu; tambah satu outlet coba, ubah, coba Buka, lalu hapus. Laptop dan HP, terang dan gelap.

## Bukti
pgTAP, tes browser 360 dan 1280, typecheck, lint, build. Tangkapan layar dengan data buatan. DEV-P146-1 dan QA-P146-1 di `docs/modul/outlet/`. Satu commit per butir, push sekali.
