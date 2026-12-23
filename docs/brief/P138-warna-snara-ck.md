# P138 · Warna Snara untuk Central Kitchen dan Crew Central Kitchen (cabang `codex/p138`)

**Tujuan:** warna Central Kitchen (CK) selaras dengan logo Snara Food, tanpa mengaburkan tanda bahaya.

Status: **LOCK P138 oleh Owner 24 Des 2026** (173 B, 174 A, 175 A, 177 A), sampai Staging. Tanpa Production.

Dependensi: P137 sudah digabung ke `main`.

## Cara uji Owner (Staging)
1. Buka tiap menu CK di laptop dan HP: tombol utama, menu aktif, tab, kartu, dan tautan berwarna oranye.
2. Buka satu dokumen, tekan Hapus atau Void (lalu Batal): tombolnya merah.
3. Pindah ke Head Office: semuanya kembali merah.
4. Masuk sebagai Crew CK: oranye. Crew outlet: merah.
5. Buka satu cetakan, SPK, dan payslip: warnanya tidak berubah.

## Mockup
![Warna Snara di menu, tombol, popup, dan HP](../modul/ui/referensi-warna-snara/warna-snara.png)

Hasil audit saat token diganti begitu saja. **Ini contoh yang keliru:** "Ya, hapus" dan "Void Log" ikut oranye, tautan kartu Beranda masih merah.

![Yang harus diperbaiki](../modul/ui/referensi-warna-snara/audit-yang-keliru.png)

Token yang disetujui: `docs/modul/ui/referensi-warna-snara/snara.css`.

## Bacaan (cukup ini)
- `packages/ui/src/theme.css`, `apps/web/app/globals.css`, `apps/web/app/_kerangka/workspace-shell.tsx`.
- Penanda Crew CK dari P135 (lokasi karyawan `"00"`).
- Berkas yang disebut di Hasil diminta.

## Hasil diminta
1. **Token Snara**, bukan mengubah layar satu per satu:

   | Token | Terang | Gelap |
   |---|---|---|
   | `--primary`, `--ring`, `--chart-1` | `#FD5720` | `#FD5720` |
   | `--primary-foreground` | `#FFFFFF` | `#FFFFFF` |
   | `--action-primary` | `#B93C0B` | campuran 55% primary dengan putih |
   | `--sidebar-accent` | `#FFEDE5` | `#2E180D` |
   | `--sidebar-accent-foreground` | `#B93C0B` | `#FF9A6B` |

   Tulisan di atas `--primary` minimal semibold.
2. **Cakupan:** seluruh ruang kerja CK dan Crew dengan lokasi `"00"`. Popup, dropdown, tooltip, dan laci yang dirender di luar kerangka ikut. Saat pindah ruang kerja, warna lama tidak tertinggal, dan tidak ada kilatan warna yang salah saat halaman dibuka.
3. **Bahaya tetap merah.** Komponen bersama memakai `primary` untuk warna bahaya, jadi pisahkan ke token bahaya sendiri dengan nilai merah yang dipakai sekarang (`#C8102E` terang, `#E01010` gelap). `--destructive` yang ada lebih muda, jadi jangan dipakai begitu saja. Rupa Head Office, Outlet, dan Crew outlet tidak boleh berubah.
   - Varian `destructive` di `packages/ui/src/components/button.tsx`, `dropdown-menu.tsx`, dan `gaya/b/_ui/button.tsx`.
   - `tombolBahaya` di `central-kitchen/_bersama/tombol-aksi.tsx`; `.invoice-remove` di `globals.css`.
   - Ikon hapus: `_bersama/atur-kategori.tsx`, `acuan-produksi/form.tsx`, `faktur-pembelian/foto-nota.tsx`, `penjualan-ke-outlet/page.tsx`, `purchase-order/isian-pembelian.tsx`, `stok-opname/isian-stok.tsx`, `stok-opname/rincian-opname.tsx`.
   - Penanda PO lama `teksUmurLama` di `_bersama/kartu-ringkas-bertab.tsx`.
4. **Yang belum ikut:** tautan kaki kartu di `beranda/kartu.tsx` (sekarang `teksMerah`) memakai `--action-primary`. `teksMerah` untuk stok minus tetap merah.
5. **Tautan dan teks** `text-primary` di atas latar terang memakai `--action-primary`, karena oranye logo hanya 3,2:1 di atas putih.
6. **Kotak centang** tanpa warna di `penjualan-ke-outlet/page.tsx` dan `acuan-produksi/page.tsx` memakai `accent-primary`.
7. **Hub:** tambah bagian warna per ruang kerja dan token bahaya.

## Tidak berubah
Label status, galat, tanda wajib isi, stok minus, batas toleransi waste, lembar cetak, SPK, payslip, dan halaman Masuk. SPK dan payslip tetap merah walau dibuka Crew CK.

## Pemeriksaan kontras
Tulisan putih di atas `#FD5720` hanya 3,2:1, di bawah batas 4,5:1 yang dipakai tes otomatis. Ini pilihan Owner (173 B). Beri pengecualian sempit: hanya tulisan `--primary-foreground` di atas isian `--primary` pada merek Snara. Aturan kontras untuk elemen dan ruang kerja lain tetap menyala. Kontras teks lain minimal 4,5:1.

## Batas
- Tanpa migrasi database, tanpa perubahan perilaku, isi, atau hak akses.
- P132, P134, dan P136 menyentuh sebagian berkas yang sama. Padukan dengan `main` terbaru dulu dan jangan membuang perubahannya.

## Tes
- Semua layar CK beserta formulir, menu aksi, dan popup Hapus/Void; layar Crew CK; Crew outlet; Head Office; Masuk; SPK; payslip. 1280 dan 360 px, terang dan gelap.
- Pindah CK ke Head Office dan kembali, serta muat ulang langsung di halaman CK.
- Warna tombol bahaya sama persis di CK dan Head Office.

## Laporan
Berkas yang berubah, tes yang dijalankan, gambar tiap menu CK, dan yang belum teruji.
