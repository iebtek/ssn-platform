# P181 · Popup pemilih barang, pencarian dropdown, dan sakelar harga saluran

Cabang `codex/p181`. Dikerjakan sesudah **P180** dan **P176-D** digabung ke `main`.
Mockup sudah ACC DESAIN di `/Users/iebtek/Documents/claude-project/alat-pm/masukan-28des/mockup/` (`index.html` tab 3 dan 4, `halaman-produk.html` untuk sakelar harga saluran).
Bacaan `docs/brief/draf-masukan-desain-28des.md`, `docs/brief/draf-audit-desain-28des.md`, `origin/main:docs/brief/P146-outlet-produk.md`, `origin/main:docs/brief/P176-D-faktur-outlet.md`, dan `origin/main:docs/panduan/design-system/index.html`.

Tujuan: Menyeragamkan popup pemilih barang, menambahkan pencarian di dropdown dinamis, dan mengganti dialog harga saluran menjadi sakelar on/off pada tiga form Produk.

## Lingkup

### (a) Popup pemilih barang seragam (14 alur)
Satu komponen kerangka popup bersama mengikuti `apps/web/app/outlet/produk-paket/isi.tsx` (kolom **Pilih** di kiri, kotak cari berikon, SKU kecil di bawah nama, kaki **Batal** dan **Terapkan (n)**). Tema mengikuti modul, Central Kitchen tetap oranye Snara dan Outlet merah Seblak. Kolom tabel mengikuti kebutuhan tiap menu (Outlet PO kolom Satuan, Outlet Opname kolom Satuan dasar, CK filter Kategori dan kolom Kategori/Satuan, Produk kolom Harga satuan).
- **Central Kitchen (6 alur)** `purchase-order/isian-pembelian.tsx`, `penjualan-ke-outlet/page.tsx`, `stok-opname/isian-stok.tsx`, `acuan-produksi/form.tsx`, `acuan-packing/page.tsx`, `rencana-produksi/atur-pilihan.tsx`.
- **Outlet dan Produk (8 alur)** `purchase-order/barang.tsx`, `stok-opname/pemilih-barang.tsx`, `faktur-pembelian/**` (dari P176-D), `produk-paket/isi.tsx`, `produk-utama/ekstra.tsx`, dan pemilih resep di `_produk/resep.tsx` (dipakai `produk-utama/form.tsx`, `produk-ekstra/form.tsx`, `master-resep/form.tsx`).

### (b) Pencarian di paling atas dropdown dinamis
Tambahkan dukungan pencarian (memakai `Command` / pola `FacetedInput` yang sudah ada di `packages/ui` dan `_bersama/filter.tsx`) pada komponen bersama `apps/web/app/central-kitchen/_bersama/pilihan.tsx`. Tampilkan kotak cari berikon, daftar hasil, keadaan kosong **Tidak ada hasil**, navigasi keyboard, dan perilaku aman di dalam dialog serta HP 360 px. `ProductFilter` tetap memakai pencarian yang sudah tersedia.
Terapkan pada **22 pemakai dinamis** sesuai audit bagian 4 (Outlet PO, Opname, Lapor Kerusakan, Pengajuan Saya, Bahan Baku, Resep Produk, Navbar Outlet, Kategori/Satuan Produk, CK PO termasuk pembungkus `Choice`, CK Faktur luar PO dan pengambilan, CK Penjualan, HO Atur Rute, Checkpoint, Data Karyawan, Pengaturan Wallet, Dialog Wallet, Pembayaran Supplier, Periode Gaji). Daftar pendek tetap seperti status, hari, dan alasan mengikuti keputusan Owner.

