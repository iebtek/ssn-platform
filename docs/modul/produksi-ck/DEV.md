# DEV P0b — Tiga template Central Kitchen

Galeri di `/gaya/` membuka A, B, atau C. Di tiap opsi, rute awal menampilkan Beranda CK. Akhiran `stok/` dan `faktur/` membuka dua layar lainnya. Ketiganya memakai satu berkas data fiktif dan diekspor menjadi HTML statis.

Owner memilih Beranda khusus pratinjau. Keputusan tentang Beranda aplikasi asli menunggu P1. Untuk Daftar Stok, Owner memilih dua belas kolom menurut keputusan 146. Simulasi Faktur Pembelian memakai alur tanpa Purchase Order, sehingga barang dapat ditambah dan dihapus.

## Sumber yang disalin

| Opsi | Revisi sumber | Lisensi yang disimpan |
| --- | --- | --- |
| A · Shadcn Admin | [satnaing/shadcn-admin pada a156d9b90519348c4d71f0f0e6fcea179c49a43f](https://github.com/satnaing/shadcn-admin/tree/a156d9b90519348c4d71f0f0e6fcea179c49a43f) | [MIT A](../../../apps/web/app/gaya/a/LICENSE.txt) |
| B · Next Shadcn Dashboard Starter | [Kiranism/next-shadcn-dashboard-starter pada 89f4e257650905a3a206f8449757f981bb811306](https://github.com/Kiranism/next-shadcn-dashboard-starter/tree/89f4e257650905a3a206f8449757f981bb811306) | [MIT B](../../../apps/web/app/gaya/b/LICENSE.txt) |
| C · Dashboard dan Tasks | [shadcn-ui/ui pada 0e5b2e621a9ee4cf6a604bbe6c5c0d5b70561eb4](https://github.com/shadcn-ui/ui/tree/0e5b2e621a9ee4cf6a604bbe6c5c0d5b70561eb4) | [MIT C](../../../apps/web/app/gaya/c/LICENSE.txt) |

Semua jalur sumber di bawah relatif terhadap repositori pada revisi di atas.

| Opsi dan layar | Berkas sumber utama | Pola yang dibawa |
| --- | --- | --- |
| A · Navigasi | `src/components/layout/{authenticated-layout,app-sidebar,header,top-nav,team-switcher,nav-user}.tsx`, `src/components/search.tsx` | Sidebar inset, tombol ringkas, panel HP, navigasi atas di Beranda, pencarian menu. |
| A · Beranda | `src/features/dashboard/index.tsx`, `src/features/dashboard/components/{overview,recent-sales}.tsx` | Empat kartu, grafik batang, faktur terakhir dengan inisial supplier. |
| A · Stok | `src/features/tasks/index.tsx`, `src/features/tasks/components/tasks-table.tsx`, `src/components/data-table/{toolbar,faceted-filter,view-options,pagination}.tsx` | Pencarian, filter kotak centang, tombol Kolom, tabel berbingkai, nomor halaman di laptop. |
| A · Faktur | `src/features/settings/profile/{index,profile-form}.tsx`, `src/features/settings/components/content-section.tsx` | Judul, keterangan, pemisah, form satu kolom dengan baris berulang dan tombol tambah. |
| B · Navigasi | `src/app/dashboard/layout.tsx`, `src/components/layout/{app-sidebar,header,page-container}.tsx`, `src/components/search-input.tsx` | Bilah ikon ringkas saat masuk, jejak halaman, area konten yang dapat digulir, panel HP. |
| B · Beranda | `src/app/dashboard/overview/layout.tsx`, `src/features/overview/components/{area-graph,recent-sales,bar-graph,pie-graph}.tsx` | Tema bawaan Vercel, empat kartu, grafik area bertitik, daftar faktur, grafik batang dan lingkaran. |
| B · Stok | `src/app/dashboard/product/page.tsx`, `src/features/products/components/product-tables/index.tsx`, `src/components/data-table/{data-table,data-table-toolbar,data-table-view-options,data-table-faceted-filter}.tsx` | Kepala tabel berarsir, panel pilihan dengan pencarian, kolom Aksi beku di kanan. |
| B · Faktur | `src/features/products/components/product-form.tsx`, `src/components/ui/{card,field,input,select,button}.tsx` | Kartu form terpusat, dua kolom pada laptop, satu kolom di HP, aksi di kanan bawah. |
| C · Navigasi | `apps/v4/registry/new-york-v4/blocks/dashboard-01/page.tsx` dan `components/{app-sidebar,nav-main,nav-user,site-header}.tsx` di blok yang sama | Sidebar selebar 72 satuan tema, aksi cepat membuat faktur, header tipis, menu keluar-masuk layar di HP. |
| C · Beranda | `apps/v4/registry/new-york-v4/blocks/dashboard-01/page.tsx` dan `components/{section-cards,chart-area-interactive,data-table}.tsx` | Kartu mengikuti lebar kontainer, grafik area selebar konten dengan pilihan periode, tabel faktur ringkas. |
| C · Stok | `apps/v4/app/(app)/examples/tasks/page.tsx` dan `components/{data-table,data-table-toolbar,data-table-faceted-filter,data-table-view-options,data-table-pagination,data-table-row-actions}.tsx` | Kepala Tasks, pencarian dan filter, tombol aksi di toolbar, pemilihan kolom, tabel dan pagination. |
| C · Faktur | `apps/v4/registry/new-york-v4/examples/field-demo.tsx` dan `apps/v4/registry/new-york-v4/ui/{field,input,select,button,alert-dialog}.tsx` | Form sempit, kelompok isian dengan legenda dan pemisah, kolom jumlah/satuan dan harga/subtotal, dialog final. |

## Daftar Stok di HP

Ukuran berikut diukur dari halaman hasil build pada lebar layar 360 px. Chromium dan WebKit memberi angka yang sama. Ukuran dalam tabel adalah hasil pengukuran konten dengan font asli masing-masing template.

| Opsi | Lebar area gulir | Lebar isi tabel | Cara mencapai Aksi |
| --- | ---: | ---: | --- |
| A | 326 px | 898 px | Geser isi tabel ke kanan. Pada posisi paling kanan, tepi Aksi berada di 343 px. Toolbar dan judul tetap di tempat. |
| B | 326 px | 885 px | Aksi langsung terlihat. Sel terakhir mengikuti tepi kanan area gulir pada 343 px, termasuk selama kolom lain digeser. |
| C | 326 px | 885 px | Tabel Tasks bisa digeser mendatar sampai Aksi terlihat pada 343 px. Versi resmi Tasks mengganti tabel HP dengan gambar. Pratinjau menjalankan tabel interaktif di HP. |

Ketiga halaman memiliki lebar dokumen 360 px. Urutan bawaan adalah Nama Barang, Jenis, Kategori, Satuan, Min, Awal, Masuk, Keluar, Selisih Opname, Akhir, Status, Aksi. Panel **Kolom** disediakan pada ketiga template. Menyalakan rincian menampilkan kepala dua tingkat. Di fase 1, grup Masuk berisi Faktur, Keluar berisi Terbuang, dan Selisih Opname berisi Selisih Hitung serta Telat Input. Akhir dihitung dari Awal + Masuk − Keluar + Selisih Opname. [Rumus dan tes](../../../packages/domain/src/format.test.ts)

## Adaptasi untuk P0b

- Teks memakai bahasa Indonesia, peran Inventory, nama barang dan supplier contoh. Statistik, stok, dan pembelian 30 hari dipasok oleh [data bersama](../../../apps/web/app/gaya/demo-data.ts). Subtotal, angka, Rupiah, dan saldo memakai `packages/domain`.
- Sidebar serta pencarian hanya mengarah ke tiga layar CK dan galeri. A memakai `next/link`. Di B, data lokal menggantikan sesi Clerk, API produk, dan pengambilan data di server. Tampilan default B dimulai dengan bilah ikon seperti sesi baru template. Semua opsi memakai tema terang.
- Font Inter (A) dan Geist (B/C) dikemas lokal. Token terang berasal dari `src/styles/theme.css` (A), `src/styles/themes/vercel.css` (B), dan `apps/v4/app/globals.css` (C). Efek warna pada kartu dan grafik B/C mengikuti sumber. Perbedaan kontras ditemukan pada dua tautan Ringkasan A. Keduanya kini memakai warna teks utama milik template.
- Tombol aksi di halaman mengarah ke form faktur. Kartu dan grafik memakai satuan CK. Chip pada kartu B/C menyatakan isi atau status data. Angka tren persentase pada template memerlukan data periode pembanding yang belum tersedia. Grafik C menawarkan periode 7, 14, dan 30 hari dari data contoh.
- Toolbar dan tombol halaman dapat berpindah baris pada 360 px. Kolom tetap dapat dibuka dari HP. Field tanggal mengikuti lebar ruang. Aturan jumlah, harga, total, status draf/final serta penguncian setelah final sama pada tiga form. Memuat ulang form mengembalikan contoh.
- Data tabel diolah dalam memori browser sesuai lingkup pratinjau. Pencarian, filter beberapa pilihan, pengurutan nama, halaman berikut/sebelumnya, rincian kolom, dan menu Aksi berfungsi. Aksi **Lihat stok** merangkum hasil akhir baris di dialog.
- Komponen shadcn generik dipakai melalui `packages/ui`. Kartu dan komponen Base UI khusus B, tata halaman, dan grafik khas template berada di folder opsi. P1 menunggu keputusan Owner tentang template pemenang.

## Alat dan paket

| Komponen | Versi | Kegunaan |
| --- | --- | --- |
| Node.js, pnpm, Next.js, React, Tailwind CSS | 26.13.1, 12.23.0, 16.4.6, 19.3.1, 4.3.5 | Ekspor statis dan komponen template. |
| Base UI React dan utilitas | 1.9.0, 0.5.0 | Kontrol, popover, select dan panel Kolom dari B. |
| Tabler Icons React, cmdk | 3.49.0, 1.1.1 | Ikon dari B/C dan daftar pilihan yang bisa dicari dengan keyboard. |
| Recharts, class-variance-authority | 3.11.1, 0.7.1 | Impor langsung untuk grafik dan variasi komponen hasil salinan. Versi mengikuti paket UI yang sudah ada. |
| Playwright, axe untuk Playwright, Vitest | 1.65.1, 4.14.1, 5.1.2 | Chromium/WebKit, kontras teks, dan tes aturan bisnis. |

<details>
<summary>Arsip P0 sebelum penggantian tampilan</summary>

# DEV P0 — Fondasi dan Opsi Gaya

## Struktur

| Jalur | Isi |
|---|---|
| `apps/web` | Next.js App Router. Halaman `/gaya/` memakai data fiktif dan diekspor ke `apps/web/out/gaya/index.html`. |
| `packages/ui` | Komponen shadcn/ui, grafik Tremor Raw, dan token CSS untuk warna, font, radius, bayangan, serta kepadatan. |
| `packages/domain` | Format angka dan Rupiah, pembacaan angka Indonesia, serta hitungan subtotal contoh dengan tes unit. |
| `packages/db` | Pembuat klien Supabase untuk browser. Tipe skema `public` dihasilkan dari Supabase lokal dengan `pnpm db:types`. |
| `supabase` | Konfigurasi CLI untuk stack Docker `ssn-platform-local`. PostgreSQL 17, port database 54322 dan Studio 54323. |
| `tests` dan `.github/workflows` | Playwright, pemeriksaan kontras, dan CI pada push serta pull request. |
| `wrangler.jsonc` | Konfigurasi untuk menyajikan `apps/web/out` sebagai aset statis Cloudflare. Penyambungan akun dilakukan Owner. |

## Versi

| Alat | Versi |
|---|---|
| Node.js lokal, pnpm, Turborepo | 26.13.1, 12.23.0, 2.11.13 |
| Next.js, React, Tailwind CSS | 16.4.6, 19.3.1, 4.3.5 |
| TypeScript, ESLint, Vitest | 7.0.2, 10.15.0, 5.1.2 |
| API kompatibilitas TypeScript untuk pemeriksa kode | `@typescript/typescript6` 6.0.2 |
| Supabase CLI, JS SDK, Docker Engine | 3.4.0, 2.119.2, 29.9.3 |
| PostgreSQL lokal | Image Supabase `17.12.0.002` |
| Playwright, axe | 1.65.1, 4.14.1 |
| shadcn/ui, Tremor | Sumber komponen registry New York dan Tremor Raw, diadaptasi di paket UI. |

## Keputusan

- Tombol A/B/C mengganti token pada layar yang sedang dibuka. Isi, urutan, kontrol, dan status isian tetap sama saat tema diganti. A memakai Geist, B memakai DM Sans dan judul Georgia, C memakai Inter dengan angka monospace pada tabel dan ringkasan.
- Daftar Stok memakai kartu di HP supaya nama bahan, status, stok, dan harga bisa dibaca tanpa geser mendatar. Di laptop, tabel memudahkan perbandingan enam kolom. Enam bahan per halaman dipakai untuk memperlihatkan paging pada data contoh.
- Di HP, ketiga menu tersedia di bagian atas. Di laptop, menu berada di samping. Ukuran isian tanggal mengikuti lebar ruang yang tersedia.
- Simpan draf dan final mengubah status dalam sesi pratinjau. Final meminta konfirmasi dan mengunci isian sesi itu. Memuat ulang halaman mengembalikan data contoh. P0 belum memiliki tabel transaksi CK.
- Fontsource menyimpan font di hasil build. Lucide menyediakan ikon. Komponen shadcn/ui memakai Radix, CVA, clsx, dan tailwind-merge. Recharts dan react-is menjalankan grafik Tremor Raw. Playwright dan axe memeriksa alur dan kontras, sedangkan Serve menyajikan hasil ekspor untuk uji lokal. Paket CLI Supabase dipatok agar cara menjalankan database lokal konsisten.
- Cache Turborepo ditempatkan di worktree yang sedang dipakai supaya setiap cabang bisa diperiksa dari folder kerjanya sendiri. TypeScript 7 dipakai untuk pengecekan tipe lewat perintah `tsc`, sementara pustaka yang memerlukan API compiler memakai lapisan TypeScript 6. [Catatan rilis TypeScript](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/), [konfigurasi cache Turborepo](https://turborepo.dev/docs/reference/configuration#cachedir)
- Paket aturan ESLint bawaan Next.js masih mencantumkan ESLint 9 untuk tiga plugin pendukung. `pnpm lint` dengan ESLint 10 berjalan bersih pada versi yang dipatok di lockfile.

## Alternatif lanjutan

D · Pusat Kendali membuka pratinjau dengan navigasi biru malam, kepala layar bergradasi, dan nilai stok sebagai angka utama. E · Buku Stok memakai kertas krem, judul dan angka serif, garis ganda, serta baris stok berselang warna. Keduanya memakai komponen dan data yang sama dengan tiga pilihan awal. Di HP pengalih menampilkan lima huruf dan nama tema aktif.

## Contoh Daftar Stok dengan shadcn/ui

Halaman `/gaya/stok/` memakai susunan blok resmi `sidebar-07`. Komponen Sidebar, Sheet (panel menu HP), dan Tooltip (nama menu saat diringkas) diadaptasi dari kode sumber shadcn/ui New York di `packages/ui`. Paket UI memakai Lucide versi yang sudah dipakai aplikasi untuk ikon bawaan ketiga komponen. [Blok sidebar resmi](https://ui.shadcn.com/blocks/sidebar#sidebar-07) · [Kode sidebar New York](https://ui.shadcn.com/r/styles/new-york/sidebar.json)

Susunan pencarian, filter ringkas, dan tabel mengikuti contoh Tasks. Daftar menampilkan kode bahan, mengutamakan bahan di bawah minimum, dan memuat sepuluh bahan per halaman. Di HP tiap baris menampilkan stok dan harga per satuan tanpa perlu menggeser layar ke samping. Pencarian dan filter tetap terisi setelah pengguna membuka faktur lalu kembali. Lima opsi awal tersedia lewat menu **Bandingkan gaya**. [Contoh Tasks](https://ui.shadcn.com/examples/tasks)

</details>
