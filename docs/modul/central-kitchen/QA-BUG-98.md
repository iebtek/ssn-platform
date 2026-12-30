# QA-BUG-98 · Label Tanpa nota pada Faktur CK

| Kriteria | Hasil | Bukti |
|---|---|---|
| Hanya satu label Tanpa nota | Belum terbukti | Regresi P14z belum mencapai layar karena sesi akses lokal gagal |
| Status sejajar judul di laptop dan HP | Belum terbukti | Playwright belum bisa memuat layar Faktur CK |
| Keadaan dengan nota dan status lain tetap benar | Belum terbukti | Regresi Faktur CK belum berjalan |
| Peran yang berhak tetap benar | Belum terbukti | Sesi uji lokal gagal pada pemeriksaan akses |
| Tema terang/gelap bila berlaku | Belum terbukti | Tangkapan tidak dibuat karena layar belum termuat |

Pemeriksaan perubahan kode, `git diff --check`, lint berkas terkait, dan typecheck empat paket lulus. Build produksi gagal karena lingkungan worktree tidak menemukan `next/package.json` melalui root Turbopack. Regresi P14z dan unit test penuh belum dijalankan.
