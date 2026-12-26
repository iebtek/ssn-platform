# P166 · Revisi tampilan hasil cek Staging (cabang `codex/p166`)

**Tujuan:** tiga temuan Owner sama dengan mockup. Owner `LOCK P166` 26 Des 2026, urgent.

## Acuan (hanya di laptop)
`/Users/iebtek/Documents/claude-project/acuan-popup-buat-pengajuan/index.html` (`.popover-panel`, `.dropdown-menu`, `popIn`).

## Diminta
1. **Pemilih workspace** di menu samping: ukuran (tinggi, ikon, huruf, panah) dan jarak ke logo/judul kembali seperti sebelum P165 (lihat `git show 4ee7ab08:` untuk `gaya/navigation.tsx` dan `globals.css`). Gaya baru dipertahankan: latar putih bergaris, ikon merah muda.
2. **Kotak Aturan dan Alur** di popup Pengajuan (laptop): tepi atas rata dengan tepi atas kotak pilihan **Jenis**, bukan dengan tulisan "Jenis". Halaman lama yang memakai kartu yang sama ikut rata.
3. **Semua panel yang muncul** (filter Jenis/Status/Kolom, Faceted, Select, popover pilihan, pemilih bulan/tanggal/jam, menu Buat pengajuan), diterapkan di komponen bersama:
   - sudut 10px (menu Buat pengajuan 12px), garis warna border, bayangan lembut seperti `--shadow-lg` mockup;
   - muncul 120ms ease-out: opacity 0→1, scale .96→1, geser −4px→0; hormati `prefers-reduced-motion`; tutup cepat tanpa kedip;
   - lebar Status 240, filter 208, Kolom 176; kotak cari di dalam panel 34px, huruf 13px (16px di HP);
   - baris pilihan seperti mockup.
   Keadaan Staging sekarang (terukur): panel Status sudut 0, tanpa bayangan, tanpa animasi.

## Tidak termasuk
Tahap 2 (kotak/filter buatan sendiri per layar), aturan bisnis, database.

## Bukti wajib
Tangkapan berdampingan mockup vs hasil dalam keadaan **panel terbuka** (Status, Jenis, Kolom, bulan, Buat pengajuan), popup Perizinan, menu samping; 360 dan 1280, terang dan gelap. Tes browser mengukur sudut, bayangan, nama/durasi animasi panel, posisi kartu Aturan, ukuran pemilih workspace. Typecheck, lint, tes, build. DEV-P166 dan QA-P166 di `docs/modul/ui/`. Tes lama tidak dilonggarkan. Push sekali.
