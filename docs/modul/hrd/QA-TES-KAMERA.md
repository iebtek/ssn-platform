# QA TES-KAMERA · Pengujian kamera tiruan

Supabase lokal jalur 5, Playwright 1.65.1 di macOS. Semua pengujian browser dijalankan dengan `--retries=0`.

| Kriteria | Hasil | Bukti |
| --- | --- | --- |
| Tiga berkas lulus di Chromium 360 | Lulus | 41 tes dari P46, P51, dan P123 dengan `pnpm test:e2e:cepat`. |
| Tiga berkas lulus di WebKit 360 | Lulus | 35 lulus, 6 skip bawaan proyek. |
| Skenario kamera lulus minimal 10 kali di WebKit 360 | Lulus | 170 lulus dengan `--repeat-each=10 --workers=2`. P46 110, P51 50, P123 10. Masing-masing dari 17 skenario lulus 10 kali. |
| Asersi, batas waktu, dan retry/skip sesuai brief | Lulus | Baris asersi dan pengaturan tes dibandingkan dengan commit awal dan identik. Perubahan kode terbatas pada empat berkas di `tests/`. |
| Satu kamera tiruan dipakai di P46, P51, dan P123 | Lulus | Hanya `tests/kamera-tiruan.ts` yang memanggil `captureStream()`. |
| Pemeriksaan kode dan build | Lulus | `pnpm typecheck`, pemeriksaan tipe pembantu dan runner, `pnpm lint` (3 peringatan lama), `pnpm test` (486 lulus, 2 skip bawaan), dan `pnpm jalur build` di jalur 5. |

CI hosted, kamera sungguhan, dan login Google sungguhan berada di luar bukti uji lokal. Tangkapan layar P167 sudah ada dan dibuat ulang otomatis oleh tes. Berkas laporan ini memakai hasil tes karena perubahan ada pada sumber bingkai sintetis.
