# Brief P3/P4/P5 Tambahan 4 — Tinjauan owner kedua (27 Nov)

> Dari PM, 27 Nov 2026. Untuk C#1 (P3 + komponen bersama), C#2 (P4), C#3 (P5). Lanjutan Tambahan 3 (`P345-tinjauan-owner-27nov.md`, aturan U1–U9 tetap berlaku kecuali diubah di sini).
> **Ketiga cabang sudah digabung ke main** (commit `25c373e`). Mulai dari main terbaru: `git fetch origin && git checkout -B codex/pN origin/main` di worktree masing-masing.
> Gambar owner: `docs/modul/produksi-ck/referensi-owner-tinjauan-27nov-b/` (nama berkas = butir).
> CI tidak lagi berjalan otomatis di cabang (lihat AGENTS.md): wajib lolos tes lokal sebelum push.

## Aturan bersama baru [U] — berlaku di semua layar dan jadi aturan tetap

- **U10. Tombol per status dokumen** (owner, berlaku PO, Faktur, Stok Opname, Stok Terbuang dan dokumen berikutnya; `p4-2d-*.png`, `p5-3g-*.png`).
  - **Draf**: tombol bawah hanya **Hapus**, **Ubah**, **Simpan Final**. Hapus = hapus permanen dokumen draf (draf belum mengikat stok) dengan popup konfirmasi; nomor yang sudah terbit tidak dipakai ulang. Simpan Final tetap dengan popup konfirmasi. Tidak ada Cetak, Void, Buat Faktur, atau Tutup.
  - **Final** (Menunggu, Diproses, Diterima, Tersimpan): Void (dengan alasan), plus Cetak (PO) dan Buat Faktur Pembelian (PO Menunggu/Diproses). Void hanya untuk dokumen final.
  - **Void**: tanpa tombol aksi (Cetak PO boleh tetap).
  - Tombol "Tutup" dihapus di semua detail (tautan Kembali U2 sudah ada). Menu Aksi di daftar mengikuti aturan yang sama per status.
  - Jawaban PM (PRD keputusan 154): U10 menggantikan keputusan 117 dan aturan lama "draf boleh di-Void"; fungsi Void di database juga menolak draf. Hapus Draf boleh oleh peran yang boleh Void (Owner, Manager, Inventory). Salin teks PO tetap di Tindakan.
- **U11. Detail dokumen tersimpan = baca saja** (`p4-2b-*.png`). Semua isian, termasuk Catatan, tampil nonaktif (gaya isian disabled prototipe, tanpa cincin fokus, tidak bisa diketik). Mengubah hanya lewat Ubah (Draf).
- **U12. Catatan di dalam kartu, isian putih** (`p4-2a-*.png`, `p5-3e-*.png`). Catatan berada di kartu sendiri seperti kartu bagian lain (border + latar kartu prototipe), judul "Catatan". Semua isian (input, textarea, pilihan) berlatar putih di atas kartu abu-abu, terang dan gelap mengikuti token prototipe. Cetak PO: isi catatan diberi judul kecil **"Catatan:"** di atasnya (`p4-2c-*.png`).
- **U13. Pemilih rentang tanggal versi 2** (mengganti tampilan U8; acuan Majoo `p5-3a-acuan-majoo-filter-tanggal.png`, warna merah kita).
  - Tombol pemicu: ikon kalender + teks rentang ("1 Nov 2026 – 30 Nov 2026"), atau "Tanggal" saat kosong.
  - Popover laptop: **pilihan cepat sebagai daftar vertikal di kiri** (Hari Ini … Bulan Lalu, yang aktif tersorot), garis pemisah, lalu 2 kalender dengan panah bulan di kiri-atas dan kanan-atas; tanggal di luar bulan abu.
  - Rentang: tanggal awal dan akhir berupa lingkaran merah penuh, hari di antaranya pita merah muda menyambung (ujung membulat), bukan kotak merah penuh per hari.
  - Kaki: teks rentang lengkap kiri ("01 November 2026 - 30 November 2026"), kanan Batal + Terapkan; "Hapus filter" (tautan) hanya di daftar yang bawaannya semua tanggal.
  - HP: 1 kalender; pilihan cepat jadi baris geser horizontal di atas kalender.
