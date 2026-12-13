# BUG-41 · Hak aplikasi Owner dan audit batas identitas

Locked 14 Des 2026 · [P88 — Alur 3](../P88-revisi-uji-alur3.md).

**Cara melihat:** Bandingkan menu, tautan, daftar, aksi tunggal/massal dan server Owner vs HRD untuk hari absen, Freelance, tunjangan dan koreksi alpa.

**Hasil diminta:** Perbaiki penghalang peran pada aksi pengelolaan dalam P88. Audit alur Crew, Logistik, Maintenance dan pengambilan CK; jangan melewati syarat identitas/pembuat atau memperluas kewenangan infrastruktur.

**Acuan:** `apps/web/app/gaya/workspaces.ts:127`, `apps/web/app/head-office/rekap-absen/page.tsx:47`, `apps/web/app/head-office/freelance/page.tsx:162`, `apps/web/app/head-office/tunjangan-penyesuaian/page.tsx:66`, `apps/web/app/head-office/seblak-berkah/page.tsx:110`.

## Keputusan Owner 14 Desember 2026

Owner menjawab **1 A**. Owner boleh memutus hari absen di Rekap, memutus shift dan mengisi jam pulang Freelance, serta menyimpan Tunjangan/Penyesuaian. Ketiga aksi memakai syarat yang berlaku bagi HRD, termasuk kunci periode jika berlaku, dan mencatat akun pelaku yang masuk. Persetujuan mencakup kode aplikasi, migrasi, dan uji sintetis Supabase lokal di cabang P88.

## Tangkapan

Temuan dari aturan akses dan audit kode, tanpa gambar khusus.
