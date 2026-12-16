# DEV P102 · Wallet dan menu Finance

## Perubahan

1. Pembayaran Supplier, Transfer karyawan dan Pengaturan Wallet memakai kotak `WalletTerputus` dengan warna peringatan dari tema. Kotak mengikuti pola ikon dan isi pada kartu peringatan Pembayaran Supplier. Di dua halaman transaksi, Owner mendapat tautan ke bagian Sambungan. Posisi tautan sejajar di laptop dan berada di bawah teks di HP. Pengaturan Wallet mengikuti keputusan PM dan menampilkan langkah sambungan langsung.
2. Label sambungan memakai `Status` dengan pola status berikon yang sudah dipakai Transfer karyawan. Status transaksi Wallet di Transfer karyawan dan Laporan Pembayaran ikut memakai `Status` melalui `StatusWallet`.
3. Kartu Sambungan tetap terpisah. Kartu Akun/Kategori meniru tab garis bawah, filter dan pilihan Kolom dari Transfer karyawan dan Pengaturan jadwal. Tab Akun mempertahankan `Pilihan` dari Pengaturan Wallet P44 untuk masing-masing outlet, serta `Switch` yang sama dengan susunan dua akun supplier per baris. Tab Kategori memakai satu `TabelCK`. Bilah filter berada di atas tab seperti Transfer karyawan.
4. Kompensasi dihapus dari menu Finance. Konstanta `alamatKompensasiFinanceLama` dan pemetaan di `areaHalaman` mengikuti pola alamat CheckPoint lama, sehingga akses memakai hak Transfer karyawan dan halaman pengalih tetap hidup. Design hub memuat pola kotak, status, tab, dan acuan Transfer karyawan.

## Penyimpanan

Akun memakai `hrd_m2_wallet_simpan`. Saat izin akun supplier dan pemetaan outlet sama-sama berubah, satu panggilan menyimpan keduanya bersama. Tab Kategori menyimpan ID lewat `fin_simpan_kategori_wallet` per jenis seperti P44. Jika supplier sudah tersimpan dan transfer gagal, hanya perubahan transfer yang menunggu untuk dicoba lagi. Pencarian mencakup nama supplier, jenis transfer, dan nama kategori. Aturan kategori hilang, pesan validasi, dan hak Owner tetap memakai perilaku P44. Fungsi server dan migrasi tidak berubah.

## Audit pemakai Kompensasi Finance

| Pemakai | Tindak lanjut |
| --- | --- |
| `apps/web/app/gaya/workspaces.ts` | Hapus dari grup Finance. Entri Pengajuan di Crew tetap ada. |
| `apps/web/app/head-office/kompensasi/page.tsx` | Pertahankan pengalihan ke tab Kompensasi. |
| `tests/area.spec.ts` | Sesuaikan harapan menu Finance Owner dan Manager. |
| `tests/p37-pengajuan.spec.ts`, `tests/p40-kompensasi-wallet.spec.ts`, `tests/p76-reset-filter.spec.ts`, `tests/p89-matriks-bulan.spec.ts` | Tes memakai alamat Finance lama untuk alur atau akses. P102 menambah cek pengalihan dan mempertahankan alamat itu. |
| `docs/panduan/design-system/tabel.html` | Ganti rujukan contoh tabel ke Transfer karyawan (tab Kompensasi). |
| `docs/modul/hrd/PRD-M2.md:50` | Masih menyebut Kompensasi di Finance. PM yang menyelaraskan PRD. |
| `docs/modul/hrd/DEV-P88.md` | Catatan histori pengalihan, sesuai perilaku yang dipertahankan. |
| Pemberitahuan | Pencarian alamat menu lama dan rujukan Transfer karyawan pada kode pemberitahuan tidak menemukan pemakai yang harus dialihkan. |

## Sisa untuk PM

Selaraskan `docs/modul/finance/PRD.md:158` dengan pengaturan kategori P44, dan `docs/modul/hrd/PRD-M2.md:50` dengan letak tab Kompensasi. Peninjau kedua perlu memeriksa perubahan aplikasi sebelum gabung. Jika P101 lebih dulu digabung, sinkronkan dengan merge `origin/main` sesuai AGENTS.md.

## Tindak lanjut CI 49672051676

Tes menu P35 masih mengharapkan tautan Kompensasi Finance untuk Owner, Manager, dan Finance. Cek sidebar kini mengharapkan tautan itu hilang. Cek akses langsung, pengalihan dan tab Kompensasi tetap berjalan. Timeout tes antrean CheckPoint di WebKit ditangani lewat sinkronisasi dari `origin/main` yang sudah memuat perbaikan P97 (`fe3ce6d3`).

## Simpan Sambungan lintas tampilan

Migrasi `20261221010510` menambah aksi `sambungan` di wrapper `hrd_m2_wallet_simpan`. Wrapper membaca izin akun supplier dari server setelah mengambil kunci transaksi yang juga dipakai Simpan Akun. Aksi Sambungan hanya mengambil token dari payload dan mempertahankan pemetaan outlet saat ini. Validasi dan penyimpanan token menggunakan operasi yang sudah ada. Aksi lama `simpan`, `outlet`, dan `putuskan` serta hak Owner tetap berlaku. Isian token kosong tidak mengirim permintaan simpan.

Setelah peluncuran, muat ulang halaman Pengaturan Wallet yang masih terbuka dari versi sebelumnya. Layar lama masih memakai aksi `simpan` dengan daftar akun klien. Setelah halaman dimuat ulang, kartu Sambungan memakai aksi `sambungan`. Aksi tersebut menolak token yang hilang dengan galat validasi yang sama seperti token kosong.
