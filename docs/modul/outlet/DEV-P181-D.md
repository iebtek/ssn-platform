# DEV P181-D · Inventaris pencarian dropdown

Cabang `codex/p181-d`, dasar `7df6e1f7`, C#5. Inventaris ini dibaca dari checkout awal dan audit 28 Des di folder utama repo. Beda cara hitung menghasilkan 23 pemilih pada layar yang disebut audit. Orchestrator menyetujui 23 pemilih di tabel, termasuk dua pemilih di implementasi Pengaturan Wallet pada `_finance/pengaturan-wallet.tsx` dan penyesuaian cara memilih opsi di tes yang terdampak. Baris dicatat menurut checkout sebelum perubahan.

## Pemilih dengan data yang bisa bertambah

Jalur berkas relatif terhadap `apps/web/app/`. Kolom tes memakai nama berkas di `tests/` tanpa akhiran `.spec.ts`. Tes yang tercantum memeriksa pemicu atau opsi, atau mencakup alur yang perlu diverifikasi setelah perubahan. Peran menunjukkan siapa yang bisa memakai kontrol sesuai kode yang sekarang. Batas akses di server tetap mengikuti fitur masing-masing.

| # | Berkas:baris dan isian | Sumber opsi | Peran relevan | Di dialog | Tes terkait |
| --- | --- | --- | --- | --- | --- |
| 1 | `outlet/purchase-order/formulir.tsx:169` · Outlet tujuan | Outlet yang boleh dipilih dan masih tersedia | Owner, Manager, Purchasing. Finance baca saja | Tidak | `p176b-po-outlet`, `p181-b-popup-outlet` |
| 2 | `outlet/purchase-order/formulir.tsx:176` · Supplier | Opsi PO Outlet, supplier aktif dan pilihan tersimpan | Owner, Manager, Purchasing. Finance baca saja | Tidak | `p176b-po-outlet`, `p181-b-popup-outlet` |
| 3 | `outlet/stok-opname/formulir.tsx:184` · Outlet | Pilihan outlet aktif atau belum lengkap, sesuai akses | Owner, Manager, Purchasing. Outlet terkunci untuk Crew, Finance baca saja | Tidak | `p176c-opname` |
| 4 | `outlet/lapor-kerusakan/page.tsx:155` · Outlet | `outlet_pelapor` dari daftar Maintenance | Owner. Pelapor lain mengikuti outlet sesi | Ya | `bug-81-dropdown-dalam-popup`, `p97-lapor-kerusakan`, `p36-maintenance` |
| 5 | `outlet/pengajuan-saya/formulir.tsx:219` · Yang tidak masuk | Rekan dari konteks kompensasi, dengan pembeda untuk nama kembar | Karyawan yang lolos `bolehKompensasi`, termasuk Crew yang berhak | Ya, juga halaman Kompensasi | `p37-pengajuan`, `p40-kompensasi-wallet`, `p89-revisi`, `p122-hrd-kompensasi-data-diri`, `p127-kompensasi`, `p163-popup-pengajuan` |
| 6 | `outlet/_bersama/pilih-outlet-navbar.tsx:76` · Pilih outlet | `outlet_pilihan`, ditambah Semua Outlet bila diizinkan | Owner, Manager, Purchasing, Finance. Crew hanya melihat outlet terkunci | Tidak | `p146-produk`, `p146-outlet`, `p146-1b-bahan-stok`, `p168-gerak-filter`, `p176a-supplier-outlet`, `p176c-opname` |
| 7 | `outlet/_produk/kategori-satuan.tsx:71` · Kategori Produk Utama dan Paket | Master kategori Produk dan tindakan Atur kategori… melalui `PilihanKategori` | Owner, Manager. Purchasing baca saja | Tidak, tindakan membuka dialog pengelolaan | `p146-produk`, `bug-80-popup-hapus` |
| 8 | `outlet/_produk/kategori-satuan.tsx:131` · Satuan Produk Utama dan Master Resep | Master satuan Produk dan tindakan Atur satuan… | Owner, Manager. Purchasing baca saja | Tidak, tindakan membuka dialog pengelolaan | `p146-produk` mencakup form, pemilihan satuan perlu dicek khusus |
| 9 | `central-kitchen/purchase-order/isian-pembelian.tsx:182` · Purchase Order sumber Faktur | PO final yang tersedia dari `daftarPO` | Owner, Manager, Purchasing dan Inventory sesuai alur Faktur | Tidak | `p4-pembelian`, `p9j-kecepatan`, `p13e-po-belum-difaktur` |
| 10 | `central-kitchen/purchase-order/isian-pembelian.tsx:203` · Supplier | Master supplier CK aktif dan pilihan tersimpan | Owner, Manager, Purchasing. Ikuti akses Faktur manual yang ada | Tidak | `p4-pembelian`, `alur-pembelian`, `p9j-kecepatan`, `p11l-alur-satu-hari`, `p14a-peran-purchasing`, `p14b-nota-cek-harga`, `p14z-cek-harga`, `p14z3-satuan-faktur`, `p136-tabel-geser`, `p181-c-popup-ck` |
| 11 | `central-kitchen/purchase-order/isian-pembelian.tsx:464` · Bahan/Produk per baris | Katalog bahan aktif, pilihan saat ini, dan bahan yang belum ada di dokumen | Owner, Manager, Purchasing pada PO. Ikuti akses Faktur manual yang ada | Tidak | `p4-ui` menguji fokus dan tampilan PO serta Faktur. Spec `faktur` memakai pemilih di prototipe gaya B, jadi tidak terdampak |
| 12 | `central-kitchen/faktur-pembelian/barang-luar-po.tsx:29` · Bahan Baku untuk barang di nota | Master bahan CK aktif | Owner, Manager, Purchasing dengan Cek Harga yang dapat diedit | Tidak, bagian Cek Harga pada halaman Faktur | `bug-7-barang-di-nota` |
| 13 | `central-kitchen/faktur-pembelian/pengambilan.tsx:209` · Diantar ke | Tujuan dari opsi Pengambilan, ditambah Alamat lain… | Owner dan Purchasing yang berhak lewat `boleh_atur` | Tidak, pemilih dapat diubah di PO CK dan PO Outlet, panel Faktur CK baca saja | `p38-pengambilan-faktur`, `p176b-po-outlet`, `p180-perbaikan-kecil`, `p98-tanggal-ambil` |
| 14 | `central-kitchen/penjualan-ke-outlet/page.tsx:530` · Pembeli | Master pembeli aktif | Owner, Manager, Inventory, Purchasing yang boleh mengubah nota. Finance baca saja | Tidak | `p8c-prototipe`, `p8f-penjualan`, `p8h4-harga-produk`, `p9i-celah`, `p9z-bahan-bisa-dijual`, `p11e-penjualan`, `p11l-alur-satu-hari`, `p149-ck`, `p181-c-popup-ck` |
| 15 | `head-office/atur-rute/layar.tsx:102` · Outlet per tujuan | Lokasi aktif dari `hrd_atur_rute` | Owner, Manager | Ya | `p91-alur4`, `p91-rute-benturan`. Regresi layar `p38-checkpoint`, `p91-rute-koreksi`, `p91-lebar-rute` |
| 16 | `head-office/checkpoint/layar.tsx:340` · Outlet tujuan | Lokasi dalam/luar rute yang belum tercatat, dari data Checkpoint | Owner, Logistik yang boleh mencatat | Ya | `p91-alur4`, `p91-checkpoint-aman`, `p91-checkpoint-luar`, `p91-tujuan-checkpoint` |
| 17 | `head-office/data-karyawan/isian.tsx:56,76` · Outlet kerja | Daftar outlet dari pemanggil, sesuai akses | Owner dan HRD di Data Karyawan, serta akun berstatus Pendaftar yang boleh mengajukan pendaftaran | Tidak, isian bersama untuk halaman detail/formulir | `p15a-hrd`, `p21b-hrd`, `p22-onboarding` mencakup alur |
| 18 | `_finance/pengaturan-wallet.tsx:228` · Pemetaan kategori Wallet | Kategori tersedia menurut jenis pemetaan dan nilai tersimpan | Owner | Tidak | `p44-pengaturan-wallet`, `p120-wallet-bilah`, `p120-finance-supplier-wallet` |
| 19 | `_finance/pengaturan-wallet.tsx:286` · Akun Wallet per outlet | Akun tersedia yang boleh dipetakan ke outlet | Owner | Tidak | `p37-pengajuan`, `p44-pengaturan-wallet`, `p120-wallet-bilah`, `p120-finance-supplier-wallet` |
| 20 | `_finance/dialog-tindakan-wallet.tsx:90` · Akun | `fin_wallet_p44_pilihan`, akun yang tersedia dan pilihan semula | Owner, Manager, Finance untuk supplier. Owner, Finance untuk transfer karyawan dan kompensasi | Ya | `p44-pemulihan-wallet`, `p57-transfer-karyawan` mencakup alur transfer |
| 21 | `_finance/dialog-tindakan-wallet.tsx:93` · Kategori | `fin_wallet_p44_pilihan`, kategori untuk tindakan ulang | Owner, Manager, Finance untuk supplier. Owner, Finance untuk transfer karyawan dan kompensasi | Ya | `p44-pemulihan-wallet`, `p57-transfer-karyawan` mencakup alur transfer |
| 22 | `head-office/pembayaran-supplier/dialog-bayar.tsx:180` · Akun sumber | Akun diizinkan dari `fin_pilihan_bayar` | Owner, Manager, Finance | Ya | `p14c-1-pembayaran`, `p14c-2-finance`, `p14c-4-pembayaran`, `p120-finance-supplier-wallet` mencakup dialog; belum ditemukan pemilihan akun eksplisit |
| 23 | `head-office/periode-gaji/rekap.tsx:87` · Outlet | Outlet yang muncul pada rekap gaji sesuai akses | Owner, Manager, HRD, Finance | Tidak | `p54-periode-gaji` mencakup rekap; tes filter yang ada memilih Status |

