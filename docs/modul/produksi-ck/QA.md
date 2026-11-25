# QA P0 — Kerangka dan Opsi Gaya

Pengujian memakai hasil ekspor statis dan data fiktif. Tampilan diperiksa pada lebar 360 px dan 1280 px.

| Kriteria brief | Hasil dan bukti |
|---|---|
| Instalasi dan pemeriksaan dari folder bersih | **Lolos.** Dari salinan sumber tanpa dependensi dan cache build, jalankan `pnpm install --frozen-lockfile`, `pnpm typecheck`, `pnpm lint`, `pnpm test`, dan `pnpm build`. Empat paket lolos pemeriksaan tipe dan lima tes unit lulus. |
| Supabase berjalan di Docker lokal | **Lolos.** `supabase start` keluar dengan kode 0 pada CLI 3.4.0 dan Docker 29.9.3. Kontainer Postgres 17.12 dan Studio sehat. Studio memberi respons HTTP 200 setelah pengalihan. Tipe skema `public` dibuat dari database lokal. |
| Hasil build statis dan dapat dibuka | **Lolos.** Next.js menandai `/gaya` sebagai statis, menghasilkan `apps/web/out/gaya/index.html`, dan Playwright membuka `/gaya` lewat server berkas dengan HTTP 200. |
| A–E bisa diganti tanpa memuat ulang dan tiap gaya punya tiga layar | **Lolos.** Playwright membuka 15 kombinasi dan memeriksa waktu awal navigasi tetap sama. Pergantian tema mempertahankan draf yang sedang dibuka. |
| Tanpa luapan mendatar di 360 px dan ada tangkapan di 360 dan 1280 px | **Lolos.** Lebar dokumen sama dengan lebar layar di seluruh kombinasi, termasuk saat dialog final dibuka. Ada 30 PNG. Rincian di bawah. |
| GitHub Actions hijau di `codex/p0` | **Lolos.** Workflow `CI` menyelesaikan instalasi, typecheck, lint, unit test, build, dan Playwright pada commit implementasi `8063bc8`. [Bukti GitHub Actions](https://github.com/iebtek/ssn-platform/actions/runs/45687079110) |
| Repo bebas kunci, email, dan data pribadi | **Lolos untuk perubahan P0.** Pemindaian berkas teks baru dan berubah tidak menemukan alamat email atau pola literal kunci. `.env.example` berisi nama variabel dengan nilai kosong. Data di layar fiktif. |
| Laporan DEV dan QA | **Lolos.** Versi, struktur, dan keputusan tercatat di [DEV.md](DEV.md). Bukti uji dan batasnya tercatat di halaman ini. |

Playwright lulus di Chromium 360 px, Chromium 1280 px, dan WebKit 360 px. Uji mencakup pencarian dan filter kategori, halaman berikutnya, hasil kosong, tambah/hapus barang, hitungan subtotal dan total, simpan draf, penolakan jumlah nol, batal konfirmasi, simpan final, dan pembuatan faktur contoh baru. Pemeriksaan axe tidak menemukan pelanggaran kontras teks pada ketiga layar di setiap tema dan dialog contoh yang diuji.

`pnpm peers check` melaporkan tiga plugin bawaan Next.js yang metadata dukungannya masih mencantumkan ESLint 9. `pnpm lint` dengan ESLint 10 lulus di laptop dan GitHub Actions.

## Tangkapan layar Chromium

| Tema | 360 px | 1280 px |
|---|---|---|
| A · Bersih Netral | [Beranda](qa-screenshot/p0/a-360-beranda.png), [Stok](qa-screenshot/p0/a-360-stok.png), [Faktur](qa-screenshot/p0/a-360-faktur.png) | [Beranda](qa-screenshot/p0/a-1280-beranda.png), [Stok](qa-screenshot/p0/a-1280-stok.png), [Faktur](qa-screenshot/p0/a-1280-faktur.png) |
| B · Hangat | [Beranda](qa-screenshot/p0/b-360-beranda.png), [Stok](qa-screenshot/p0/b-360-stok.png), [Faktur](qa-screenshot/p0/b-360-faktur.png) | [Beranda](qa-screenshot/p0/b-1280-beranda.png), [Stok](qa-screenshot/p0/b-1280-stok.png), [Faktur](qa-screenshot/p0/b-1280-faktur.png) |
| C · Padat Data | [Beranda](qa-screenshot/p0/c-360-beranda.png), [Stok](qa-screenshot/p0/c-360-stok.png), [Faktur](qa-screenshot/p0/c-360-faktur.png) | [Beranda](qa-screenshot/p0/c-1280-beranda.png), [Stok](qa-screenshot/p0/c-1280-stok.png), [Faktur](qa-screenshot/p0/c-1280-faktur.png) |
| D · Pusat Kendali | [Beranda](qa-screenshot/p0/d-360-beranda.png), [Stok](qa-screenshot/p0/d-360-stok.png), [Faktur](qa-screenshot/p0/d-360-faktur.png) | [Beranda](qa-screenshot/p0/d-1280-beranda.png), [Stok](qa-screenshot/p0/d-1280-stok.png), [Faktur](qa-screenshot/p0/d-1280-faktur.png) |
| E · Buku Stok | [Beranda](qa-screenshot/p0/e-360-beranda.png), [Stok](qa-screenshot/p0/e-360-stok.png), [Faktur](qa-screenshot/p0/e-360-faktur.png) | [Beranda](qa-screenshot/p0/e-1280-beranda.png), [Stok](qa-screenshot/p0/e-1280-stok.png), [Faktur](qa-screenshot/p0/e-1280-faktur.png) |

## Belum diuji

- iPhone fisik, interaksi dengan keyboard asli perangkat, dan kecepatan melalui jaringan seluler. WebKit Playwright berjalan di laptop.
- Link Staging Cloudflare menunggu penyambungan oleh Owner.
- Login Google dan transaksi terhadap database CK masuk fase berikutnya.

## Daftar Stok dengan pengelompokan status

Typecheck, lint, lima tes unit, dan build statis lulus. Enam pemeriksaan Playwright lulus di Chromium 360/1280 px dan WebKit 360 px. Tautan `/gaya/stok/` langsung membuka tema netral. Filter status menampilkan tiga bahan di bawah minimum, termasuk Kol Putih yang habis. Pencarian, kategori, paging, dan pengujian kontras serta luapan halaman juga lulus. [Tampilan HP](qa-screenshot/p0/a-360-stok.png) · [Tampilan laptop](qa-screenshot/p0/a-1280-stok.png)

## Revisi blok sidebar resmi

- Typecheck, lint, lima tes unit, dan build ekspor statis lulus.
- Enam tes Playwright lulus di Chromium 360 dan 1280 px serta WebKit 360 px. Pada halaman blok, uji mencakup halaman kedua, pencarian lewat kode bahan, filter status, hasil kosong, buka menu HP, ringkas menu laptop, buka faktur dan kembali ke hasil pencarian yang sama.
- Pemeriksaan lebar halaman dan kontras teks lulus pada Daftar Stok. Uji fisik iPhone dan tautan Cloudflare masih tertunda. [Tampilan HP](qa-screenshot/p0/shadcn-stok-360.png) · [Tampilan laptop](qa-screenshot/p0/shadcn-stok-1280.png)
