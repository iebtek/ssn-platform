# DEV P128 · Halaman awal, ikon sidebar, dan bilah Simpan

## Tujuan
Setiap peran masuk ke ruang kerja yang sesuai, grup menu mudah dikenali, dan Wallet tetap dapat disimpan dari layar pendek maupun panjang.

## Perubahan per butir

### Butir 1 · tujuan masuk

- Menambahkan `workspaceAwal` di `apps/web/app/gaya/workspaces.ts`.
- `apps/web/app/masuk/akses.tsx` memakai aturan yang sama untuk kembali dari login dan pembukaan `/` dengan sesi aktif.
- Pemetaan menjadi Head Office untuk Owner, Manager, HRD, Logistik, dan Finance, Central Kitchen untuk Inventory dan Purchasing, serta Crew untuk Crew.
- Akses area, tujuan lokal, query, fragmen, pembersihan tujuan, sesi berakhir, dan rute lain tetap memakai penjaga yang sudah ada.
- Tes unit `apps/web/app/gaya/workspaces.test.mjs` mencakup delapan peran.

Commit `ed878a4e`.

### Butir 2 · ikon

- `apps/web/app/gaya/navigation.tsx` memakai `Wrench`, `Route`, `Wallet`, `Database`, `Truck`, dan `TriangleAlert` untuk enam grup yang ditentukan brief.
- Fallback `Package`, ikon lain, urutan, akses, penanda aktif, sidebar ciut, fokus, kontras, dan laci HP dipertahankan.
- Tes area menegaskan ikon Maintenance, Logistik, dan Finance pada menu Owner.

Commit `7fb8a838`.

### Butir 3 · tab Akun Wallet

- `apps/web/app/_finance/pengaturan-wallet.tsx` menginisialisasi subtab akun ke `supplier`, sehingga Pembayaran Supplier langsung aktif ketika Akun pertama dibuka.
- Subtab HP memakai dua kolom selebar sama dengan tinggi 50 px, ukuran huruf 14 px, dan teks dua baris rata tengah. Aturan ini hanya diterapkan pada subtab jenis akun Wallet.
- Saklar Supplier, tabel Karyawan, Pilihan, `Belum dipilih`, Kolom, catatan, tab tingkat utama, pencarian, filter, dan pagination tetap memakai komponen lama.
- Tes P102 dan P120 diperbarui untuk keadaan awal baru. Tes P120 Wallet mengukur lebar 320/360/390 px dan tinggi subtab.

Commit `37fe06c7`.

### Butir 4 · bilah Simpan Wallet dan Hub

- Bilah Sambungan, Akun, dan Kategori Wallet memakai posisi `fixed` khusus Wallet, selebar kartu setelah diukur dari DOM.
- `ResizeObserver` dan `resize` memperbarui sisi bilah ketika kartu atau sidebar berubah lebar. Bilah diberi ruang cadangan di dasar kartu agar isi akhir tetap terbaca.
- `BilahAksi` menerima `style`, `id`, dan meneruskan `ref` pada varian acuan. Pemakai lain tetap menggunakan bilah `sticky` bersama.
- Audit `rg` menemukan 78 referensi JSX dalam 38 berkas, dengan 41 pemanggilan langsung di 36 berkas. Dua pemanggilan Wallet adalah satu-satunya pemakai yang diberi posisi khusus. Pemakai lain mencakup CK Bahan Baku, Supplier, Data Pembeli, Harga Produk, Head Office Jadwal, Pengaturan Jadwal, Pengaturan Gaji, Pengaturan Seblak Berkah, dan layar HRD/Crew yang terdaftar pada hasil audit.
- Tidak ditemukan pemakai bilah lain dengan kelas `static` atau `fixed` pada bilahnya. `DuaKolom` dan `BilahAcuan` tetap memakai `BilahAksi` bersama tanpa perubahan perilaku.
- `docs/panduan/design-system/index.html` diperbarui untuk ikon, Akun Wallet, dan pengecualian bilah Wallet. Kalimat lama yang menyatakan Akun meminta pilihan jenis dihapus.
- Tes P120 Wallet mengharapkan posisi `fixed` dan dasar bilah berada di dalam viewport.

Commit `463e806c`.

## Pola yang ditiru

- Bilah HP tetap melalui `BilahAksi` yang sudah dipakai Supplier dan Pengaturan Gaji.
- Tab tingkat dua tetap mengikuti pola `TabsList variant="line"` pada Pengaturan Gaji dan Pengaturan Jadwal.
- Tabel Akun Karyawan tetap memakai `TabelCK` dan `Pilihan` seperti implementasi Wallet sebelumnya.

## Wilayah yang belum bisa dibuktikan

- Delapan layar perwakilan bilah non-Wallet belum seluruhnya dirender. Halaman awal/ikon, callback P1D, dan Sambungan/Akun/Kategori Wallet sudah dirender dengan fixture lokal.
- Crew TriangleAlert belum terbukti runtime. Fixture Owner yang tersedia hanya menampilkan `Data diri` pada workspace Crew, sehingga assertion itu tidak ditambahkan.
- Tidak ada data Staging, Wallet, Production, atau data pribadi yang dipakai.

## Revisi setelah CI #50621384969

