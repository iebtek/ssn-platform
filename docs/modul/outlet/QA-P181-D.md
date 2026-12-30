# QA P181-D · Pencarian di dropdown dinamis

| Kriteria | Bukti |
| --- | --- |
| Inventaris sebelum perubahan kode | [23 pemilih yang disahkan, dengan sumber, peran, lokasi dan tes](DEV-P181-D.md). |
| Pencarian, hasil kosong, label kembar, pilihan dengan keyboard, dan fokus dialog | `p181-d-dropdown-outlet` menguji pilihan ID berbeda dengan label sama, hasil kosong, pencarian tanpa pembeda kapital, fokus, dan dua tahap Escape pada dialog Lapor kerusakan. `p181-komponen` juga menguji nilai formulir dan pencarian berdasarkan label. |
| Tindakan khusus | `p146-produk` mencari sebelum memilih Atur kategori… dan Semua Outlet. `p181-d-dropdown-outlet` memilih Atur satuan… pada hasil kosong. `p38-pengambilan-faktur` memilih Alamat lain… pada hasil kosong, lalu memeriksa validasi dan simpan. |
| Bukti 360 dan 1280 px, tema dan peran | [Tangkapan](qa-screenshot/p181-d/) mencakup Lapor Kerusakan (Owner), PO CK (Purchasing), dan Bayar Supplier (Finance). `p181-d-dropdown-ho` menguji pemilihan akun dalam dialog Owner, Manager, Finance, serta pencarian Outlet pada Rekap Gaji untuk ketiganya dan HRD. Crew, Inventory dan Logistik juga tercakup melalui tes regresi menu terkait. |
| Design Hub dan mockup | [Contoh dan aturan dropdown di Hub](../../panduan/design-system/index.html#pilihan-cari). Selisih mockup luar repo dicatat di DEV. |

## Spec yang berubah

Nama berikut berada di `tests/` dengan akhiran `.spec.ts`. Asersi bisnis tetap mengikuti tes asal. Perubahan mengarah ke tombol pemicu dan panel pencarian baru.

- **Outlet:** `bug-81-dropdown-dalam-popup`, `p122-hrd-kompensasi-data-diri`, `p127-kompensasi`, `p146-1b-bahan-stok`, `p146-outlet`, `p146-produk`, `p163-popup-pengajuan`, `p168-gerak-filter`, `p176a-supplier-outlet`, `p176b-po-outlet`, `p176c-opname`, `p181-b-popup-outlet`, `p37-pengajuan`, `p40-kompensasi-wallet`, `p89-revisi`, `p91-alur4`, `p97-lapor-kerusakan`.
- **Central Kitchen:** `alur-pembelian`, `bug-7-barang-di-nota`, `p11e-penjualan`, `p11l-alur-satu-hari`, `p136-tabel-geser`, `p13e-po-belum-difaktur`, `p149-ck`, `p14a-peran-purchasing`, `p14b-nota-cek-harga`, `p14z-cek-harga`, `p14z3-satuan-faktur`, `p176b-po-outlet`, `p180-perbaikan-kecil`, `p181-c-popup-ck`, `p38-pengambilan-faktur`, `p4-pembelian`, `p4-ui`, `p8c-prototipe`, `p8f-penjualan`, `p8h4-harga-produk`, `p98-tanggal-ambil`, `p9i-celah`, `p9j-kecepatan`, `p9z-bahan-bisa-dijual`.
- **Head Office dan Finance:** `p120-finance-supplier-wallet`, `p120-wallet-bilah`, `p15a-hrd`, `p37-pengajuan`, `p44-pemulihan-wallet`, `p44-pengaturan-wallet`, `p91-alur4`, `p91-checkpoint-aman`, `p91-checkpoint-luar`, `p91-lebar-rute`, `p91-rute-benturan`, `p91-tujuan-checkpoint`.
- **Baru:** `p181-d-dropdown-outlet`, `p181-d-dropdown-ck`, `p181-d-dropdown-ho`.
- **Komponen bersama:** `p181-komponen` mengikuti nama pemicu yang menyertakan nilai yang tampil.

## Hasil perintah lokal

- `pnpm typecheck` 4 tugas lulus. `pnpm lint` 0 galat, 3 peringatan lama pada dokumen dan mockup di luar wilayah. `pnpm test` 929 lulus, 4 tes bawaan dilewati. `SSN_JALUR=5 pnpm jalur build` lulus.
- Uji terfokus lulus 60/60 pada Chromium 360 dan 1280 serta WebKit 360 dengan satu worker. Uji mencakup tiga spec P181-D, perilaku komponen bersama, urutan Tab dan tata letak Pembelian, serta audit aksesibilitas Penjualan dan Faktur. Perbaikan menyertakan nilai yang terlihat pada nama tombol untuk pembaca layar dan menyesuaikan pencari kontrol yang menerima fokus pada tes `p4-ui`.
- Matriks lengkap 834 kasus memakai satu worker di jalur 5. Hasil per proyek adalah Chromium 360 **270 lulus, 4 gagal, 7 dilewati**, Chromium 1280 **265 lulus, 1 gagal, 15 dilewati**, dan WebKit 360 **268 lulus, 4 gagal, 7 dilewati**. Seluruh 33 eksekusi kasus P181-D lulus.
- `p136-tabel-geser` menemukan nama bahan PO CK kehilangan gaya dua baris di HP. Pemilih cari kini memakai kembali penanda gaya isian yang sama dan skenario PO lulus 3/3. Skenario Stok Terbuang CK pada spec yang sama juga gagal pada commit dasar `7df6e1f7` di Chromium 360. Pesan galat tampak 96,875% di viewport, sementara asersi yang dipertahankan mewajibkan 100%.
- Kegagalan regresi matriks lain berasal dari `p122` Manager yang mencapai batas waktu, popup Stok Opname CK tahap C yang menunggu baris bahan setelah filter, dan `p8f` Inventory yang gagal menemukan fixture pembeli. Semuanya berada di luar perubahan P181-D dan asersi tidak dilonggarkan. Tes lama yang dilewati mengikuti `testIgnore` proyek Playwright.
- pgTAP `p146_produk.test.sql` pada data jalur 5 yang sudah berisi fixture lama berhenti setelah 31 sukses. Dua outlet sintetis sisa tes terdahulu masih termasuk outlet layak jual, sehingga persiapan resep uji ditolak. Butuh pengulangan pada basis data uji bersih.

Belum diuji pada HP fisik dan login Google sungguhan. Pengujian memakai data sintetis di laptop. CI, Staging dan Production tidak dipakai.
