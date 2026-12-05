# QA P15c — Persiapan modul Edge

- Typecheck, lint, dan build lulus.
- `pnpm jalur test` menunggu respons kedua fungsi. Pada jalur 2, spes Nota P14b dan skenario Dokumen P15b memanggil Edge nyata dalam mode contoh dan lulus di Chromium 360/1280 serta WebKit 360 dengan satu worker.
- Salinan modul di direktori fungsi sementara identik dengan sumber domain. Sintaks shell serta urutan persiapan dan perintah deploy Staging dan Prod diperiksa secara lokal.
- Skenario Nota tanpa penyedia dilewati sesuai konfigurasi mode contoh. Deploy Staging/Prod dan suite Playwright penuh tidak dijalankan dari worktree.
