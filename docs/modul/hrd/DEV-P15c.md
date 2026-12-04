# DEV P15c — Persiapan modul Edge

Integrasi P14b dan P15b membuat runtime lokal membaca dua fungsi sekaligus. Import `dokumen-sinkron` gagal karena modul domain sebelumnya baru disalin saat deploy Staging.

Lokal, CI, Staging, dan Prod kini memakai `scripts/supabase/siapkan-fungsi.mjs`. Sumber `nota.ts`, `blok-docs.ts`, dan `komunikasi.ts` tetap di `packages/domain/src`. Skrip mengambil ulang berkas tersebut setiap kali menyiapkan direktori fungsi. Lokal menulis ke workdir sementara jalur Supabase. Workflow menulis ke checkout dan hasil salinan diabaikan Git.

Dalam mode contoh lokal, Playwright menunggu respons kesiapan dari kedua fungsi. CI memakai Edge sungguhan untuk skenario Dokumen. Workflow Staging dan Prod menyiapkan dan men-deploy kedua fungsi dengan pengaturan autentikasi yang sama per fungsi. Pengaturan mode contoh yang dikelola workflow hanya berlaku di Staging. Pengaman target dan jadwal workflow tetap berlaku.
