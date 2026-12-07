# P17c: CI lewat batas waktu 35 menit di runner laptop

> Dibuat PM 7 Des 2026 (perbaikan CI, wewenang PM). Cabang `codex/p17c` dari `origin/main`. Tidak menyentuh `apps/`.

**Bukti:** CI `main` `47766202749` (`bfd5db8`) dibatalkan di langkah uji browser karena melewati 35 menit. Uji browser CI `47697774289` memakan 36,3 menit. `CI_LIMPAH=on` sejak 7 Des.

**Diminta:** ukur dari log di mana waktu habis (antrean, beban laptop, jumlah worker, tes terlama, jumlah kasus yang bertambah sejak P14c), lalu buat CI selesai dengan cadangan waktu yang wajar tanpa membuang pemeriksaan atau melemahkan tes. Periksa juga apakah `pilih-runner` benar membaca menit dan memilih runner saat `CI_LIMPAH=on`. Biaya tetap Rp0: jangan melewati batas 1.500 menit GitHub per bulan.

**Selesai bila:** penyebab dan angka sebelum/sesudah tercatat di `docs/modul/platform/DEV-P17c.md`, perubahan di-push.
