# QA P61 — Antrean menunggu aba-aba Owner

- Lulus empat tes P61 dengan data tiruan. Tes mencakup antrean campuran, semua
  tertahan, semua siap, antrean kosong, prioritas urgent, urutan waktu, dan
  batas empat baris.
- Lulus 50 tes Python di salinan referensi, termasuk empat tes P61.
- Lulus empat tes P61 dari `alat-pm/`. Skrip dan tes terpasang identik dengan
  salinan referensi.
- Pembandingan langsung terhadap skrip sebelum perubahan menghasilkan kotak
  yang persis sama untuk data semua siap dan data kosong.
- Typecheck, lint, unit, dan build lulus. Unit domain mencatat 339 lulus
  dan 2 dilewati.
- Pengujian panel memakai render lokal dengan data tiruan. Proses pemantau
  yang sedang berjalan, GitHub, dan eksekusi paket antrean belum diuji.

## Tangkapan teks panel

```text
Campuran siap dan tertahan · Sebelum
┌─ AGENT QUEUE ──────────────────────────────────────────────── 4 waiting ┐
│ 1! P-UJI-D     Tertahan urgent                                   40 mnt │
│ 2! P-UJI-B     Siap urgent                                       10 mnt │
│ 3  P-UJI-C     Tertahan biasa                                    50 mnt │
│ 4  P-UJI-A     Siap biasa                                        20 mnt │
│                                                                         │
│ Nomor 1 jalan begitu ada agent kosong.                                  │
└─────────────────────────────────────────────────────────────────────────┘

Campuran siap dan tertahan · Sesudah
┌─ AGENT QUEUE ───────────────────────────────────── 2 waiting · 2 paused ┐
│ 1! P-UJI-B     Siap urgent                                       10 mnt │
│ 2  P-UJI-A     Siap biasa                                        20 mnt │
│ 3  P-UJI-D     Tertahan urgent                     tunggu aba-aba Owner │
│ 4  P-UJI-C     Tertahan biasa                      tunggu aba-aba Owner │
│                                                                         │
│ Nomor 1 jalan begitu ada agent kosong.                                  │
└─────────────────────────────────────────────────────────────────────────┘

Semua tertahan · Sebelum
┌─ AGENT QUEUE ──────────────────────────────────────────────── 2 waiting ┐
│ 1! P-UJI-D     Tertahan urgent                                   40 mnt │
│ 2  P-UJI-C     Tertahan biasa                                    50 mnt │
│                                                                         │
│ Nomor 1 jalan begitu ada agent kosong.                                  │
└─────────────────────────────────────────────────────────────────────────┘

Semua tertahan · Sesudah
┌─ AGENT QUEUE ───────────────────────────────────── 0 waiting · 2 paused ┐
│ 1  P-UJI-D     Tertahan urgent                     tunggu aba-aba Owner │
│ 2  P-UJI-C     Tertahan biasa                      tunggu aba-aba Owner │
│                                                                         │
│ Menunggu aba-aba Owner.                                                 │
└─────────────────────────────────────────────────────────────────────────┘

```
