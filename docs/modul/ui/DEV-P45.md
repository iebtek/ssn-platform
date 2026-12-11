# DEV P45 — Konsistensi tabel aplikasi

## Aturan ⋯

- Purchase Order dan Faktur Pembelian menghitung **Lihat detail** bersama aksi lain. Semua baris memakai ⋯ bila ada baris dengan tiga aksi atau lebih, termasuk baris Void. Menu Void mempertahankan aksi cetak dan WA bila sudah tersedia untuk peran dan dokumen itu.
- Penjualan ke Outlet, Maintenance, Verifikasi Pengajuan, Laporan CheckPoint, serta Stok Opname dan Stok Terbuang memakai satu aturan per daftar dan per peran. Pencarian, filter, dan pagination tetap menampilkan pola aksi dari kumpulan baris yang dimuat. Aksi yang tidak berlaku tidak masuk menu.
- Pada Laporan CheckPoint, **Lihat** pindah dari tombol tanggal ke kolom Aksi. **Tolak**, **Setujui**, dan centang massal tetap dapat dipakai sesuai aturan sebelumnya. Di Stok Opname dan Stok Terbuang, pembungkus menu dari Inventori Stok sekarang memakai **AksiBaris** dan mempertahankan tautan detail.
- Daftar Acuan Produksi tetap memakai ikon karena **Lihat** dan **Hapus** saling eksklusif dan hanya ada satu aksi tambahan. Ambil Barang juga tetap memakai ikon karena kedua cabang memberi maksimal dua aksi. **+N lainnya** membuka rincian isi sel Barang. Inventori Stok utama tetap memakai ikon Lihat stok karena aksi per baris hanya satu.
- Pengajuan Saya tetap menampilkan Lihat. Pada daftar Verifikasi Pengajuan jumlah aksi dihitung untuk seluruh daftar. Cabang tampilan Finance pada komponen bersama tetap memakai perilaku sebelumnya sesuai batas P44.

## Tabel bertab dan filter

- Atur Rute memakai tab garis bawah **Hari rute** dan **Pengecualian rute**. Komponen daftar **TabelCK** menampilkan satu tabel aktif, dengan satu bilah di atas tab. Isi **Kolom**, aksi Tambah, preferensi kolom, dan halaman mengikuti tab aktif. Urutan mengacu ke contoh tabel bertab di design system hub. Kontrol pencarian yang sudah ada dipertahankan.
- Audit pemilih tab menemukan tab lain pada kartu ringkasan seperti Maintenance, CheckPoint, dan Faktur Pembelian. Kartu tetap tampil terpisah sesuai keputusan 110. Penjualan punya daftar utama dan tabel isian/rincian nota atau dialog. Data Karyawan punya satu tabel Riwayat serta pembanding resign di dialog. Keduanya tidak membutuhkan tab daftar tambahan.
- Rentang grafik Beranda CK sekarang memakai tab garis bawah shadcn yang juga dipakai Atur Rute. Rentang, angka dan pengelompokan grafik tetap memakai data yang sama. Di Dokumen, pilihan Perubahan kecil/penting adalah isian dialog Atur Dokumen. Kategori, Berlaku untuk, dan Status tetap filter daftar.

## Toggle

**Wajib konfirmasi baca** pada Broadcast, **Bisa dijual ke Outlet** pada Bahan Baku, dan **Menyusut** saat mengubah Acuan Produksi memakai Switch bersama, mengikuti pola Diambil tim Logistik pada Faktur Pembelian. Centang pilihan baris, hari, penerima dan konfirmasi tetap mengikuti fungsi masing-masing.

## Sisa untuk PM

- Sebagian tabel kartu ringkasan dan tabel isian memakai judul Aksi yang hanya terdengar oleh pembaca layar. Contoh di `_bersama/kartu-ringkas-bertab.tsx` dan `bahan-baku/form.tsx`. P45 mempertahankan pola tersebut.
- Area Wallet, Laporan Pembayaran, dan Kompensasi Finance ada di P44. Tinjau CI cabang dan uji Owner menggunakan daftar cek di QA P45.

## Perbaikan CI 48675400624

- Penjaga keseragaman masih mewajibkan ikon Lihat langsung untuk semua baris Void. Untuk daftar yang memakai aturan P45, tes sekarang memeriksa satu ⋯ per baris saat mode menu aktif dan memastikan **Lihat** tersedia di dalam menu baris Void. Daftar bermode ikon tetap diperiksa seperti sebelumnya.
- Tes urutan visual dan fokus Acuan Produksi masih menunggu checkbox Menyusut sampai batas 120 detik. Locator sekarang menunjuk Switch Menyusut dan tetap memeriksa urutan Takaran → Menyusut → Hapus.

## Tinjauan kedua

1. P5 menguji ikon **Lihat detail** pada daftar yang dimuat ulang dengan satu dokumen Void. P36 membatasi daftar Manager ke laporan skenarionya. P38 membatasi daftar CheckPoint ke catatan skenarionya. Kedua tes memeriksa ikon langsung setelah semua baris di daftar uji memiliki maksimal dua aksi, dan tetap memeriksa ⋯ pada status yang memiliki tiga aksi.
2. Menu Stok Opname dan Stok Terbuang kembali memakai atribut `title` **Aksi + nomor dokumen** serta `aria-label` sesuai nama tautan menu. Tautan tetap membuka dokumen yang sama.
3. `TabelCK` menyimpan kolom yang disembunyikan per tab. Tab yang belum pernah dibuka dimulai dari `kolomTersembunyiAwal` dan tab yang pernah dibuka memakai pilihannya sendiri, termasuk pilihan menampilkan semua kolom.
