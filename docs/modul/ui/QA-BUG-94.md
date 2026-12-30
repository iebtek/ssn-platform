# QA-BUG-94 · Penanda notifikasi belum dibaca

| Kriteria | Hasil | Bukti |
|---|---|---|
| Penanda mudah dibedakan pada baris belum dibaca | Belum terbukti | `p35-lonceng` timeout pada pemeriksaan akses sesi uji |
| Penanda hilang setelah dibaca | Belum terbukti | `p35-lonceng` timeout sebelum panel lonceng terbuka |
| Keadaan bertahan setelah muat ulang | Belum terbukti | `p35-lonceng` timeout sebelum panel lonceng terbuka |
| Cakupan penerima dan hitungan tetap | Belum terbukti | Regresi berhenti sebelum layar dapat dimuat |
| HP 360 dan laptop 1280 terang/gelap | Belum terbukti | Sesi uji gagal, jadi tangkapan tidak dibuat |

Pemeriksaan perubahan kode, `git diff --check`, lint berkas terkait, dan typecheck empat paket lulus. `p35-lonceng` timeout pada pemeriksaan akses sesi uji. Build produksi gagal karena lingkungan worktree tidak menemukan `next/package.json` melalui root Turbopack. Unit test penuh belum dijalankan.
