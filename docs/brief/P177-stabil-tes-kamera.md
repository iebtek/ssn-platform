# P177 · Stabilkan tes kamera tiruan P123 dan P51 (cabang `codex/p177`)

**Tujuan:** CI `main` tidak merah acak oleh tes kamera, supaya antrean gabung tidak tertahan. Tugas teknis tanpa perubahan aplikasi. Owner menyetujui 27 Des 2026.

## Keadaan sekarang
- CI `main` #52054385881 percobaan 1: `tests/p123-segmen-terpilih.spec.ts` (sekitar baris 453, WebKit 360) gagal karena tombol Potret tetap nonaktif.
- P174 sudah membereskan sebab serupa di `tests/p46-absen.spec.ts` (bingkai kamera tiruan memakai `requestAnimationFrame`, yang ditunda browser). `p51-freelance.spec.ts` masih memakai pola itu.

## Butir
1. Samakan kamera tiruan P123 dan P51 dengan perbaikan P174 bila sebabnya sama; buktikan di DEV.
2. Jangan longgarkan asersi, menaikkan batas waktu tanpa sebab, atau mengandalkan percobaan ulang. Bila sebabnya cacat aplikasi, berhenti dan laporkan.

## Bukti
Tes terkait `--repeat-each=10` di WebKit 360 sebelum dan sesudah, catat hitungannya.

## Wilayah berkas
Dua berkas tes itu, `docs/modul/hrd/{DEV,QA}-P177.md`. Di luar: `apps/`, `supabase/`.

## Bacaan
Dua berkas tes itu, `tests/p46-absen.spec.ts` (bagian `tiruanHP`), `docs/modul/hrd/DEV-P174.md`.

## Cara uji Owner
Tidak ada (tugas teknis).
