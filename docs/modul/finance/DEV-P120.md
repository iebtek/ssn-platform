# DEV P120 · Pembayaran Supplier dan Pengaturan Wallet

## Perubahan

1. Pembayaran Supplier memakai satu entri Finance. Siap dibayar menjadi awal untuk Owner, Manager, dan Finance. Purchasing langsung ke Laporan tanpa pemasangan tampilan atau pengambilan daftar Siap dibayar. Bilah cari, filter, dan Kolom mengikuti pola Atur rute dan Pembayaran karyawan melalui `TabelCK`. Kartu Jatuh tempo dan Dibayar memakai `KartuRingkasHariIni`. Aksi Lihat mengikuti Faktur Pembelian.
2. Rute lama adalah halaman ekspor statis yang mengganti entri riwayat setelah pemeriksaan akses. Pintu yang sama mengenali rute ini saat memulihkan tujuan masuk. Daftar izin parameter mempertahankan semua nilai Supplier, Metode dan Wallet. Tautan dari dan ke Faktur mempertahankan amplop `asal`, `id`, dan `laporan`. Filter Laporan memakai URL supaya pencarian, pagination, muat ulang, dan riwayat browser memakai nilai yang sama.
3. Varian bantuan `WalletTerputus` memakai `Popover` dan `Tooltip` di banner Pembayaran Supplier bagi Owner. Pola fokus mengikuti popover daftar Faktur P103. Pemanggil Pembayaran karyawan masih menggunakan tautan teks dari komponen yang sama.
4. Pengaturan Wallet memakai satu kartu dengan tab Sambungan, Akun dan Kategori. Tab tingkat kedua memakai pola tab garis Atur rute. `BilahAksi` mengikuti pola aksi utama dan destruktif dari Hub. Putuskan hanya muncul saat Tersambung dan masuk Lainnya di HP. Ikon colokan dicatat di Hub sebagai usulan. Draf Akun dan Kategori tetap tersedia saat berpindah tab. Pesan sebelum Simpan menyebut jenis yang ikut disimpan. Simpan kategori tetap menyimpan Supplier lalu Karyawan dan mempertahankan draf Karyawan bila tahap kedua gagal.
5. Form Supplier memakai `Pilihan` dengan opsi nonaktif. Opsi yang sudah ada memakai label “Sudah ada”. Setiap anggota kelompok historis diberi penanda “Ganda, hapus salah satu”. Validasi saat menerapkan dan saat menyimpan dievaluasi dari draf saat ini. Urutan QRIS, Transfer, Tunai tetap dipakai.

## Migrasi dan akses

`20261221010605_ck_supplier_metode_satu_jenis.sql` mengganti fungsi simpan metode. Audit penulisan menemukan satu pemanggil aplikasi melalui `public.ck_simpan_supplier`. Tabel aktif dan riwayat tetap dilindungi RLS dan tanpa hak tulis langsung bagi akun aplikasi. Foto QRIS, jenis, kepemilikan ID, jejak pelaku serta audit tetap diperiksa. Tidak ada pemindahan data dan tidak ada indeks unik baru.

Fungsi mengunci baris Supplier sebelum memeriksa revisi terakhir dari riwayat. Form mengirim `revisi_metode_bayar` pada kiriman daftar metode lengkap. RPC meminta muat ulang bila revisi berubah sejak formulir dibaca. Revisi untuk daftar tanpa riwayat adalah 0. Edit atribut saja tidak mengirim daftar metode. Duplikasi hanya diperbolehkan jika setiap anggota menggunakan ID lama dengan jenis yang sama. Seluruh penyimpanan, termasuk perubahan atribut Supplier, batal bila pemeriksaan metode gagal.

## Sisa untuk PM

- Koreksi PRD Finance §1, §4, dan §5.6 untuk menu dan tab aktif serta akses baca Laporan bagi Purchasing. §6 perlu mencerminkan keputusan PM bahwa Owner dapat mengubah kategori Wallet untuk Supplier dan Karyawan, sesuai P44 dan P120.
- Periksa ulang nomor migrasi terhadap `origin/main` saat mau gabung. Nomor terakhir yang terlihat sebelum implementasi dan pemeriksaan ulang adalah `20261221010604`.
- Ikon colokan menunggu keputusan Owner. Hub sudah mencatat usulannya.

## Koreksi review P120

Review menemukan `BilahAksi` Wallet memakai margin negatif bawaan komponen acuan pada HP. Akibatnya bilah tetap berada di dasar kartu, tetapi tombol Simpan keluar 4 px dari batas kiri kartu. Koreksi lokal di `_finance/pengaturan-wallet.tsx` meniadakan margin dan padding horizontal pada dua pemanggil BilahAksi Wallet di bawah breakpoint HP. Pada laptop, kelas md tetap memakai lebar kartu acuan. Komponen bersama tidak diubah.