### (c) Sakelar on/off harga saluran di tiga form Produk
Ganti tombol/dialog `DialogHargaSaluran` di `apps/web/app/outlet/_produk/harga-saluran.tsx` menjadi sakelar on/off **Harga saluran** (pakai `Switch` dari `packages/ui` dan isian `Angka`/`InputAngka` sesuai aturan repo, tanpa `<input inputMode="numeric">` mentah). Dipakai di `produk-paket/form.tsx`, `produk-utama/form.tsx`, dan tiap pilihan di `produk-ekstra/form.tsx`.
- **Off** area di bawah sakelar tersembunyi kosong dan semua saluran memakai harga Kasir.
- **On** tabel 5 saluran tambahan (`GrabFood`, `GoFood`, `ShopeeFood`, `QPON`, `TikTok`) tampil dan bisa diisi (kosong = Ikuti Kasir, `0` = gratis), mode baca saja menonaktifkan sakelar serta merender teks rupiah.
- **Angka tersimpan tetap aman** mematikan sakelar menyimpan status `false` tanpa menghapus angka 5 saluran sebelumnya, lalu angka muncul lagi saat sakelar dinyalakan.
- **Model data dan migrasi baru** tambah kolom `harga_saluran_aktif boolean not null default false` di `outlet.produk_utama_versi`, `outlet.produk_paket_versi`, dan `outlet.produk_ekstra_pilihan`. Isi awal `true` hanya untuk baris lama yang sudah punya minimal satu nilai non-null di lima kolom saluran agar perilaku produk lama tetap sama. Perbarui `outlet.json_versi_ekstra`, `outlet.json_versi_utama`, `outlet.json_versi_paket`, serta `public.outlet_produk_simpan` dan fungsi salin ekstra agar membaca, menyimpan, dan menyalin `harga_saluran_aktif` tanpa menghapus kolom harga tersimpan. Validasi negatif tetap menolak angka di bawah `0`.
- **Dampak pemakai harga di `origin/main`**
  - `apps/web/app/outlet/_bersama/produk-logika.ts` perbarui `hargaEfektif(harga, kanal, aktif)` dan `outletHargaDiBawahModal` supaya saat `off` seluruh saluran dihitung dari harga Kasir.
  - `apps/web/app/outlet/_produk/beda.ts` catat perubahan sakelar on/off dalam riwayat `bedaHarga`.
  - **Kasir** belum ada layar atau RPC transaksi kasir di `origin/main`. Integrasi kasir kelak wajib membaca `harga_saluran_aktif` lewat `hargaEfektif`.
  - **SPK dan ekspor** `apps/web/app/outlet/spk/` tidak memakai harga produk, dan belum ada fitur ekspor CSV/XLSX produk di `origin/main`.

### (d) Design Hub dan mockup acuan
Perbarui `docs/panduan/design-system/` (aturan dan contoh komponen popup pemilih barang, dropdown berdata banyak dengan pencarian, serta sakelar harga saluran) dan selaraskan mockup acuan di `/Users/iebtek/Documents/claude-project/acuan-p146/` (termasuk `outlet/_layar/produk/`, `purchase-order/`, dan `stok-opname/`).

## Hak akses
Tidak mengubah matriks peran. Server tetap memeriksa hak baca/tulis pada setiap RPC.
| Fitur | Hak akses |
|---|---|
| Produk (sakelar harga saluran) | Owner dan Manager baca/tulis. Purchasing baca saja (sakelar terkunci). Peran lain ditolak oleh `outlet.periksa_baca_produk` / `outlet.periksa_tulis_produk`. |
| Popup pemilih barang dan dropdown | Mengikuti hak akses menu dan RPC masing-masing modul tanpa melonggarkan filter outlet atau RLS. |

## Wilayah berkas
- Komponen bersama `packages/ui/src/components/**` (bila perlu), `apps/web/app/central-kitchen/_bersama/pilihan.tsx`, dan komponen popup bersama baru di `apps/web/app/central-kitchen/_bersama/`.
- Outlet `apps/web/app/outlet/{_bersama/data-produk.ts,_bersama/produk-logika.ts,_produk/harga-saluran.tsx,_produk/beda.ts,_produk/resep.tsx,produk-paket/**,produk-utama/**,produk-ekstra/**,master-resep/form.tsx,purchase-order/**,stok-opname/**,faktur-pembelian/**,lapor-kerusakan/**,pengajuan-saya/**,bahan-baku/**,_bersama/pilih-outlet-navbar.tsx,_produk/kategori-satuan.tsx}`.
- CK `apps/web/app/central-kitchen/{purchase-order/isian-pembelian.tsx,penjualan-ke-outlet/page.tsx,stok-opname/isian-stok.tsx,acuan-produksi/form.tsx,acuan-packing/page.tsx,rencana-produksi/atur-pilihan.tsx,faktur-pembelian/barang-luar-po.tsx,faktur-pembelian/pengambilan.tsx}`.
- HO/Finance `apps/web/app/head-office/{atur-rute/layar.tsx,checkpoint/layar.tsx,data-karyawan/isian.tsx,pengaturan-wallet.tsx,pembayaran-supplier/dialog-bayar.tsx,periode-gaji/rekap.tsx}`, `apps/web/app/_finance/dialog-tindakan-wallet.tsx`.
- DB dan laporan migrasi baru `supabase/migrations/*p181*.sql`, `packages/db/src/database.types.generated.ts`, `docs/panduan/design-system/**`, `/Users/iebtek/Documents/claude-project/acuan-p146/**`, laporan `docs/modul/{outlet,central-kitchen}/{DEV-P181*.md,QA-P181*.md,qa-screenshot/p181*/}`.

