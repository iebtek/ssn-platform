# DEV-P140 · Kolom Status di kanan sebelum Aksi

Cabang `codex/p140`, basis `ce5e8175`. Tanpa migrasi database, tanpa pustaka baru.

## Yang berubah

Semua daftar di bawah berlaku untuk laptop dan HP. "Terakhir" berarti kolom paling kanan sebelum Aksi.
Nomor "ke-2" atau "ke-3" menunjukkan letak lama.

### Head Office
| Daftar | Berkas (`apps/web/app/head-office/`) | Letak lama | Letak baru |
|---|---|---|---|
| Ambil barang | `ambil-barang/layar.tsx` | ke-2 | terakhir |
| Broadcast | `broadcast/page.tsx` | ke-2 | terakhir |
| Dashboard HRD | `dashboard-hrd/page.tsx` | ke-2 | terakhir |
| Data Karyawan | `data-karyawan/page.tsx` | ke-2 | terakhir |
| Dokumen | `dokumen/page.tsx` | ke-2 | terakhir |
| Kategori dokumen (Status sinkron) | `dokumen/kategori.tsx` | ke-2 | terakhir |
| Freelance | `freelance/page.tsx` | ke-2 | terakhir |
| Kebutuhan tim | `jadwal/analisa.tsx` | ke-2 | terakhir |
| Riwayat versi jadwal | `jadwal/riwayat.tsx` | ke-2 | terakhir |
| Laporan checkpoint: daftar dan tabel kartu | `laporan-checkpoint/layar.tsx` | ke-2 | terakhir |
| Maintenance | `maintenance/daftar.tsx` | ke-2 | terakhir |
| Kartu Maintenance | `maintenance/page.tsx` | ke-2 di HP | terakhir |
| Jam kerja per Outlet | `pengaturan-jadwal/jam-kerja.tsx` | ke-2 | terakhir |
| Butuh per hari | `pengaturan-jadwal/butuh.tsx` | ke-2 | terakhir |
| Periksa foto | `periksa-foto/page.tsx` | ke-2 | terakhir |
| Rekap gaji dan unduhan CSV-nya | `periode-gaji/rekap.tsx` | ke-2 | terakhir |
| Tutup periode (Status TF 1, TF 2) | `periode-gaji/tutup.tsx` | ke-2 dan ke-3 | dua kolom terakhir |
| Rekap Perlu dicek | `rekap-absen/page.tsx` | ke-2 | terakhir |
| Rincian per hari | `rekap-absen/rincian/layar.tsx` | ke-2 | terakhir |
| Seblak Berkah | `seblak-berkah/seblak-berkah.tsx` | ke-2 | terakhir |
| Pembayaran karyawan dan Kompensasi (Status bayar, Status Wallet) | `transfer-karyawan/page.tsx` | ke-2 dan ke-3 | dua kolom terakhir |
| Tugas perlu dikerjakan | `tugas-maintenance/page.tsx` | ke-4 (ke-2 di HP) | terakhir |

### Keuangan dan Crew
| Daftar | Berkas (`apps/web/app/`) | Letak lama | Letak baru |
|---|---|---|---|
| Laporan Pembayaran (Status Wallet) | `_finance/laporan-pembayaran.tsx` | ke-2 | terakhir |
| Pilih teman | `_hrd/absensi/teman.tsx` | ke-2 | terakhir |
| Lapor Kerusakan | `outlet/lapor-kerusakan/page.tsx` | ke-2 | terakhir |
| Panduan | `outlet/panduan/page.tsx` | ke-2 | terakhir |
| Pengajuan | `outlet/pengajuan-saya/bersama.tsx` | ke-2 (Finance: ke-2 dan ke-3) | terakhir (Finance: dua kolom terakhir) |
| Pengumuman | `outlet/pengumuman/page.tsx` | ke-2 | terakhir |
| Riwayat absen | `outlet/riwayat-absen/page.tsx` | ke-2 | terakhir |

