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
