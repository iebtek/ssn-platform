# BUG-32 · Analisa: bedakan sumber jadwal dari ketersediaan omzet

Temuan Owner · Staging, akun Owner · Alur 2, 13 Des 2026. Termasuk [P86](../P86-revisi-uji-alur2.md), Locked 14 Des 2026.

## Cara melihat

Jadwal › 01 › Analisa kebutuhan tim. Draf 13 Des, versi berikut mulai 17 Des. Buka Kam–Sab: Versi berikutnya, rata-rata dan kebutuhan disembunyikan.

## Keputusan desain Owner · 13 Des 2026

Tampilkan bandingan pola draf untuk tujuh hari, tanpa meniadakan rata-rata omzet hanya karena melewati batas versi. Pisahkan batas berlaku nyata dari status Kurang/Pas/Lebih dan kondisi data omzet tidak tersedia.

## Acuan kode

apps/web/app/head-office/jadwal/analisa.tsx:37,64 dan page.tsx:48. P49 mengecualikan hari di luar draf.

## Tangkapan

[![Tangkapan 390](../../modul/hrd/referensi-kumpulan-bug/uji-alur2-13des/390.png)](../../modul/hrd/referensi-kumpulan-bug/uji-alur2-13des/390.png)

[![Tangkapan 391](../../modul/hrd/referensi-kumpulan-bug/uji-alur2-13des/391.png)](../../modul/hrd/referensi-kumpulan-bug/uji-alur2-13des/391.png)
