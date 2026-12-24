# P145 · Merah terang di mode gelap (cabang `codex/p145`)

**Tujuan:** sakelar menyala dan tautan teks merah seperti "Ubah" terbaca jelas di mode gelap.

Status: **LOCK P145 oleh Owner 24 Des 2026** (211 A, uji coba di mockup disetujui), sampai Staging. Tanpa Production.

Dependensi: P138 sudah digabung ke `main` (sama-sama menyentuh token warna).

## Cara uji Owner (Staging)
1. Nyalakan mode gelap. Buka Head Office, cek sakelar yang menyala dan tautan merah seperti "Ubah".
2. Pindah ke mode terang: tampilan sama seperti sebelumnya.
3. Buka Central Kitchen mode gelap: tetap oranye Snara.

## Hasil diminta
1. Satu token warna bersama di `packages/ui/src/theme.css` untuk mode gelap bernilai `#FF7B73`; dipakai sakelar menyala dan tautan/teks aksi merah. Jangan menyalin warna per layar. Periksa `--action-primary` yang sudah ada dan pakai ulang token bila tepat.
2. Cari SEMUA pemakai: komponen `Sakelar` dan `switch.tsx`, sakelar buatan sendiri (`role="switch"`), serta `text-primary` sebagai teks di latar gelap. Berlaku di semua ruang kerja yang berwarna merah.
3. Perbarui Hub (`docs/panduan/design-system`): nilai dan pemakai token.

## Tidak berubah
Mode terang; tombol utama (tulisan putih di atas merah); tombol, status, dan penanda bahaya/galat; ruang kerja bertone Snara; cetakan dan payslip.

## Tes
Typecheck, lint, build; tes tema yang ada; kontras teks minimal 4,5:1 di gelap; 360 dan 1280, Chromium dan WebKit. Sertakan gambar sebelum dan sesudah, mode gelap dan terang.

## Batas
Tanpa migrasi, tanpa perubahan perilaku, isi, atau hak akses.
