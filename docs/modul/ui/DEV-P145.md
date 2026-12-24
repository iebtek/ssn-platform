# DEV-P145 · Merah terang di mode gelap

Cabang `codex/p145`. Tanpa migrasi database, tanpa pustaka baru, tanpa perubahan perilaku, isi, atau hak akses.

## Yang berubah
| Butir | Isi | Berkas |
|---|---|---|
| 1 | Satu token `--merah-terang` #FF7B73 untuk mode gelap. `--action-primary` dan `--sakelar` memakainya. Mode terang: `--sakelar` sama dengan `--primary`. | `packages/ui/src/theme.css` |
| 2 | Sakelar menyala memakai `bg-sakelar`. Kelas `text-primary` di latar gelap memakai `action-primary`. Tautan "Buka Data diri" di SPK memakai `text-action-primary`. | `packages/ui/src/components/switch.tsx`, `central-kitchen/_bersama/induk.tsx`, `central-kitchen/inventori-stok/kolom.tsx`, `apps/web/app/globals.css`, `outlet/spk/pratinjau-spk.tsx`, `tests/p145-merah-terang.spec.ts` |
| 3 | Hub mencatat nilai token dan pemakainya. | `docs/panduan/design-system/index.html` |

## Pilihan teknis
- `text-primary` diatur sekali di `globals.css`, bukan diganti per layar. Tombol utama tetap memakai `--primary` #E01010.
- Ruang Snara dan warna netral Crew (`menunggu`) dikecualikan, `--sakelar` di sana sama dengan `--primary`.
- Dokumen bertanda `data-merek="seblak"` (SPK, payslip, lembar cetak) tidak ikut aturan `text-primary`. Tautan aksinya di mode gelap memakai merah terang yang sama.

## Layar contoh yang ditiru
Aturan Snara `text-primary` → `action-primary` untuk mode terang di `globals.css`; di sini polanya dipakai untuk mode gelap ruang merah. Tidak ada tata letak, tombol, atau dialog baru.

## Layar yang tercakup
- Sakelar di ruang merah: Broadcast, Seblak Berkah (Pengaturan), Tunjangan/Penyesuaian, pengaturan dokumen HRD, Pengaturan jadwal (Kebutuhan, Omzet), pengaturan wallet Finance.
- Teks atau ikon `text-primary` di ruang merah: Periode Gaji dan Tutup periode, Pembayaran Supplier (dialog bayar, kartu lunas), Laporan Pembayaran, Checkpoint, detail Data Karyawan, Jam Kerja, stepper absensi, progres onboarding, hasil sinkron dokumen, navigasi, serta komponen bersama Badge, Button, dan Field.
- Sakelar Central Kitchen (`Sakelar`, Faktur Pembelian, Bahan Baku, Acuan Produksi, Kolom Inventori Stok) memakai jalur yang sama dan tetap oranye.

## Sisa untuk PM
- Ikon berkelas `text-primary` (mis. ikon kartu ringkasan) ikut menjadi merah terang di mode gelap, bukan hanya tulisan (`apps/web/app/globals.css:177`).
- `--bahaya-penanda` gelap bernilai sama (#FF7B73) tetapi tetap token bahaya tersendiri (`packages/ui/src/theme.css`).
