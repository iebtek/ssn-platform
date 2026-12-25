# P153 · Judul kolom Aksi dan stepper berwarna (cabang `codex/p153`)

**Tujuan:** aplikasi sesuai dua keputusan Owner 25 Des 2026 yang sudah tercermin di Design Hub. **LOCK P153**, sampai Staging. Hanya tampilan.

## Butir (satu commit per butir)
1. **(1 A)** Judul kolom **Aksi** di tabel dalam kartu ringkasan selalu terlihat, laptop dan HP (`apps/web/app/central-kitchen/_bersama/kartu-ringkas-bertab.tsx`, sekarang `sr-only` kecuali `namaSebaris`). Cek semua pemakai `TabelKartuRingkas`; lebar HP 360 tidak boleh rusak.
2. **(4 A)** Stepper bersama (`apps/web/app/_hrd/absensi/stepper.tsx`, warna di `apps/web/app/_kerangka/warna-langkah.ts`): garis sesudah langkah selesai berwarna hijau (success), keterangan **Selesai** hijau tebal, **Sekarang** warna peringatan tebal; **Belum** tetap abu. Laptop (garis mendatar) dan HP (garis tegak). Cek semua stepper lain yang memakai `warnaLangkah` dan samakan.

Acuan: `docs/panduan/referensi-kartu/desain-kartu-ringkasan.html`, `docs/panduan/design-system/ds.css` (aturan `.stp`). Sesudah diterapkan, hapus kalimat "belum diterapkan di aplikasi" di `docs/panduan/design-system/index.html`.

## Cara uji Owner
Buka kartu ringkasan (mis. PO belum difakturkan) di HP dan laptop: ada judul Aksi. Buka alur bertahap (mis. Absenkan teman): garis dan keterangan berwarna.

## Selesai bila
typecheck, lint, tes unit, build, tes browser terkait 360 dan 1280 lulus; tangkapan di `docs/modul/ui/qa-screenshot/p153/`; DEV/QA-P153 di `docs/modul/ui/`; cabang di-push.
