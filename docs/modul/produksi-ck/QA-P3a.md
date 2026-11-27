# QA P3a · Fondasi layar CK

| Kriteria | Hasil dan bukti |
| --- | --- |
| Instalasi dan pemeriksaan kode | Lockfile terpakai tanpa perubahan. Typecheck empat paket, lint, tes domain dan build ekspor statis lolos. Vitest melaporkan 87 lolos dan dua kasus fase 2 dilewati. Pemeriksaan cakupan melaporkan 100% baris domain. |
| Rute dan peran | Playwright membuka tujuh alamat langsung untuk masing-masing peran. Owner, Manager dan Inventory melihat judul dan “Segera hadir”. HRD dan Logistik melihat penolakan. Ketujuh rute muncul sebagai halaman tersendiri di hasil build. |
| Contoh lokal | Pemuatan atomik melalui fungsi database menghasilkan bahan dengan tiga satuan, pemasok, satu faktur terhubung ke PO, satu opname dan saldo 990 gram di setiap jalur. Memuat contoh dua kali pada jalur 1 tetap menghasilkan satu faktur dan satu opname. ID bahan berbeda pada ketiga database. |
| Komponen dan aksesibilitas | Daftar dan form lulus axe di Chromium 360/1280 dan WebKit 360, terang dan gelap. Uji mencari bahan lewat SKU dan pemasok lewat nama, mengonversi 1,5 pak menjadi 750 gram, menyimpan draf/final, menampilkan peringatan dan meminta alasan Void. Respons izin harga false menyembunyikan harga. Delapan PNG ada di `qa-screenshot/p3a/`. |
| Regresi rute | Pencarian dan sidebar menuju halaman CK baru. Seluruh pemeriksaan tabel stok dan form faktur lama tetap berjalan melalui contoh gaya B. |
| Tiga jalur | 11/11 pada tiap jalur, total 33/33 tes secara serentak. Termasuk rincian STOK_MINUS langsung dan per baris. |
| Batas berkas dan CI | Daftar perubahan diperiksa sebelum commit. Pemeriksaan CI per commit tersedia pada [riwayat CI codex/p3a](https://github.com/iebtek/ssn-platform/actions/workflows/ci.yml?query=branch%3Acodex%2Fp3a). |
| Panduan gelombang 1 | DEV-P3a.md memuat wilayah tiap agent, tujuh rute, komponen, kontrak pemanggilan database dan perintah lokal. |

## Tiga jalur serentak

Tiga project Docker menyala bersama. Masing-masing menjalankan Postgres, gateway, Auth dan REST. Tiap build memakai alamat API jalurnya sendiri. Karena pengukuran dilakukan dari satu worktree, hasil build disalin ke tiga folder sementara sebelum server dan browser dijalankan bersamaan. Di gelombang 1 masing-masing worktree sudah memiliki folder build sendiri.

| Jalur | Pratinjau dan server tes | Browser | Memori kontainer Supabase |
| --- | --- | --- | --- |
| 1 | 4210 dan 4211 · HTTP 200 | Chromium 360 px | 239,86 MiB |
| 2 | 4220 dan 4221 · HTTP 200 | Chromium 1280 px | 215,08 MiB |
| 3 | 4230 dan 4231 · HTTP 200 | WebKit 360 px | 214,20 MiB |

Satu sampel `docker stats --no-stream` selama pengujian menunjukkan total **669,14 MiB** untuk 12 kontainer tersebut. Batas mesin Docker 7,748 GiB. Angka ini tidak mencakup browser, proses pratinjau, mesin virtual Docker atau stack proyek lain. Puncak memori sepanjang sesi belum diukur.

## Temuan selama uji

Axe menemukan nama tombol bahan belum mencakup satuan yang terlihat. Label diperbaiki dan diperiksa ulang. Tes regresi kini menunggu menu selesai terbuka sebelum memeriksa kontras. Pemeriksaan tema gelap dimulai setelah muat ulang agar warna yang diukur sudah menetap.

## Batas bukti

Browser berjalan di laptop dengan viewport HP dan laptop. iPhone asli, jaringan 4G, serta login Google sungguhan di pratinjau cabang belum diuji. Tes peran menggunakan sesi Supabase Auth lokal dengan undangan fiktif. Isi layar operasional dijadwalkan untuk gelombang 1.
