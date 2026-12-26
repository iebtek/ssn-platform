# DEV P165 · Penyelarasan tampilan tahap 1

- Token huruf perangkat ditetapkan di tema UI. Gaya isian memakai satu aturan untuk ukuran huruf, sudut, garis, bayangan dan fokus. BilahFilter memasang ikon Cari sekali untuk TabelCK, DaftarInduk, DaftarDokumen dan pemakai langsung. Pengajuan saya, Data Karyawan, Supplier dan daftar lain yang memakai bilah itu ikut mendapat ikon.
- Komponen Input, InputAngka, Textarea, pemicu Pilihan, tanggal, jam, bulan, pemilih yang bisa dicari, filter, Kolom, dan unggah berkas bersama mengikuti gaya baru. Kontrol pagination setinggi 36 px sehingga satu baris dengan pemilih jumlah. Isian di sel tabel geser tetap minimum 44 px pada HP.
- Buat pengajuan di Pengajuan saya memakai pola DropdownMenu yang sudah ada, dengan chevron dan palet kotak ikon dari acuan. Popup mempertahankan pola P163, dengan kisi dua kolom dari mockup untuk rentang tanggal Tidak masuk dan jam Masuk sebagian. Kartu aturan mengikuti kotak sidebar di mockup. Bukti foto mengikuti pola PilihBerkas dengan status dan hapus per foto.
- Popup Pengajuan saya tetap memfokuskan X saat buka dan menonaktifkan X ketika kirim. Banding dari Riwayat absen tetap memfokuskan Alasan. Pemicu tanggal bersama digunakan di semua keadaan. P165 mengirim Sampai hanya untuk Tidak masuk.
- Migrasi P165 menjaga hak akses, urutan penguncian periode, dan fungsi penyimpanan yang sudah ada. Validasi rentang ada di depan penguncian untuk Masuk sebagian dan Lembur. Tanggal identik dan Sampai yang tidak dikirim diterima. Migrasi hanya mengganti fungsi, tanpa memperbarui baris lama.
- Peraga Design Hub mengikuti waktu CSS aplikasi. Gaya masuk dropdown 140 ms, dialog 160 ms, lembar bawah HP 200 ms, dengan penutupan langsung serta dukungan pengaturan Kurangi gerakan. Hub mencatat pengecualian fokus dan X untuk Popup Pengajuan.
- Petunjuk Cari di Data Karyawan menjadi “Cari nama…” agar utuh di HP setelah ditambah ikon. Nama aksesibel tetap menyebut nama dan ID.

## Koreksi 1

- Kepala Pengajuan saya mengikuti baris judul dan tombol dari mockup. Pada HP judul 20 px. Cari dan teks di dalam isian tetap 16 px pada HP. Tombol filter, Kolom dan bulan memakai 13 px dengan ikon 14 px. Pemicu tanggal dan tombol popup utama memakai 13,5 px.
- Opsi <code>tanpaIkon</code> pada <code>TombolAksi</code> dipakai untuk Batal di popup ini. Opsi <code>tanpaCentang</code> pada <code>ToggleGroupItem</code> dipakai untuk Sakit dan Izin pribadi di popup ini. Nilai terpilih tetap memiliki penanda warna dan status aksesibel.
- Keterangan dan Alasan memakai petunjuk dari mockup. Unggahan melaporkan jumlah dari batas tiga foto. Fokus awal di X ditandai sampai navigasi Tab dimulai. Saat kembali ke X dengan keyboard, cincin fokus tampil.

## Lanjutan menu samping setelah P164

- Setelah merge origin/main yang membawa P164, menu terbuka semua workspace memakai item 36 px di laptop dan 44 px di HP. Label grup 12 px dan tinggi 18 px. Jarak antargrup 12 px. Item aktif memakai latar aktif, tebal 600, dan garis kiri 3 × 22 px.
- Perubahan diterapkan lewat kelas navigasi bersama, sehingga Crew, Outlet, Central Kitchen, dan Head Office memakai ukuran yang sama. Menu ciut laptop tetap mempertahankan rail 32 px. Menu Outlet memakai aturan yang sama tanpa pengecualian.
- Contoh pembanding yang dipakai adalah menu samping pada mockup Owner. P137/P164 menguji daftar dan tautan semua workspace, sedangkan tests/p165-menu-samping.spec.ts mengukur menu bersama pada 360 dan 1280 px dalam tema terang dan gelap serta membuat 8 screenshot banding.

