# TES-KAMERA · Stabilkan sisa tes kamera tiruan

**Tujuan:** menghentikan tes selfie goyah yang berulang membuat CI `main` merah (run 52317183501, p51 WebKit 360).

## Bacaan
`tests/p46-absen.spec.ts` (perbaikan yang sudah terbukti, commit 71d1c014: `captureStream` dengan laju bingkai eksplisit dan lukis ulang berkala).

## Lingkup
Terapkan pola yang sama pada kamera tiruan di `tests/p51-freelance.spec.ts` dan `tests/p123-segmen-terpilih.spec.ts`. Hanya berkas tes; jangan ubah aplikasi, asersi, batas waktu, atau menambah retry/skip.

## Lulus bila
Kedua berkas lulus berulang (WebKit 360 minimal 10 kali untuk tes kamera), Chromium 360 lulus, `pnpm lint` dan `typecheck` lulus.

## Tambahan (run 52317183501 percobaan 2)
`tests/p46-absen.spec.ts:461` (WebKit 360) masih gagal "Video kamera tiruan mulai memutar bingkai" walau sudah memakai laju bingkai eksplisit. Jadi pola 71d1c014 belum cukup: cari akarnya dulu (mis. video belum `play()` sesudah dipasang ulang untuk foto kedua), jangan sekadar menyalin pola, dan sertakan p46 dalam uji berulang.

## Tambahan (audit CI 29 Des)
Satukan kamera tiruan menjadi satu pembantu bersama di `tests/` dan pakai di semua tes kamera (p46, p51, p123). Lihat `docs/tech-debt-ci.md` UT-4.