- CI `#50621384969` tercatat gagal pada assertion yang masih mengikuti halaman awal Owner lama, helper hit-test bilah Wallet yang memaksa gulir, dan alur callback Owner yang terkena perubahan tujuan awal.
- `tests/gaya.spec.ts` sekarang memilih `Central Kitchen` sebelum alur menu Central Kitchen. Tiga workspace, tema, akses menu, dan ikon tetap diperiksa. Commit `150a3d5b`.
- `tests/p120-wallet-bilah.spec.ts` sekarang menilai posisi terhadap viewport, menunggu tombol aktif sebelum hit-test, dan hanya memeriksa perubahan scroll bila wadah memang dapat digulir. Kasus Sambungan, Akun, dan Kategori tetap dijalankan. Commit `f8803d10`.
- `tests/p1d.spec.ts` memisahkan callback Owner yang kembali ke Head Office dari uji tautan kembali Central Kitchen dengan sesi Inventory. Validasi 404 tetap dipertahankan. Commit `ad56ba9a`.
- Tidak ada aplikasi produksi, fixture bersama, workflow, SQL, atau tes `tests/p56-seblak-berkah.spec.ts` yang diubah.
- Build jalur lokal dengan Supabase jalur 4 berhasil dan tes terarah lokal menghasilkan 27/27 lulus pada Chromium 360, Chromium 1280, dan WebKit 360.

## Revisi setelah CI 50671634886

- CI gagal di penjaga P14z Chromium 1280 pada `buka()` Data Pembeli karena test langsung mencari tombol sebelum tabel selesai dimuat. Setelah build jalur 4 dibuat ulang dengan fixture Supabase aktif, kasus lulus.
- `tests/p14z-bilah-penjaga.spec.ts` sekarang menunggu tabel `Pembeli` terlihat sebelum memilih `Tambah pembeli`, dan menargetkan tombol `Tambah Acuan Packing` di tabel yang benar. Tidak ada perubahan aplikasi, workflow, SQL, atau fixture bersama.
- Run penjaga final menghasilkan 80/80 lulus pada Chromium 360 dan Chromium 1280.

## Bukti screenshot aktual

- Flag resmi `P1B_SCREENSHOTS=1` menghasilkan 20 PNG halaman publik/area dan ikon di `docs/modul/produksi-ck/qa-screenshot/p1b/`. File terang mencakup ukuran 360×800 dan 1280×720.
- Flag resmi `P1D_SCREENSHOTS=1` menghasilkan `docs/modul/produksi-ck/qa-screenshot/p1d/404-360.png` dan `docs/modul/produksi-ck/qa-screenshot/p1d/404-1280.png`, keduanya sesuai ukuran target.
- Flag resmi `P120_BILAH_GAMBAR=1` menghasilkan 116 PNG di `docs/modul/finance/qa-screenshot/p120/`. Setiap file yang diperiksa berdimensi 360×800 atau 1280×720 dan memiliki tema `terang` atau `gelap`.
- Contoh file aktual adalah `p1b/terang-360-area-owner.png`, `p1b/terang-1280-area-owner.png`, `p1d/404-360.png`, `p1d/404-1280.png`, `p120/bilah-sambungan-awal-360-terang.png`, `p120/bilah-akun-supplier-awal-1280-gelap.png`, dan `p120/bilah-kategori-25-awal-360-terang.png`.
- Isi screenshot berasal dari fixture sintetis seperti `Akun uji`, `Pemasok uji`, dan peran aplikasi. Tidak ada token, email, nomor telepon, rekening, data Staging, atau data Production.
- Mode screenshot P120 memakai tinggi 800/720 hanya saat flag aktif. Tinggi uji normal yang sudah ada tetap dipakai saat flag tidak aktif.

## Revisi tinjauan akhir

- Ukuran subtab Akun sebelumnya 120/140/155 px karena `gap-2.5` lokal menambah jarak. `TabsList` Wallet sekarang memakai `max-sm:gap-1`, menghasilkan acuan 123/143/158 px pada 320/360/390 tanpa mengubah `packages/ui` Tabs.
- `tests/p120-wallet-bilah.spec.ts` mengukur keyboard ArrowLeft/ArrowRight, sisi bilah terhadap kartu, sidebar desktop ciut, perubahan scroll Kategori, posisi pagination dan baris terakhir terhadap bilah. Run final P120 lulus 12/12 pada Chromium 360/1280 dan WebKit 360.
- `tests/area.spec.ts` menambah halaman awal dari `/` untuk Finance dan Purchasing, masing-masing lulus pada Chromium 360 dan 1280. Percobaan `sesiUji` untuk Crew menghasilkan `Peran QA tidak dikenal`, sehingga ikon TriangleAlert Crew tetap belum terbukti melalui sesi.
- `tests/p14z-bilah-penjaga.spec.ts` memakai fixture sintetis yang sudah ada untuk merender delapan layar perwakilan pada 360×800 dan 1280×720, tema terang dan gelap. Hasil akhir 16 kasus layar lulus pada run pertama, lalu Data Pembeli diperbaiki memakai locator tabel dan lulus ulang 2/2.
- Berkas bukti tambahan berada di `docs/modul/ui/qa-screenshot/p128/perwakilan/` dengan 32 PNG. Layar yang dirender adalah Bahan Baku, Supplier, Data Pembeli, Harga Produk, Jadwal, Pengaturan Jadwal, Pengaturan Gaji, dan Seblak Berkah.
- Batas verifikasi tetap berlaku untuk HP fisik Samsung/iPhone, login Google sungguhan, Staging, Production, dan fixture Crew autentikasi.
