# P140 · Kolom Status di kanan sebelum Aksi (cabang `codex/p140`)

**Tujuan:** letak kolom Status sama di semua daftar, supaya mata tidak mencari-cari saat pindah menu.

Status: **LOCK P140 oleh Owner 24 Des 2026** (keputusan 194 dan 197 B), sampai Staging. Tanpa Production.

Dependensi: P137 sudah digabung ke `main`.

## Aturan baru (mengganti "Status kolom ke-2" 9–10 Des)
- Di semua daftar, **laptop dan HP**, Status berada di kolom paling kanan sebelum Aksi.
- Urutan kolom di HP sama dengan laptop. Kolom pertama tetap beku di kiri, Aksi tetap menempel di kanan.
- Dua status berbeda (Status bayar dan Status Wallet, Status TF 1 dan TF 2) keduanya di kanan, urutannya tetap.
- Tabel isian di formulir **tidak** ikut.

## Cara uji Owner (Staging)
1. Laptop: buka Data Karyawan, Broadcast, Pembayaran karyawan, Purchase Order, Faktur Pembelian, dan Bahan Baku. Status selalu paling kanan sebelum Aksi.
2. HP: buka daftar yang sama, geser tabel ke kiri. Status muncul paling akhir, tepat sebelum Aksi.
3. Masuk sebagai Crew: Pengajuan, Pengumuman, Riwayat Absen, Lapor Kerusakan. Letaknya sama.
4. Buka kartu ringkasan yang berisi tabel (Opname hari ini, Checkpoint, Maintenance). Letaknya sama.

## Acuan tampilan (mockup Purchase Order Outlet, data contoh)
Laptop:

![Status paling kanan di laptop](../modul/ui/referensi-kolom-status/acuan-1280.png)

HP, tabel sudah digeser ke ujung kanan:

![Status sebelum Aksi di HP](../modul/ui/referensi-kolom-status/acuan-360.png)

## Daftar yang dipindah (dibaca dari `main` 420721ff; cek ulang, bisa ada yang terlewat)
- **Head Office:** ambil-barang, broadcast, dashboard-hrd, data-karyawan, dokumen, dokumen/kategori (Status sinkron), freelance, jadwal/analisa, jadwal/riwayat, laporan-checkpoint (dua tabel), maintenance/daftar, pengaturan-jadwal/jam-kerja, periksa-foto, periode-gaji/rekap, periode-gaji/tutup, rekap-absen (tab Perlu dicek), rekap-absen/rincian, seblak-berkah, transfer-karyawan, tugas-maintenance. Bila P139 sudah masuk, termasuk Pengantaran barang.
- **Keuangan:** `_finance/laporan-pembayaran.tsx` (Status Wallet).
- **Crew:** `_hrd/absensi/teman.tsx`, lapor-kerusakan, panduan, pengajuan-saya, pengumuman, riwayat-absen.
- **Central Kitchen:** purchase-order/daftar.tsx (PO dan Faktur; Faktur berakhir Pembayaran, Status), purchase-order/pembelian.tsx (kerangka muat), acuan-produksi/detail.tsx (tabel Versi), bahan-baku/page.tsx, inventori-stok/page.tsx (riwayat harga).
- **HP yang sekarang memindah Status ke kolom ke-2:** `TabelKartuRingkas` (`kolomStatusHP`), Stok Terbuang, Stok Opname, Inventori Stok.

## Hasil diminta
1. Judul dan isi sel dipindah bersamaan. Urutan di menu "Kolom", kerangka muat, dan ekspor yang mengikuti urutan layar ikut sama. Ekspor atau cetak dengan format tetap tidak diubah.
2. Hapus `kolomStatusHP` dari `TabelKartuRingkas` dan semua pemanggilnya. Kolom yang dulu dipakai sebagai pengganti Status (Yang ditunggu, Keluar, Jumlah, Terhadap SLA) kembali ke urutan laptop.
3. Kolom yang disembunyikan atau disimpan pengguna lewat menu "Kolom" tetap berlaku sesudah pembaruan.
4. Hub: `docs/panduan/design-system/index.html` dan `tabel.html` (termasuk contoh HP), serta butir 12 `docs/panduan/desain-kartu-ringkasan.md`. Catat di Hub: "Owner 24 Des 2026, mengganti Status kolom ke-2".
5. Tes yang mengunci `columnheader.nth(1)` = Status diubah ke aturan baru, **jangan dihapus atau dilonggarkan**: `p35-tabel-kartu.ts`, p36, p37, p38 (dua berkas), p47, p48, p51, p54, p56, p97, p98, p132. Pakai satu pembantu bersama: Status = kolom terakhir, atau kolom sebelum Aksi.
6. Satu tes baru `tests/p140-kolom-status.spec.ts` yang membuka setiap daftar di atas pada 360 dan 1280, dan memeriksa letak Status di judul **dan** isi baris.

## Tidak termasuk
Isi kolom lain, lebar kolom, teks status, warna, hak akses, data, migrasi, dan tabel isian formulir. Bila ada daftar yang jadi melebar atau terpotong karena urutan baru, laporkan dengan gambar.

## Bukti
`docs/modul/ui/DEV-P140.md` dan `QA-P140.md`: tabel "daftar, berkas, letak lama, letak baru". Gambar 360 dan 1280 untuk Data Karyawan, Purchase Order, Pengajuan Crew, dan satu kartu ringkasan, data sintetis.