## Sisa untuk PM

- **Tes lokal `p136-tabel-geser.spec.ts` (stok-terbuang, 360 px):** satu assertion `toBeInViewport({ ratio: 1 })` pada `p.border-destructive` mendapat rasio `0.96875`. Tidak diubah di Koreksi 2 karena berada di luar wilayah perbaikan P165 dan perlu ditinjau bila CI ikut gagal di sana.
- Tidak ada sisa menu samping untuk bagian lanjutan ini.
- Tahap 2 mencakup saringan dan cari lokal seperti [PO](../../../apps/web/app/central-kitchen/purchase-order/filter.tsx), [Kolom Inventori CK](../../../apps/web/app/central-kitchen/inventori-stok/kolom.tsx), [Cari barang Opname](../../../apps/web/app/central-kitchen/stok-opname/isian-stok.tsx#L389), [Atur Produk Rencana dan Log](../../../apps/web/app/central-kitchen/rencana-produksi/atur-pilihan.tsx#L38), [demo Stok](../../../apps/web/app/gaya/stock-table.tsx#L99), serta unggah lokal seperti [Impor Bahan Baku](../../../apps/web/app/central-kitchen/bahan-baku/impor.tsx#L43) dan [Foto QC](../../../apps/web/app/central-kitchen/log-produksi/foto-qc.tsx#L67). Daftar pemakai tahap 2 ada di AUDIT-ISIAN.

## Koreksi 2 (pasca-merge P146 Produk & CI 51879260551)

- Migrasi P165 diganti nomornya dari `20261227020000` ke `20261227030000` (`git mv`) agar tidak bentrok dengan rentang nomor migrasi P146 Produk di `main`.
- Fixture `tests/p54-kunci-bersamaan.mjs` memakai `rincian: "tidak_masuk"`, `sebab: "pribadi"` dengan rentang historis tiga bulan yang sama (`2003-01-31` s.d. `2003-03-01`, 30 hari, urutan kunci Februari lalu Maret tetap diuji). Karena `hrd.p48_kunci_bulan_aktif` hanya menerima tanggal `<= hari ini` sementara `tidak_masuk` tunduk pada `batas_sesudah`, tes sementara melonggarkan `hrd.pengaturan_pengajuan.batas_sesudah` lalu mengembalikannya di `finally`.
- `tests/p165-menu-samping.spec.ts` selalu menjalankan seluruh pengukuran menu dan pemilih workspace, tetapi bagian pemuatan mockup di luar repo dan penimpaan PNG ter-commit hanya berjalan bila `process.env.P165_BUKTI` diisi.
- Kolom `Penyesuaian Harga Satuan` pada `apps/web/app/central-kitchen/faktur-pembelian/layar-cek-harga.tsx` diberi lebar `sm:w-40` sehingga tidak lagi melebar melewati 1/4 lebar tabel pada font Linux (`Arial`, `Liberation Sans`, `DejaVu Sans`) sambil menjaga lebar isian 96 px dan `jarakKanan` 6 px.
- Pemilih workspace di menu samping (`apps/web/app/globals.css` dan `apps/web/app/gaya/navigation.tsx`) disamakan dengan mockup: kotak latar `--card` bergaris `--border`, kotak ikon `30×30` berlapis `--sidebar-accent` dan ikon `--sidebar-accent-foreground`, serta panah kecil `14 px`. Ikon tiap workspace tetap. Pada mode ciut, `chooser` tetap `36×36` dan sejajar dengan kotak ikon agar `tests/gaya.spec.ts` tetap lulus.
- Utilitas `rupa-isian` di `apps/web/app/globals.css` ditingkatkan spesifisitasnya untuk `[aria-invalid="true"]` dan pembungkus `:has([data-slot][aria-invalid="true"])` serta menyetel `--ring: var(--destructive)` sehingga garis tepi tetap merah saat difokus baik di tema terang maupun gelap.
