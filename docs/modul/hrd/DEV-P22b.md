# DEV P22b — Kartu ringkasan dan Onboarding

- `KartuRingkasBertab` mengambil pola tab, fokus keyboard, penyimpanan tab, dan kerangka dari Ringkasan Faktur. `TabelKartuRingkas`, `AksiKartuRingkas` dan `CatatanKartuRingkas` mengambil bentuk tabel laptop, daftar HP, aksi teks, dan catatan dari kartu PO belum difakturkan. Keduanya memakai tabel dasar bersama tanpa pagination. Props `RingkasanFaktur` tetap.
- Pembungkus dan semua panel memakai `bg-card`, mengikuti ralat desain. Panel lepas dari gradasi, garis, dan bayangan sendiri saat berada di dalam tab. Kartu PO mempertahankan pesan kosong dan tautan untuk PO yang lebih lama.
- Kedua tab berbagi lebar kepala yang diukur dari teks acuan dengan ukuran huruf normal. Faktur mengambil acuan dari tab PO dan Data Karyawan dari tab Perlu pengganti. Kolom kepala dapat menyusut dan keterangan dapat membungkus. Bilah tetap di awal kolom berikutnya. Pada catatan, ikon sejajar dengan awal teks dan titik ikut tautan dalam satu kelompok tanpa pemenggalan.
- Daftar Cek harga di HP memakai baris setinggi isi. Keterangan supplier dapat membungkus dan aksi Cek harga, Buka, dan Tidak perlu memakai tinggi minimal 36 px dari `AksiKartuRingkas`. Kolom Umur memakai lencana bersama PO dengan ambang lebih dari dua hari untuk Faktur. Teks Yang beda memakai tooltip dari sel tabel bersama. Daftar HP untuk PO tetap memakai tinggi dan pemotongan teks sebelumnya.
- Ringkasan Data Karyawan memakai varian `Status` bersama. `namaLokasi` menampilkan nama lokasi HO langsung agar awalan `HO-` tidak ditambahkan. Nama tab pendek di HP, tanggal menampilkan tahun hanya jika berbeda dari tahun saat ini di WIB, dan catatan SOP digabung di bawah tabel ketika terbuka. Tiap tab kosong mempertahankan angka, bilah, dan legenda dengan tombol lipat disembunyikan.
- Detail mengikuti mockup `a-detail` dan `a-detail-sop`. Bulatan nomor dan centang sama besar. Pada langkah baca kosong, pesan kecil berada di bawah nama dan aksi Atur dokumen memakai tombol outline kecil seperti Lihat SPK. Tindakan, dialog, dan hak akses tetap memakai alur P22.
- Dokumen menghapus tombol pintas Template SPK. Kategori Template dan pengaturan melalui baris dokumen tetap tersedia. Perubahan ini tidak memerlukan migrasi.

## Sisa untuk PM

Gradasi pink masih menjadi bawaan `KartuRingkasHariIni` di luar pembungkus tab. Pemakai yang masih pink dan berada di luar revisi ini.

- `apps/web/app/central-kitchen/purchase-order/daftar.tsx:134` — PO belum difakturkan tanpa tab.

- `apps/web/app/central-kitchen/stok-opname/kartu-opname-hari-ini.tsx:83` — Opname hari ini.
- `apps/web/app/central-kitchen/log-produksi/kartu-produksi.tsx:96` — Produksi hari ini.
- `apps/web/app/_finance/kartu-jatuh-tempo.tsx:13` — Jatuh tempo.
- `apps/web/app/_finance/laporan-pembayaran.tsx:83` — Dibayar.