- **U14. Tidak ada pilihan bawaan browser** (`p5-3d-*.png`). Semua `<select>` bawaan (Baris per halaman, Kategori, Satuan, Supplier, Bahan, dsb.) diganti komponen Select prototipe (`gaya/b/_ui`), panah rata tengah vertikal, daftar pilihan bergaya prototipe, bisa dipakai keyboard.
- **U15. Breadcrumb**: semua bagian kecuali yang terakhir bisa diklik. "Central Kitchen" → Beranda Central Kitchen; grup ("Stok", "Pembelian", "Produksi") → **menu pertama grup itu** (owner 2 B), mis. Pembelian → Purchase Order (`p4-2e-*.png`).
- **U16. Menu samping hanya berubah saat ikonnya diklik** (`p5-3f-*.png`). Buka/tutup menu samping di laptop hanya lewat tombol ikon; status tersimpan dan tetap sama saat pindah halaman, buka detail, atau muat ulang. Di HP menu samping tetap berupa laci yang tertutup setelah memilih menu.
- **U17. Kolom Aksi** (owner 6 B, mengganti U9 untuk daftar dokumen): maksimal **2 aksi → tombol ikon** (ghost, `aria-label` + tooltip berisi nama aksi); **3 aksi atau lebih → menu ⋯**. Ditentukan per tabel dari jumlah aksi terbanyak di tabel itu supaya semua baris seragam. Daftar Stok tetap ikon mata.
- **U18. Nama barang maksimal 30 karakter** (owner; data 155 barang: 90% ≤ 26 karakter, terpanjang 36). Berlaku untuk bahan dan produk **baru** atau yang namanya **diubah**, di form dan impor (laporan impor menulis alasan "Nama lebih dari 30 karakter"). Nama lama yang lebih panjang tetap sah selama tidak diubah. Penegakan di fungsi simpan/impor database dan di form (penghitung karakter `12/30`); bukan constraint tabel. Kolom Nama di tabel dibatasi lebarnya dan teks panjang turun ke baris kedua, tidak melebarkan tabel.
  - Jawaban PM (PRD keputusan 155): **impor awal data lama tidak dibatasi**. Bila tabel bahan/produk CK masih kosong saat fungsi impor mulai, nama > 30 karakter diterima (owner: nama lama "terlanjur, gpp"); impor berikutnya dibatasi. Target 122 bahan dan 52 produk tetap.
- **U19. Jarak tepi tabel** (owner 27 Nov, `referensi-owner-putaran-b/4-tabel-mepet-kanan.png`; berlaku untuk **semua** tabel ke depan). Isi kolom pertama dan terakhir tidak boleh menempel ke garis tepi tabel: jarak kiri dan kanan ±16 px, sama di semua tabel (daftar, formulir, detail baca saja), termasuk saat kolom Aksi/ikon hapus disembunyikan di detail tersimpan. Jarak antarkolom ±12 px. Diatur **satu kali** di komponen tabel bersama, bukan per layar. Isian di dalam sel tidak boleh terpotong (mis. Satuan "Pack" tampil utuh, bukan "Pac").
- **U20. Teks konversi satuan** (keputusan 157 dibuat umum): teks `= 4.000 gram` di bawah jumlah hanya tampil bila satuan berbeda dari satuan dasar, di semua formulir dan detail (PO, Faktur, Opname, Terbuang). Bila sama (mis. `2 ml` untuk satuan ml), tidak ada teks tambahan.
- **U21. Isi tabel tidak turun 2 baris** (owner 28 Nov, `referensi-owner-tinjauan-28nov/1-*.png`, `2-*.png`): teks dan isian di sel tabel selalu satu baris (`nowrap`); kolom nama dipersempit agar kolom pendek (mis. Satuan "Dus (1.000pcs)") muat; bila tetap kepanjangan dipotong "…" dengan teks lengkap di tooltip. Isian dalam satu baris tingginya sama (36 px), termasuk Select dan kotak baca saja. Diatur di komponen bersama.
- **U22. Paging di halaman detail** (owner 28 Nov): tabel di halaman detail/formulir tanpa paging bila ≤ 10 baris, bila lebih paging bawaan 10 baris. Daftar menu utama tetap 25/50/75/100.
- **U23. Status selalu berwarna dengan ikon** (owner 28 Nov, mockup `referensi-owner-tinjauan-28nov/mockup-revisi-28nov.html`): satu komponen status bersama di semua tempat (daftar, judul detail, Riwayat Status), warna + ikon, terang dan gelap.
- **U24. Pola judul halaman detail** (owner 28 Nov, pilihan A, mockup `referensi-owner-tinjauan-28nov/mockup-judul-detail.html`): judul = nama menu persis seperti di breadcrumb (tanpa "Buat", "Ubah Draf", "Detail"), lencana status bersama U23 di sampingnya (dokumen baru "Draf"); baris kecil di bawah judul: nomor dokumen atau "Nomor otomatis saat disimpan"; data utama: SKU · nama, atau "Data baru"; Detail Stok: nama barang · SKU. Satu komponen kepala halaman bersama di `_bersama/`, dipakai semua layar detail CK. Kartu "Informasi dokumen" tidak berubah.
- **U25. Kolom harga rata kanan** (owner 28 Nov, `referensi-owner-tinjauan-28nov-b/4-*.png`): semua kolom uang (Harga, Subtotal, Total, Nilai, Harga Modal) rata kanan, **judul kolomnya juga**, di daftar, formulir, dan detail. Isian harga juga rata kanan (sudah). Diatur lewat opsi kolom angka di komponen tabel bersama, bukan kelas per layar.
- **U26. Tanpa SKU di tabel tambah barang** (owner 28 Nov, `3-*.png`): tabel barang di PO, Faktur, Stok Opname, Stok Terbuang hanya menampilkan nama barang. SKU tetap tampil dan bisa dicari di popup Atur Barang/pilih barang, daftar Bahan Baku, dan Detail Stok.
- **U27. Keterangan di bawah nama barang** (owner 28 Nov, mockup `referensi-owner-tinjauan-28nov-b/5b-mockup-dipesan-diterima.html`): keterangan tambahan sebuah baris barang (mis. "Dipesan 11 · Sudah diterima 0" di Faktur dari PO, "Sisa 2 Dus" di detail PO) ditulis di baris kecil 12 px abu **di bawah** nama, bukan di sampingnya. Nama 20 px + keterangan 16 px = setinggi isian 36 px, jadi tinggi baris tidak bertambah. Ini satu-satunya pengecualian U21; masing-masing baris tetap nowrap + "…" + tooltip.
- **U28. Label status di kanan toggle** (owner 28 Nov, `1-*.png`): teks/lencana "Aktif"/"Nonaktif" sebaris di kanan toggle, bukan di bawahnya (Bahan Baku, Supplier, dan toggle lain).

