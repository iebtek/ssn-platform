# DEV-P166 · Revisi tampilan hasil cek Staging

## Perubahan

- Butir 1 mengembalikan tinggi, ukuran ikon, ukuran huruf, dan panah pemilih workspace ke ukuran sebelum P165. Latar putih bergaris dan ikon aksen tetap dipakai. Contoh yang ditiru adalah `tests/p165-menu-samping.spec.ts`.
- Butir 2 memberi jarak atas kartu Aturan dan Alur pada breakpoint laptop agar tepinya sejajar dengan kotak pilihan Jenis. Kartu yang sama dipakai pada halaman lama sehingga ikut menerima aturan ini.
- Butir 3 menyamakan panel bersama dari `packages/ui`, `popover`, `select`, `Faceted`, dan input pencarian. Popover dan Select memakai sudut 10px, border tema, bayangan lembut, animasi masuk 120ms, serta penghormatan reduced motion. Menu Buat pengajuan mempertahankan animasi mockup 140ms dan diberi sudut 12px agar tes lama tetap lulus.

## Berkas yang disentuh

`apps/web/app/gaya/navigation.tsx`, `apps/web/app/globals.css`, `apps/web/app/gaya/b/_ui/{popover,select,faceted,input-group}.tsx`, `packages/ui/src/components/dropdown-menu.tsx`, `apps/web/app/outlet/pengajuan-saya/{formulir,page}.tsx`, dan `tests/p166-revisi-tampilan.spec.ts`.

## Commit

- `de719131` butir 1
- `e21bfffd` butir 2
- `7a32fe11` butir 3, termasuk tes browser dan laporan QA.

## Sisa untuk PM

Tidak ada pemakai bersama yang sengaja dikecualikan. Tangkapan berdampingan mockup dibuat oleh tes bila dijalankan dengan bukti P166. Tes browser belum berjalan karena Supabase lokal jalur 1 belum aktif pada sesi ini.
