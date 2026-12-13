# BUG-51 · Merah tombol berbahaya berbeda dari merah SSN

Locked 14 Des 2026 · [P89 — Revisi uji Alur 1](../P89-revisi-uji-alur1-putaran1.md).

**Cara melihat:** Jadwal → Riwayat versi → Batalkan rencana: merah tombol konfirmasi lebih muda dari merah utama.

**Hasil diminta:** Tombol berbahaya di semua menu dan tautan Beranda HRD memakai merah utama SSN. Rinciannya ada di brief P89.

**Acuan:** `packages/ui/src/components/button.tsx:12-13`, `packages/ui/src/theme.css`.

## Tangkapan

Lampiran Owner #425 tetap di luar repo publik; belum ada izin distribusi gambar. Di bawah ini gambar mockup berdata contoh.

[![Mockup popup laptop](../../modul/hrd/referensi-mockup/p86/batal-1280.png)](../../modul/hrd/referensi-mockup/p86/batal-1280.png) [![Mockup popup HP](../../modul/hrd/referensi-mockup/p86/batal-360.png)](../../modul/hrd/referensi-mockup/p86/batal-360.png)
