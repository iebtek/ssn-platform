# DEV-P138 · Warna Snara untuk Central Kitchen dan Crew Central Kitchen

Cabang `codex/p138`. Tanpa migrasi database, tanpa pustaka baru, tanpa perubahan perilaku atau hak akses.

## Yang berubah
| Butir | Isi | Berkas |
|---|---|---|
| 1 | Token Snara (terang dan gelap), tulisan di atas isian utama semibold. | `apps/web/app/globals.css` |
| 2 | Cakupan CK dan Crew lokasi `00`, termasuk popup dan laci. SPK, payslip, lembar cetak Seblak tetap merah. | `_kerangka/merek.ts`, `_kerangka/workspace-shell.tsx`, `gaya/navigation.tsx`, monitor Log Produksi, `kop-cetak.tsx`, layar SPK dan payslip |
| 3 | Token bahaya sendiri: `--bahaya`, `--action-bahaya`, `--bahaya-penanda`. | `packages/ui/src/theme.css`, `button.tsx`, `dropdown-menu.tsx`, `gaya/b/_ui/button.tsx`, berkas CK yang disebut brief |
| 4 | Tautan kaki kartu Beranda memakai `action-primary`. | `central-kitchen/beranda/kartu.tsx` |
| 5 | `text-primary` di latar terang memakai `action-primary`. | `globals.css` |
| 6 | Kotak centang memakai `accent-primary`. | `penjualan-ke-outlet/page.tsx`, `acuan-produksi/page.tsx` |
| 7 | Hub: warna per ruang kerja dan token bahaya. | `docs/panduan/design-system/index.html` |

## Pilihan teknis
- Token dipasang di `:root:has([data-merek="snara"])`, jadi popup di luar kerangka ikut dan warna lepas sendiri saat pindah ruang kerja.
- Crew yang lokasinya belum terbaca memakai warna netral (`data-merek="menunggu"`), supaya tidak berkilat merah lalu oranye.
- Dokumen Seblak ditandai `data-merek="seblak"` dan tetap merah di ruang mana pun.

## Tambahan di luar tujuh butir (disetujui PM, 1 A)
- Hover tombol utama di ruang Snara memakai `#B93C0B`. Pudar bawaan (`bg-primary/90`) membuat tulisan putih tinggal 2,91:1, di bawah pengecualian 3,2:1 yang dipilih Owner. Dengan oranye tua kontrasnya sekitar 5,7:1.

## Layar contoh yang ditiru
Tidak ada tata letak, tombol, atau dialog baru. Hanya warna dan ketebalan tulisan.

## Penyesuaian tes lama
- Audit kontras memakai `tanpaPengecualianSnara` (`tests/audit-aksesibilitas.ts`): hanya `#ffffff` di atas `#fd5720` yang dilewati, dan hanya di halaman yang memiliki `[data-merek="snara"]`. Aturan lain tetap menyala.
- `p8a-acuan` dan `p12h-tombol-aksi`: harapan kelas tombol bahaya pindah dari `primary` ke `bahaya`.

## Sisa untuk PM
- `tests/p13b-opname.spec.ts:224` usang: daftar Stok Opname menampilkan tombol **Void** langsung, tes masih mencari menu **Aksi**. Tidak saya ubah.
- `tests/p12h-tombol-aksi.spec.ts:286` bergantung data: saat daftar Pembeli kosong ada dua tombol **Tambah pembeli**.
- `pnpm jalur seed` gagal: `supabase/seed-p3a.sql` membuat PO sebagai Inventory dan ditolak `ck.periksa_purchasing()`.
- Masih merah: layar galat "Akses belum berhasil diperiksa" dan prototipe `/gaya/`.
- Popup yang dibuka dari dalam dokumen Seblak oleh Crew CK mengikuti warna ruang (oranye).
- P145: `--bahaya-penanda` gelap sudah bernilai `#FF7B73`; itu token bahaya, jadi P145 sebaiknya memakai token aksi sendiri.
