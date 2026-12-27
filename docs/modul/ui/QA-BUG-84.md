# QA-BUG-84 · Garis fokus subkelompok

| Kriteria | Hasil | Bukti |
|---|---|---|
| Ring fokus utuh | Lolos secara kode | Offset ring berubah dari `-2px` menjadi `-4px`, dan tes memeriksa nilai CSS tersebut. |
| Tinggi subkelompok tertutup 0 px | Lulus inspeksi kode, belum terbukti browser | Tes BUG-84 sudah memeriksa desktop 1280 px dan HP 360 px, tetapi runner belum bisa dijalankan. |
| Isi tidak tumpah saat buka-tutup | Lulus inspeksi kode, belum terbukti browser | Tes tengah gerak memeriksa `overflow: hidden` pada saat menutup dan membuka. |
| Tes tengah transisi | Lulus inspeksi kode, belum terbukti browser | Helper BUG-84 menjeda `CSSTransition` pada 140 ms dan mengukur tinggi serta jarak kanan tautan. |
| Tidak memakai `overflow: visible` saat terbuka | Lulus inspeksi kode | Tidak ada aturan `overflow: visible` pada subkelompok. Asersi tengah transisi mengharuskan `hidden`. |

## Pemeriksaan lokal

- ESLint berkas berubah lulus.
- ESLint penuh lulus dengan 0 error dan 3 peringatan lama di berkas dokumentasi.
- `git diff --check` lulus.
- Tes unit langsung menghasilkan 55 lulus dan 5 gagal karena beberapa tes lama tidak dapat membuat direktori temp sandbox.
- Typecheck `apps/web` belum lulus karena error lama di modul lain, termasuk `lonceng-pengumuman.tsx`, `workspace-shell.tsx`, `filter.tsx`, dan `faceted.tsx`.
- Playwright BUG-84 belum berjalan. `pnpm` tidak tersedia, Docker tidak dapat diakses, dan sandbox menolak direktori temp yang dipakai runner.
- `turbo run test` dan `turbo run build` belum berjalan karena sandbox menolak pembuatan `.turbo/cache`.
- Tangkapan layar 360 px dan 1280 px belum dibuat karena browser E2E terhalang.
