# DEV-P166 · Revisi tampilan hasil cek Staging

## Perubahan

- Butir 1 mengembalikan pemilih workspace ke acuan Owner sebelum P165, yaitu trigger 48px dan ikon 30px saat terbuka. Keadaan ciut 36px diukur terpisah. Latar putih bergaris dan ikon aksen tetap dipakai. Contoh yang ditiru adalah `tests/p165-menu-samping.spec.ts` dan mockup acuan.
- Butir 2 memberi jarak atas kartu Aturan dan Alur pada breakpoint laptop agar tepinya sejajar dengan kotak pilihan Jenis. Kartu yang sama dipakai pada halaman lama sehingga ikut menerima aturan ini.
- Butir 3 menyamakan panel bersama dari `packages/ui`, `popover`, `select`, `Faceted`, dan input pencarian. Popover dan Select memakai sudut 10px, border tema, bayangan lembut, animasi masuk 120ms, serta penghormatan reduced motion. Menu Buat pengajuan mempertahankan animasi mockup 140ms dan diberi sudut 12px agar tes lama tetap lulus. Lebar filter Jenis bersama menjadi 208px dan menu Kolom menjadi 176px.

## Berkas yang disentuh

`apps/web/app/gaya/navigation.tsx`, `apps/web/app/globals.css`, `apps/web/app/gaya/b/_ui/{popover,select,faceted,input-group}.tsx`, `packages/ui/src/components/dropdown-menu.tsx`, `apps/web/app/outlet/pengajuan-saya/{formulir,page}.tsx`, dan `tests/p166-revisi-tampilan.spec.ts`.

## Commit

- `de719131` butir 1
- `e21bfffd` butir 2
- `97e8162b` butir 3 awal, lalu koreksi CI `44a18281`, dokumentasi `b65efc51`, dan koreksi ini.

## Sisa untuk PM

Tidak ada pemakai bersama yang sengaja dikecualikan. Tangkapan berdampingan mockup dibuat oleh tes bila dijalankan dengan bukti P166. Tes browser belum berjalan karena Supabase lokal jalur 1 belum aktif pada sesi ini.