## Kandidat lain dalam audit

| Berkas:baris dan isian | Sumber dan alasan | Peran relevan | Di dialog | Tes terkait |
| --- | --- | --- | --- | --- |
| `outlet/bahan-baku/form.tsx:577,635` · Asal bahan dan Pilih barang CK | Asal bahan berisi dua tombol. Barang CK sudah punya popup dengan pencarian nama/SKU di `outlet/bahan-baku/pilih-barang-ck.tsx:77`. Tidak ditemukan dropdown dinamis pada form | Owner, Manager, Purchasing yang mengubah. Finance baca saja | Popup barang, ya | `p146-1b-bahan-stok` |
| `outlet/_produk/resep.tsx:352` · Satuan per bahan | Satuan aktif milik satu bahan Outlet, maksimal tiga menurut form Bahan Baku. Pemilih bahan dan Master Resep adalah popup tahap B | Owner, Manager. Purchasing baca saja | Tidak | `p146-produk`, `p181-b-popup-outlet` mencakup resep |
| `outlet/lapor-kerusakan/page.tsx:160` · Lokasi kerusakan | Tiga jenis tetap | Owner dan pelapor sesuai outlet sesi | Ya | `bug-81-dropdown-dalam-popup`, `p36-maintenance`, `p97-lapor-kerusakan` |
| `central-kitchen/purchase-order/isian-pembelian.tsx:163,518` · Sumber dan Satuan | Dua sumber tetap serta satuan spesifik per bahan | Peran pengubah PO/Faktur | Tidak | `p4-pembelian`, `p4-ui`, `faktur`, `p14z3-satuan-faktur` |
| `head-office/atur-rute/layar.tsx:84,91` · Hari dan Jenis jadwal khusus | Hari dan jenis tetap | Owner, Manager | Ya | `p38-checkpoint`, `p91-alur4`, `p91-rute-benturan` |
| `head-office/checkpoint/layar.tsx:197,351,675` · Alasan dan Penyebab keterlambatan | Daftar alasan pendek dan tetap | Owner, Logistik yang boleh mencatat | Ya | `p38-checkpoint`, `p42-checkpoint`, `p139-pengantaran-barang` |
| `head-office/data-karyawan/isian.tsx:73–74` · Provinsi dan Kota/Kabupaten | Kamus `karyawan-wilayah` dalam kode. Orchestrator menetapkan keduanya di luar lingkup | Pemohon perubahan data atau pendaftaran sesuai alur | Tidak pada formulir yang ditelusuri | `p15a-hrd` memilih Kota/Kabupaten |
| `head-office/data-karyawan/isian.tsx:75,77–79` · Ukuran seragam, Jabatan, Jenis kelamin, Jenis rekening | Daftar tetap | Peran pengubah bidang sesuai alur | Tidak pada formulir yang ditelusuri | `p15a-hrd`, `p21b-hrd` |
| `head-office/periode-gaji/rekap.tsx:89,91` · Jabatan dan Status | Jabatan diturunkan dari rekap tetapi dibatasi empat nilai oleh skema karyawan. Status berasal dari daftar tetap | Owner, Manager, HRD, Finance | Tidak | `p54-periode-gaji` |
| `outlet/faktur-pembelian/formulir.tsx:178,183,186` · Outlet, PO, Supplier | Tiga pemilih dinamis tambahan di luar daftar audit, ditunda untuk BUG-91–93 sesuai penugasan | Owner, Manager, Purchasing, Crew sesuai outlet sesi. Finance baca saja | Tidak | `p176d-faktur-outlet` memilih Supplier. `p181-b-popup-outlet` mencakup Faktur |