### Central Kitchen
| Daftar | Berkas (`apps/web/app/central-kitchen/`) | Letak lama | Letak baru |
|---|---|---|---|
| Purchase Order | `purchase-order/daftar.tsx` | ke-3 | terakhir |
| Faktur Pembelian (Status, Pembayaran) | `purchase-order/daftar.tsx` | ke-3 dan ke-4 | Pembayaran, lalu Status |
| Kerangka muat pembelian | `purchase-order/pembelian.tsx` | ke-3 | terakhir |
| Riwayat versi acuan | `acuan-produksi/detail.tsx` | ke-2 | terakhir |
| Bahan Baku | `bahan-baku/page.tsx` | sebelum "Dijual ke Outlet" | terakhir |
| Riwayat harga | `inventori-stok/page.tsx` | sebelum Dokumen | terakhir |
| Stok Terbuang | `stok-opname/layar.tsx` | ke-2 di HP | terakhir |

### Kartu ringkasan (`TabelKartuRingkas`)
`kolomStatusHP` dihapus dari komponen dan semua pemanggil. Urutan HP sekarang sama dengan laptop.
Terdampak: Produksi hari ini, PO belum difakturkan, Opname hari ini, Tugas perlu dikerjakan,
Rincian tunjangan Maintenance, Kebutuhan tim, Maintenance, checkpoint, Onboarding, Perlu pengganti, Temuan periode.

Kolom yang dulu dipakai sebagai pengganti Status (Yang ditunggu, Keluar, Jumlah, Terhadap SLA) kembali ke urutan laptop.

## Layar contoh yang ditiru
Acuan brief di `docs/modul/ui/referensi-kolom-status/` (mockup Purchase Order Outlet). Tidak ada tata letak atau kelas posisi baru.

## Pilihan teknis
- Judul dan isi sel dipindah bersamaan.
- Pilihan menu **Kolom** disimpan menurut nama kolom selama halaman terbuka, jadi tidak terpengaruh urutan. Aplikasi tidak menyimpannya di peramban.
- Data Karyawan: sel "Terakhir masuk" sekarang hanya dibuat bila kolomnya tampil, supaya Status tidak bergeser.
- CSV Rekap gaji mengikuti urutan layar, jadi kolom Status di berkas unduhan pindah ke paling kanan.
- Hub (`design-system/index.html`, `tabel.html`) dan butir 12 `desain-kartu-ringkasan.md` diperbarui.

## Beda dari isi brief
- Daftar Stok Opname dan Inventori Stok ternyata sudah menaruh Status di kanan, di HP juga. Yang memindah Status di HP hanya Stok Terbuang dan kartu ringkasan.
- Butuh per hari tidak disebut brief, tetapi ikut dipindah karena memuat kolom Status.
- Alamat `/head-office/kompensasi/` hanya mengalihkan ke tab Kompensasi di Pembayaran karyawan.
- P139 belum ada di `main`, jadi Pengantaran barang tidak termasuk.

## Penyesuaian tes lama
Cek "Status = kolom ke-2" diganti pembantu bersama `tests/status-kanan.ts`. Nomor sel dan isi CSV disesuaikan dengan urutan baru.

CI pertama (51621388099) menemukan lima tes lama lain yang masih menunjuk nomor kolom lama: `p10c`, `p10f`, `p49`, `p50`, `p86`. Nomornya disesuaikan, isi yang diperiksa tetap. Di PO dan Faktur, `p10f` sekarang mengukur jarak Total ke Status atau Pembayaran, bukan ke Aksi. Tes P140 juga menunggu baris data sebelum membaca judul, karena kolom Total baru muncul sesudah data dimuat.

## Sisa untuk PM
- `apps/web/app/central-kitchen/_bersama/dokumen.tsx:66` (`DaftarDokumen`) masih menaruh Status di kolom ke-3. Hanya dipakai halaman `contoh-komponen`, di luar daftar brief.
- Bila ada yang membaca CSV Rekap gaji menurut posisi kolom, beri tahu bahwa Status sekarang di kanan.
- `supabase/seed-p3a.sql` gagal di skema sekarang (masalah lama, tidak diubah).