## Tes yang boleh diubah
Sesuaikan asersi yang terdampak tombol `Harga saluran`, kolom `Pilih`, dan kotak cari dropdown pada `tests/p146-produk.spec.ts`, `tests/p176b-po-outlet.spec.ts`, `tests/p176c-opname.spec.ts`, `tests/p176d-*.spec.ts`, `tests/p4-pembelian.spec.ts`, `tests/p4-ui.spec.ts`, `tests/p5-stok.spec.ts`, `tests/p5-ui.spec.ts`, `tests/p8a-acuan.spec.ts`, `tests/p8f-penjualan.spec.ts`, `tests/p11c-acuan.spec.ts`, `tests/p11e-penjualan.spec.ts`, `tests/p149-ck.spec.ts`, `tests/bug-81-dropdown-dalam-popup.spec.ts`, `tests/p169-saringan-dan-cari.spec.ts`, `tests/p88-pagination.spec.ts`, unit `apps/web/app/outlet/_bersama/produk-logika.test.mjs`, dan pgTAP `supabase/tests/p146_produk.test.sql`. Tambah `tests/p181-*.spec.ts` untuk penjagaan baru. Jangan melonggarkan asersi akses, `keseragaman-daftar`, atau `isian-angka-semua-menu`.

## Pembagian bertahap (terlalu besar untuk satu agent)
| Tahap | Isi | Prasyarat |
|---|---|---|
| P181-A | Migrasi `harga_saluran_aktif`, logika `produk-logika.ts`/`beda.ts`, komponen sakelar harga di 3 form Produk, komponen bersama `Pilihan` berfitur cari dan kerangka popup bersama | P180 dan P176-D digabung |
| P181-B | Migrasi 8 popup Outlet (PO, Opname, Faktur, Produk, Resep) | P181-A digabung |
| P181-C | Migrasi 6 popup Central Kitchen (tema oranye Snara) | P181-A digabung |
| P181-D | Aktifkan pencarian pada 22 dropdown dinamis lintas modul, perbarui Design Hub dan `acuan-p146` | P181-B dan P181-C digabung |

## Skenario lulus dan gagal
| Area | Gagal bila | Lulus bila |
|---|---|---|
| Popup (14 alur) | Ada popup memakai kerangka lama, CK berubah merah, `Terapkan (n)` tidak sinkron, atau meluap di 360 px | Semua popup memakai kerangka bersama, kolom sesuai menu, CK oranye Snara, rapi di 360/1280 px |
| Dropdown cari | Opsi tidak tersaring, keyboard macet, fokus rusak dalam dialog, atau hasil kosong buntu | Kotak cari tampil di atas, menampilkan hasil cocok dan **Tidak ada hasil**, aman di dialog dan HP |
| Sakelar harga | Angka hilang saat off, angka lama tetap memengaruhi peringatan/harga saat off, Purchasing bisa mengubah, atau migrasi mengubah perilaku produk lama | Off menyembunyikan tabel dan memakai harga Kasir, on memunculkan angka lama kembali, migrasi backfill tepat, unit dan pgTAP lulus |
| Hub dan acuan | Design Hub atau `acuan-p146` masih menampilkan dialog harga atau popup/dropdown lama | Keduanya selaras dengan tampilan baru yang diimplementasikan |

## Cara uji Owner
1. Di Staging sebagai Owner, buka popup **Atur Barang** di PO Outlet, Stok Opname Outlet, Faktur Outlet, dan minimal satu menu CK (cek tema oranye). Pastikan kolom Pilih di kiri, SKU di bawah nama, cari berikon, dan tombol **Terapkan (n)** cocok dengan pilihan di 360 dan 1280 px.
2. Buka dropdown Supplier, Barang, dan PO di dalam form maupun dialog. Ketik kata yang cocok dan kata acak, pastikan penyaringan dan pesan **Tidak ada hasil** bekerja di HP dan laptop.
3. Buka Produk Paket, Produk Utama, dan satu pilihan di Produk Ekstra. Nyalakan sakelar **Harga saluran**, isi GrabFood lalu simpan. Matikan sakelar lalu simpan (pastikan area kosong dan peringatan di bawah modal memakai harga Kasir). Nyalakan lagi dan pastikan angka GrabFood muncul kembali. Masuk sebagai Purchasing untuk memastikan sakelar terkunci.

## Bukti wajib
Jalankan `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`, tes pgTAP `p146_produk.test.sql`, dan `pnpm test:e2e:cepat` untuk berkas tes yang diubah. Simpan tangkapan terang 360/1280 px di `qa-screenshot/p181*/`, catat hasil per skenario dan temuan yang belum teruji di DEV/QA.

## Keputusan susulan Owner (28 Des sore, mengalahkan isi di atas)
- Popup pemilih barang TIDAK memakai "pilih semua": hapus kotak centang di kepala tabel dan tombol "Pilih semua bahan" (asal: P5-stok.md opname awal dan U5; Owner memilih menghapus).
- Tombol saringan Kategori ada di CK DAN di popup Outlet.
- Kolom (termasuk Jenis, Stok Sistem), pagination, dan hitungan "dipilih" yang sudah ada tetap dipertahankan. Mockup CK sempat menghilangkannya: itu kesalahan mockup, bukan keputusan.
- Tes lama yang memakai "pilih semua" boleh diubah, hanya untuk bagian itu.