`ProductFilter` sudah memiliki kotak cari. Rentang lama `isian-pembelian.tsx:744–815` sekarang berisi popup/konfirmasi tahap C, bukan tambahan pemilih `Choice`. Pemilih Crew yang terkunci di navbar dan versi baca saja Produk tidak dihitung lagi. Tidak ditemukan kandidat tahap D di berkas Harga Saluran, Stok Terbuang, Kirim Mutasi, atau Seblak Berkah.

## Penerapan

- Ke-23 pemilih memakai `Pilihan cari` dengan label isian sebagai nama kotak cari. Panel memakai pola `Command` dari saringan CK. Opsi dicocokkan berdasarkan label dan dipilih berdasarkan ID, termasuk saat dua opsi memiliki label yang sama.
- Atur kategori…, Atur satuan…, dan Alamat lain… tetap tersedia saat hasil pencarian kosong. Semua Outlet bisa dicari dengan labelnya. Pilihan pendek tetap memakai pemilih yang sudah ada.
- Pemicu memakai gaya isian yang sama dengan pemilih biasa. Nama bahan panjang dalam baris PO CK tetap mengikuti aturan dua baris di HP. Uji keyboard dan fokus dialog dipusatkan pada Lapor Kerusakan, lalu uji alur pemilihan mencakup PO CK dan Bayar Supplier.
- Nama tombol untuk pembaca layar menyertakan label isian dan opsi aktif atau teks sebelum memilih. Audit aksesibilitas `p8c-prototipe` memeriksa kasus Pembeli dan Supplier.

## Selisih mockup yang dibaca

- Mockup ACC tab 4 memberi contoh isian cari dengan label spesifik, centang terpilih, keterangan SKU/satuan atau tanggal pada beberapa contoh, dan petunjuk tambahan pada keadaan kosong. Implementasi mencocokkan label yang sudah diterima pemilih dan menampilkan `Tidak ada hasil`. Pencarian PO CK memakai nomor yang sudah tersedia. Keterangan tambahan di contoh mockup tidak tersedia dalam opsi aplikasi.
- Acuan `acuan-p146` masih menunjukkan pemilih Supplier biasa di PO Outlet dan `PilihOutlet` biasa di Stok Opname. Isian Kategori dan Satuan Produk memakai pemilih acuan masing-masing. Acuan dibaca saja sesuai penugasan.

## Sisa untuk PM

- Faktur Outlet: Outlet, PO, dan Supplier pada `apps/web/app/outlet/faktur-pembelian/formulir.tsx:178,183,186` ditunda untuk menghindari bentrok dengan BUG-91–93.
