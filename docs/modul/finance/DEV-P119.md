# DEV P119 · Pembayaran karyawan

- Menu Finance, beranda, pencarian dan jejak halaman memperoleh label dari `workspaces.ts`. `menuPath` memetakan label ke `/head-office/transfer-karyawan/`. Pengalihan Kompensasi mempertahankan parameter dan memilih tab Kompensasi. Periode gaji meneruskan bulan dan tahap. Pengaturan Wallet memakai label yang sama pada baris dan filter Jenis.
- Kelima tab memakai kalender WIB. Pilihan bulan eksplisit dibawa saat berganti tab. Banner memakai dua bacaan yang sama dengan daftar gaji dan menghitung baris TF 1 serta TF 2 dengan nominal positif dan status Belum dibayar. Pemuatan banner berjalan terpisah dari tabel dan dapat dicoba ulang. Tautan membuka tahap yang sesuai dengan filter Belum dibayar serta pencarian, filter lain, dan halaman yang sudah direset.
- Aksi Bayar mengikuti menu titik tiga dan ikon Wallet yang tersedia. Freelance Rp0 menampilkan aksi nonaktif dengan alasan langsung di sel Aksi. Di HP, tombol memakai ikon Wallet dengan nama aksesibel Bayar, mengikuti mockup. Lebar kolom Nama pada layar ini memberi ruang bagi lencana Status dan kolom Aksi yang menempel. Riwayat dan tindakan pemulihan tetap tersedia jika ada.
- Periode gaji memakai satu hasil permintaan per bulan untuk langkah aktif, Ringkasan periode, dan Temuan. Header dan pemilih bulan tersedia selama memuat. Kartu dan tabel memakai komponen ringkasan yang sudah dipakai layar ini.
- Dialog meniru kaki `DialogFooter` dari alur pembayaran karyawan dan area isi bergulir dari `DialogBukti`. Penerima, nominal, dan susunan kontrol mengikuti mockup. `PilihBerkas` mengacu pada pemicu input tersembunyi dari Acuan Produksi dan `TeksKetuk` dari tabel bersama. Pemanggil menyiapkan blob bukti sebelum tombol utama aktif. Foto memakai pengecilan yang sudah ada dan pilihan diunggah tanpa pengolahan kedua. Retry memakai ID kiriman serta jalur bukti yang sama selama berkasnya sama. Hub mendokumentasikan keadaan, fokus, dan banner.
- PM menyetujui perubahan langsung pada kontrak tampilan P37 dan nama pencarian P44. Pengujian server tetap memakai pgTAP P57 dan P58. Skema, fungsi server, kategori Wallet, serta peran mengikuti kontrak yang sudah ada.

## Koordinasi menu

Perubahan menu bersama terbatas pada label dan pemetaan rute Pembayaran karyawan. P120 melanjutkan dari hasil gabung P119 untuk susunan menu Finance dan akses Laporan Pembayaran. P123 melanjutkan dari hasil gabung sesuai dependensi brief untuk warna terkait.

## Sisa untuk PM

- Central Kitchen mencakup `acuan-produksi/impor.tsx:87`, `bahan-baku/impor.tsx:43`, `faktur-pembelian/foto-nota.tsx:110` dan `:121`, `log-produksi/foto-qc.tsx:67`, `stok-terbuang/foto.tsx:86`, dan `supplier/metode.tsx:118`.
- Head Office mencakup `broadcast/page.tsx:122`, `checkpoint/bukti.tsx:54`, `data-karyawan/form-pengajuan.tsx:107`, `maintenance/tampilan.tsx:45`, `pembayaran-supplier/dialog-bayar.tsx:192` dan `:193`, serta `pengaturan-jadwal/omzet.tsx:166`. Outlet meliputi `pengajuan-saya/formulir.tsx:162`. Kamera, impor, pilihan banyak berkas, dan keluaran Supplier perlu dinilai per alur.
- Halaman pendamping Hub `tombol-aksi.html:7`, `tabel.html:15`, dan `status.html:3` masih memiliki rujukan nama lama. Indeks Hub yang ditetapkan brief sudah memakai nama baru.
