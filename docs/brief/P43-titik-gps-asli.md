# P43 — Pasang titik GPS asli outlet dan CK

**Tujuan:** CheckPoint Logistik (P38) di Staging dan Prod masih memakai titik simulasi, sehingga semua CheckPoint asli akan terbaca "luar radius". Owner sudah memberi titik asli (10 Des, jawaban 42 A, 43 A).

## Lingkup
- Satu migrasi baru yang memperbarui `hrd.titik_logistik` untuk 6 baris (00–05) memakai angka di `docs/modul/hrd/titik-lokasi.md`, radius 100 m semua. Pakai `update … where outlet_id = …` (atau upsert) supaya aman dijalankan di Staging dan Prod.
- Nomor migrasi **wajib** sesudah migrasi terakhir di `origin/main` (saat ini `20261210004700`), sesuai `docs/brief/P35-P38-aturan-bersama.md`.
- Sesuaikan tes yang bergantung pada titik simulasi (pgTAP `p38_checkpoint.test.sql`, Playwright P38/P42) supaya tetap lulus: tes boleh memasang titiknya sendiri di fixture, jangan mengandalkan titik simulasi lama.
- Tanpa perubahan `apps/` dan tanpa perubahan aturan CheckPoint.

## Kriteria selesai
- Setelah migrasi, `select * from hrd.titik_logistik order by outlet_id` berisi 6 titik asli, radius 100.
- Tes pgTAP baru: titik Loceret asli dalam radius → bukan "Perlu dicek" karena lokasi; 500 m dari titik → luar radius.
- Typecheck, lint, tes SQL, tes P38/P42 lulus.
- `docs/modul/hrd/DEV-P43.md` dan `QA-P43.md`.

## Cara uji
`supabase db reset` lalu jalankan tes SQL dan Playwright P38/P42 di tiga profil.
