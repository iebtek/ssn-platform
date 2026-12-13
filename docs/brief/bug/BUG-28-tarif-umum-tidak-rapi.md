# BUG-28 · Tarif umum tidak rapi dan keterangan tarif per jam ambigu

**Tujuan:** Tarif mudah dibaca dan tidak salah tafsir per jam atau per hari.

Temuan uji Owner 13 Des 2026 (end-to-end Alur 1 Pengaturan, Staging, akun Owner). Peran dan istilah baru: Crew, Crew Outlet, Crew CK (Owner 13 Des, Q7 A). Brief gabungan dibuat setelah Owner bilang "selesai tes"; kartu ini tampungan, belum diluncurkan.

## Masalah
Di tab Tarif umum, baris Lembur menggeser kolom isian (satuan /hari dan /jam ada di luar kotak), jadi isian tidak sejajar. Keterangan "Gaji pokok = jam dibayar × tarif" ambigu bagi Owner: per jam atau per hari? (Fakta kode `rumus-gaji.ts:125`: jam dibayar × tarif per jam.)

## Cara melihat
HRD › Gaji › Pengaturan gaji › Tarif umum.

## Hasil diminta
1. Isian kolom Crew Outlet dan Crew CK sejajar di semua baris; satuan jadi akhiran di dalam kotak atau di Keterangan (pilih sesuai mockup M6), konsisten.
2. Teks baru: Tarif per jam → "Dibayar per jam kerja. Contoh: 8 jam × Rp5.000 = Rp40.000 per hari."; Lembur → Crew Outlet "per hari (nominal tetap)", Crew CK "per jam, dihitung per menit". Kolom dinamai Crew Outlet dan Crew CK (lihat BUG-30). Jarak bawah mengikuti BUG-20.

## Syarat sebelum jalan
Perlu mockup M6 disetujui Owner.

## Tangkapan
![tarif umum tidak rapi](../../modul/hrd/referensi-kumpulan-bug/uji-alur1-13des/tarif-umum-tidak-rapi.png)
*tarif umum tidak rapi*

Tangkapan tarif per jam (memuat nominal tarif) di luar repo: `referensi-lokal/uji-alur1/` di laptop, berkas tarif-per-jam-ambigu.png.
