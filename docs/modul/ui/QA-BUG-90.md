# QA-BUG-90 · Label pilihan Periksa foto

| Kriteria | Hasil | Bukti |
|---|---|---|
| Nol pilihan menampilkan nama filter | Belum terbukti | Playwright berhenti pada pemeriksaan akses sebelum layar terbuka |
| Satu pilihan menampilkan label status | Belum terbukti | Playwright berhenti pada pemeriksaan akses sebelum layar terbuka |
| Banyak pilihan menampilkan jumlah | Belum terbukti | Playwright berhenti pada pemeriksaan akses sebelum layar terbuka |
| Bersihkan dan buka ulang mempertahankan perilaku | Belum terbukti | Playwright berhenti pada pemeriksaan akses sebelum layar terbuka |
| Pengecualian Inventori Stok dan Lapor Kerusakan tetap | Belum terbukti | Regresi layar tidak mencapai pemeriksaan pemakai |
| HP 360 dan laptop 1280 terang/gelap | Belum terbukti | Akses sesi uji gagal, jadi tangkapan tidak dibuat |

Pemeriksaan perubahan kode, `git diff --check`, lint berkas terkait, dan typecheck empat paket lulus. Playwright Chromium 360 gagal sebelum layar karena “Akses belum berhasil diperiksa”. Build produksi gagal karena lingkungan worktree tidak menemukan `next/package.json` melalui root Turbopack. Unit test penuh belum dijalankan.