## C#1 — P3 + komponen bersama + kerangka aplikasi

1. **Komponen bersama di `_bersama/`** (sekarang kamu boleh menyentuh `_bersama/`): `RentangTanggal` (U13), `Pilihan` (Select U14), `KartuCatatan` (U12), `AksiBaris` (U17), dan pola isian baca saja (U11). Pakai di layar P3. Belum perlu mengganti di folder P4/P5 (dikerjakan putaran berikutnya agar tidak bentrok dengan C#2/C#3).
2. **Kerangka aplikasi** (U15, U16): `masuk/akses.tsx` memakai `gaya/workspace-shell.tsx` yang memasang `SidebarProvider defaultOpen={false}`. Salin kerangka itu ke lokasi aplikasi (mis. `apps/web/app/_kerangka/`), arahkan `masuk/akses.tsx` ke salinan, lalu perbaiki di salinan. `gaya/**` tetap tidak diubah.
3. **U18** di P3: form Bahan Baku (dan produk bila sudah ada di P3) + impor. Migrasi `supabase/migrations/20261127000300_ck_batas_nama.sql` (fungsi simpan/impor bahan dan produk saja).
4. P3 juga menerapkan U12 (Keterangan supplier di kartu, isian putih), U14, U17.
5. Harga modal: **tidak diubah** (owner).

## C#2 — P4 Pembelian

1. **U10** PO dan Faktur (bilah bawah detail + menu Aksi daftar). Hapus draf lewat RPC baru `ck_hapus_po_draf(id)` dan `ck_hapus_faktur_draf(id)` (hanya status Draf, cek peran, baris dan riwayat ikut terhapus) di migrasi `20261127000400_ck_p4_hapus_draf_nomor_supplier.sql`.
2. **U11, U12** termasuk label "Catatan:" di cetak PO.
3. **Tabel penerimaan Faktur gaya Majoo** (`p4-2f-acuan-majoo-tabel-penerimaan-faktur.png`), **tanpa Diskon dan tanpa sakelar Terima Stok** (owner 3 A): kolom Produk, Harga Beli (Rp), Satuan, Diterima, Sisa, Total (Rp), lalu ikon hapus (hanya Faktur manual Draf; Faktur dari PO tetap tanpa hapus baris, keputusan 121). Faktur dari PO: di bawah nama produk teks kecil abu "Dipesan X · Sudah diterima Y"; baris lengkap tetap terkunci "Lengkap". Faktur manual: kolom Sisa disembunyikan. Aturan batas Diterima dan Simpan aktif tetap (keputusan 121). Di HP tabel bergulir dengan kolom Produk beku (U7).
4. **Info Faktur** (`p4-2g-acuan-majoo-info-faktur.png`, owner 4 A): isian opsional **No. Faktur Supplier** (maks 50 karakter, petunjuk "Boleh dikosongkan"; nomor sistem tetap terbit) di kartu Informasi Dokumen; kolom baru `ck.faktur.nomor_supplier` + `ck_simpan_faktur` menerimanya (migrasi yang sama). Detail Faktur menampilkan No. Faktur Supplier dan blok Pemasok: nama, Alamat, Kota, Telepon dari data supplier ("—" bila kosong). Tanpa Email dan tanpa Outlet Tujuan. Cari di daftar Faktur juga mencocokkan No. Faktur Supplier.
5. **U17** di daftar PO dan Faktur. U13 dan U14 **jangan** dikerjakan di P4 (C#1 menggantinya putaran berikutnya); jangan menambah kode di `purchase-order/tanggal.tsx`.

## C#3 — P5 Stok

1. **U10** Stok Opname dan Stok Terbuang: Draf = Hapus, Ubah, Simpan Final; "Tutup" dihapus (`p5-3g-*.png`). RPC baru `ck_hapus_opname_draf(id)` dan `ck_hapus_terbuang_draf(id)` di migrasi `20261127000500_ck_p5_hapus_draf.sql`.
2. **U11, U12** (textarea Catatan putih, `p5-3e-*.png`).
3. **Lebar kolom Daftar Stok rapi** (`p5-3b-*.png`): tidak ada ruang kosong besar di satu kolom (mis. Selisih Hitung); kolom angka berlebar seragam dan rata sama di semua grup; bandingkan dengan `stock-table.tsx` prototipe.
4. **Subkolom grup lengkap sesuai keputusan 146** (owner 5 A, `p5-3c-*.png`): panel Kolom dan judul dua tingkat memuat Masuk = Faktur, Hasil Produksi; Keluar = Terjual, Terbuang, Pakai Produksi; Selisih Opname = Selisih Hitung, Telat Input (urutan ini). Hasil Produksi, Terjual, Pakai Produksi bernilai 0 sampai fase 2; Total grup tetap dari data.
5. **U17** di daftar Opname dan Terbuang. U13 dan U14 **jangan** dikerjakan di P5 (putaran C#1 berikutnya); jangan menambah kode di `daftar-stok/tanggal.tsx`.

## Wilayah berkas putaran ini
- C#1: folder layar P3, `_bersama/**`, `apps/web/app/_kerangka/**`, `apps/web/app/masuk/akses.tsx`, `tests/p3-*`, `tests/bersama-*`, migrasi `20261127000300_*`, dokumen P3.
- C#2: folder layar P4, `tests/p4-*`, migrasi `20261127000400_*` (hanya fungsi PO/Faktur), dokumen P4.
- C#3: folder layar P5, `tests/p5-*`, migrasi `20261127000500_*` (hanya fungsi Opname/Terbuang), dokumen P5.
- Tetap dilarang: `gaya/**`, `packages/**`, `package.json`, `pnpm-lock.yaml`, `.github/**`, migrasi lama.
- **Migrasi di commit tersendiri** (hanya berkas migrasi + tes SQL-nya) dan disebut di laporan; PM memeriksa lalu menggabungkannya ke main lebih dulu supaya pratinjau bisa dicoba di `ssn-staging`.

## Kriteria selesai
- [ ] Tes lokal lengkap lolos (typecheck, lint, unit, build, tes SQL bila ada migrasi, Playwright layar yang berubah di Chromium 360/1280 + WebKit 360, terang/gelap, axe).
- [ ] Tes baru untuk tiap butir U10–U18 yang menyentuh layarmu (mis. Draf tidak menampilkan Void; Hapus draf menghilangkan dokumen; detail tersimpan nonaktif; breadcrumb grup menuju menu pertama; menu samping tetap terbuka setelah pindah halaman; nama 31 karakter ditolak, nama lama 36 karakter tetap tersimpan bila tidak diubah).
- [ ] Tangkapan dan `banding-*` hanya untuk layar yang berubah; catat di QA-PN.md.
- [ ] Push, laporan singkat (sebut commit migrasi), lalu berhenti tanpa menunggu CI.
