# DEV P159 · Rapikan sisa UI

## Ringkasan perubahan

1. **Keadaan kosong Rekap gaji dan dua layar Seblak Berkah** mengikuti pola P156 (`TabelCK` + `IsiTabelKosong` yang sudah ada, tanpa komponen baru).
   - `apps/web/app/head-office/periode-gaji/rekap.tsx`: menambah `kosong` dengan judul "Belum ada data gaji", catatan singkat, dan tombol "Hapus pencarian dan filter" saat `cari`, `outlet`, `jabatan`, atau `perStatus` aktif.
   - `apps/web/app/head-office/seblak-berkah/seblak-berkah.tsx`: menambah `kosong` pada daftar penerima ("Belum ada penerima Seblak Berkah") dengan catatan sesuai `data.outlet_diatur` dan reset untuk `kata`, `outlet`, atau `status`. Pilihan `voucher` sengaja tidak dimasukkan ke reset agar mengganti voucher kosong tetap menampilkan keadaan data belum ada.
   - `apps/web/app/head-office/seblak-berkah/riwayat.tsx`: menambah `kosong` untuk kedua tab (`penerima` dengan reset `kata`, `outlet`, `status`; `outlet` dengan reset hanya saat `data.outlet_diatur && outlet.length`). Saat Outlet belum diatur, tab **Status outlet** tidak menampilkan "Tidak ada hasil yang cocok" atau tombol reset.
2. **Tombol "Pakai Penyesuaian Harga" di 360 px** (`apps/web/app/central-kitchen/faktur-pembelian/layar-cek-harga.tsx`).
   - `apps/web/app/central-kitchen/_bersama/tombol-aksi.tsx` dikembalikan persis seperti `main` agar 184 pemakai `TombolAksi` lain tidak berubah tinggi.
   - Masalah terkonfirmasi dari `docs/modul/produksi-ck/qa-screenshot/p143/b-progres-nota-360.png` dan reproduksi Playwright sebelum perbaikan (`minTop: 837` berada di atas tepi tombol `top: 843`).
   - Penyebab: `Button` di `packages/ui/src/components/button.tsx` memasang tinggi tetap `h-9`, sedangkan saat AI membaca nota (`menunggu`), tombol "Batal" tidak ditampilkan sehingga `Pakai Harga PO` dan `Pakai Penyesuaian Harga` berbagi satu baris di 360 px, teks turun 3 baris, dan terpotong secara vertikal.
   - Perbaikan: menambahkan `className={siap ? undefined : "max-sm:h-auto max-sm:py-2"}` hanya pada tombol **Pakai Penyesuaian Harga** di `layar-cek-harga.tsx`. Di laptop (1280 px) tinggi tombol tetap 36 px persis seperti sebelumnya, sementara di HP (360 px) tombol tumbuh mengikuti isi tanpa terpotong.

## Layar contoh yang ditiru

- `apps/web/app/central-kitchen/stok-opname/layar.tsx` dan `isian-stok.tsx` (P156): meneruskan prop `kosong` ke komponen tabel bersama.
- `apps/web/app/head-office/data-karyawan/page.tsx` dan `apps/web/app/head-office/dokumen/page.tsx`: pola `judul`, `catatan`, dan `reset` di modul Head Office.

## Tidak berubah

Hitungan gaji, database, migrasi, hak akses, teks status, `packages/ui`, dan `central-kitchen/_bersama/tombol-aksi.tsx`.

## Sisa untuk Orchestrator

- `apps/web/app/head-office/seblak-berkah/pengaturan.tsx:152`: tabel "Pengaturan per Outlet" tidak punya pencarian/filter sehingga belum disentuh sesuai batas "dua layar Seblak Berkah". Saat datanya kosong, tabel sudah memakai default `IsiTabelKosong` ("Belum ada data").
