# P174 · Stabilkan tes absen P104 yang goyah di HP (cabang `codex/p174`)

**Tujuan:** CI tidak merah secara acak oleh tes absen, supaya gabungan tugas yang sudah di-Lock tidak tertahan. Tugas teknis, tanpa perubahan perilaku aplikasi. Owner menyetujui 27 Des 2026.

## Keadaan sekarang

- CI #52019813217 (cabang P173), proyek `webkit-360`: tes `P104 · Owner mencatat masuk teman dari Beranda dan pulang dari rute lama` (`tests/p46-absen.spec.ts`, sekitar baris 533) gagal di percobaan 1 dan lulus di percobaan 2.
- Galat: `expect(potret).toBeEnabled()` (bantuan tes, sekitar baris 165). Tombol **Potret** di dialog masih nonaktif setelah 5000 ms.

## Butir

1. Cari sebab tombol Potret terlambat aktif di tes (kamera tiruan, izin, atau urutan tunggu). Tulis buktinya di DEV-P174.
2. Perbaiki di sisi tes: tunggu keadaan yang tepat. Jangan melonggarkan asersi, menaikkan batas waktu tanpa sebab, atau mengandalkan percobaan ulang.
3. Bila sebabnya cacat aplikasi (tombol memang bisa macet bagi pengguna), jangan ubah aplikasi: berhenti dan laporkan.

## Bukti

Jalankan tes itu berulang (`--repeat-each=10`, `webkit-360`) sebelum dan sesudah, catat hitungannya. Bila gagal tidak bisa dipicu di laptop, buktikan dengan penundaan buatan sementara (tidak di-commit) yang membuat versi lama gagal dan versi baru lulus.

## Wilayah berkas

`tests/p46-absen.spec.ts` atau bantuan tes yang dipakainya, `docs/modul/hrd/DEV-P174.md`, `docs/modul/hrd/QA-P174.md`. Di luar lingkup: `apps/`, `supabase/`, tes lain.

## Bacaan

`tests/p46-absen.spec.ts`, `playwright.config.ts`, `tests/local-auth.mjs`.

## Dependensi

Mulai sesudah P170 masuk `main` (P170 mengubah berkas tes yang sama).

## Cara uji Owner

Tidak ada uji layar (tugas teknis).
