# BUG-45 · Kolom toleransi telat dan pulang cepat tidak sejajar

Locked 14 Des 2026 · [P89 — Revisi uji Alur 1](../P89-revisi-uji-alur1-putaran1.md).

**Cara melihat:** Pengaturan jadwal → Ubah jam kerja, lebar HP: judul satu kolom membungkus dua baris sehingga kotak isiannya turun sendiri.

**Hasil diminta:** Tetap dua kolom; kedua kotak isian sejajar bawah walau judulnya beda jumlah baris, laptop dan HP. Rinciannya ada di brief P89.

**Acuan:** `apps/web/app/head-office/pengaturan-jadwal/jam-kerja.tsx:101-117`.

## Tangkapan

Lampiran Owner #415 tetap di luar repo publik; belum ada izin distribusi gambar. Di bawah ini gambar mockup berdata contoh.

[![Usulan jam kerja HP](../../modul/hrd/referensi-mockup/p89/jam-360.png)](../../modul/hrd/referensi-mockup/p89/jam-360.png)
