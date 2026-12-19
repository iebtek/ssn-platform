# P128 · Halaman awal per peran, ikon sidebar dan bilah Simpan

**Tujuan:** Setiap pengguna masuk ke ruang kerja yang sesuai, mengenali grup menu dari ikonnya, dan bisa mengatur Wallet serta menjangkau Simpan tanpa kehilangan isi terakhir di HP maupun laptop.

**Status:** Locked oleh Owner (`LOCK P128`, 19 Des 2026). Satu tugas gabungan, satu cabang, satu sesi. Acuan diperiksa pada `df854440`; cocokkan ulang dengan main saat mulai. Ikuti `AGENTS.md`. Tidak ada dependensi fitur. Luncurkan melalui Orchestrator hanya setelah CI main hijau dan brief ini beserta gambar ada di main. Lock bukan izin Production atau Passed Owner.

## Lingkup dan kriteria selesai

### 1. Tujuan masuk

- Owner, Manager, HRD, Finance, Logistik → Dashboard Head Office; Inventory dan Purchasing → Beranda Central Kitchen; Crew → Beranda Crew. Gunakan rute dan nama yang ada. Tidak membuat peran Crew baru. Jangan mengubah urutan menu ataupun memperluas akses.
- Periksa kedua pemakaian `areas[1] ?? outlet` di `apps/web/app/masuk/akses.tsx` (`kembali` serta pembukaan `/` dengan sesi aktif) dan `areaPeran` di `apps/web/app/gaya/workspaces.ts`. Pakai satu aturan bersama; pilih dari ruang kerja yang diizinkan. Perubahan tujuan normal terutama Owner, Manager dan Finance. Peran yang juga anggota outlet tetap mengikuti peran aktifnya.
- Utamakan tujuan lokal sah sebelum login termasuk kueri dan fragmen. Pertahankan validasi sumber dan hak akses, pembersihan tujuan, sesi berakhir, akun belum aktif dan perilaku rute lain. Uji semua pemetaan, login biasa dan `/`, tautan sah, tujuan eksternal/tidak diizinkan, tidak ada pengalihan berulang.

### 2. Ikon

Di `apps/web/app/gaya/navigation.tsx` gunakan ikon Lucide berbeda untuk keenam grup yang sebelumnya memakai cadangan `Package`: HO Maintenance `Wrench`, Logistik `Route`, Finance `Wallet`; CK Data Utama `Database`, Penjualan `Truck`; Crew Lapor kerusakan `TriangleAlert`. Pertahankan ikon lainnya termasuk HRD dan Komunikasi, nama, urutan, tautan, akses, penanda pilihan, fokus, kontras dan ikon cadangan untuk grup tak dikenal. Cek grup yang tampil pada tiap peran, sidebar terbuka dan ringkas serta laci HP, termasuk Finance pada Purchasing.

### 3. Pengaturan Wallet · hanya Owner

- `apps/web/app/_finance/pengaturan-wallet.tsx`: tab utama pertama tetap Sambungan. Pertama kali tab Akun dibuka, Pembayaran Supplier aktif dan sakelar langsung tampil, tanpa langkah “Pilih jenis pembayaran dulu”. Jangan mengulang inisialisasi saat pengguna memilih Karyawan, menyegarkan data atau berpindah tab. Jaga draf, validasi dan cakupan Simpan kedua jenis.
- Khusus subtab jenis akun pada HP, buat dua kolom sama lebar berdampingan. Teks lengkap rata tengah dua baris: Pembayaran / Supplier dan Pembayaran / Karyawan. Acuan 320/360/390 px: masing-masing 123/143/158 × 50 px, font 14 px. Garis bawah dan fokus asli utuh; tidak menggeser kartu saat klik/fokus keyboard. Laptop satu baris seperti sekarang. Jangan mengubah komponen Tabs global atau memotong teks, mengecilkan font maupun mereset gulir/fokus untuk menyamarkan gejala.
- Pertahankan UI berjalan: sakelar Supplier dua kolom, Karyawan berupa `TabelCK` Outlet + Akun Wallet dengan `Pilihan`, “Belum dipilih”, Kolom, dan catatan pemisahan akun. Kategori tetap memakai tab, cari, filter, Kolom dan pagination. Sambungan tetap punya status, tanggal, banner, panduan, tautan dan isian tertutup sesuai keadaan. Tidak ada daftar pengganti, kontrol bawaan browser, atau tombol tambahan.

### 4. Bilah Simpan

- Wallet: Simpan selalu tampak di dasar layar saat isi pendek maupun panjang, sebelum interaksi, selama dan setelah gulir. Kode lama memaksakan `static` di dua bilah dan `Card` memakai `overflow-hidden`; jangan menganggap menghapus `static` sudah cukup. Peraga memakai posisi tetap khusus Wallet selebar area konten dan ruang cadangan bawah. Cocokkan hasil nyata, termasuk ketika sidebar berubah lebar. Jangan menutup isi akhir, pagination, pemilih, pesan, keyboard atau area aman HP. Sisakan jarak baca akhir sesuai Hub. Pertahankan status nonaktif/sibuk, mekanisme simpan dan konfirmasi. Putuskan hanya saat tersambung, di kiri laptop atau Lainnya pada HP. Akun dan Kategori hanya Simpan.
- Audit kode semua pemakai bilah, termasuk pembungkus `DuaKolom` dan `BilahAcuan`, varian, tab, dialog dan kondisi edit. Pada revisi acuan terdapat 41 pemanggilan JSX langsung dalam 36 berkas, dua di Wallet; ini bukan jumlah layar unik. Petakan ke menu, peran, tombol dan wadah gulir, tanpa berhenti pada perkiraan awal 37 layar lain. Bedakan bilah tanpa Simpan. Perbaiki hanya bilah Simpan lain yang terbukti tidak menempel, dengan bukti sebelum/sesudah per temuan. Jangan memaksakan posisi tetap global atau mengubah dialog/formulir dengan Simpan mandiri. Perubahan bersama hanya bila perlu dan dibuktikan aman pada seluruh pemakainya.
- Selain Wallet, render delapan layar perwakilan dengan Simpan: Bahan Baku, Supplier, Data Pembeli, Harga Produk, Jadwal, Pengaturan Jadwal, Pengaturan Gaji, Pengaturan Seblak Berkah. Jalankan dalam kondisi yang memunculkan bilah, peran berwenang, tema terang/gelap, laptop 1280×720 dan HP 360×800. Cantumkan rute, peran, kondisi, hasil pengukuran dan bukti. Jika ada pemakai lain yang perlu diubah, render juga. Bila layar tidak bisa diuji, laporkan alasan; jangan nyatakan lulus.

### 5. Tes, Hub dan bukti

1. Mulai dari tes yang menunjukkan kegagalan pada kode lama, lalu buktikan lulus setelah perbaikan. Sesuaikan ekspektasi lama di `tests/p102-wallet-menu.spec.ts`, `tests/p120-finance-supplier-wallet.spec.ts` dan `tests/p120-wallet-bilah.spec.ts` (awal kosong dan posisi statis). Jaga asersi akses, permintaan simpan lengkap tepat sekali, validasi dan interaksi. Jalankan regresi P37 dan P44 terkait serta tes login dan menu yang terdampak. Jangan memperbaiki P90/P123 atau CI di cabang ini.
2. Ukur tombol sebelum klik otomatis, di tengah dan ujung gulir, setelah ubah ukuran dan saat isi berubah; periksa posisi terhadap dasar layar, semua wadah pemotong, pusat dan sudut bidang klik. Simulasikan klik aktif dengan API tiruan. Uji Wallet pada 320/360/390 dan 1280, termasuk fokus Tab/panah, label utuh dan `scrollLeft` kartu tidak berubah tanpa reset. Cek Samsung/iOS melalui cakupan yang benar-benar tersedia, bedakan simulasi Chromium/WebKit dari HP fisik. Tabel boleh bergulir horizontal sendiri di 320; kolom pertama beku, kartu dan halaman tidak bergeser. Periksa kosong, memuat, gagal, aktif, nonaktif dan panjang. Uji 25/26/117 baris bila relevan, perubahan ukuran dan halaman terakhir. Pagination hanya di atas ukuran minimum. Satu hasil aksi satu pesan. Jangan ubah kartu ringkasan; rujuk `docs/panduan/desain-kartu-ringkasan.md`.
3. Perbarui `docs/panduan/design-system/index.html` dan halaman terkait di tugas yang sama: ikon terpilih, tab Akun, koreksi HP, bilah Simpan dan pengecualian Wallet. Ganti aturan lama yang bentrok. Dokumentasikan ukuran terukur, keadaan terpilih/hover/fokus/nonaktif/kosong/galat, tema, laptop/HP, daftar pemakai, bukti dan tautan relatif ke acuan disetujui. Jangan promosikan gambar “Sekarang” atau rancangan lama yang ditolak. Cocokkan tiap bagian hasil dengan acuan; laporkan selisih yang belum disetujui.
4. Data sintetis lokal saja. Tidak ada data asli, nama orang, kontak, rahasia atau isi konfigurasi privat dalam gambar, log atau Git. Tidak mengubah hak, aturan bisnis, jaringan pembayaran, basis data, biaya, akun atau konfigurasi keamanan. Tidak mengirim ke layanan Wallet, Staging atau Production. Jika lingkup di luar ini diperlukan, hentikan bagian itu dan lapor.
5. Catat perubahan dan sisa pekerjaan di `docs/modul/ui/DEV-P128.md`, matriks pengujian, kegagalan awal, hasil akhir, tautan bukti dan batas verifikasi di `docs/modul/ui/QA-P128.md`. Simpan bukti hasil terpisah dari mockup. Jalankan pemeriksaan wajib proyek dan bandingkan dengan dasar. Verifikasi identitas publik sebelum commit dan metadata sebelum push. Satu commit per butir, push hanya cabang tugas. Orchestrator mengurus CI, review, peninjau kedua dan gerbang Staging.

## Cara uji Owner

1. Masuk dengan tiap peran, cek halaman awal, lalu ulang lewat tautan menu yang diizinkan. Periksa ikon di tiga ruang kerja.
2. Sebagai Owner, buka Finance → Pengaturan Wallet → Akun. Supplier langsung terpilih. Di HP ketuk Karyawan lalu kembali ke Supplier. Kedua label utuh, kartu tidak bergeser, tabel dan pemilih tetap ada.
3. Cek Simpan pada Sambungan, Akun, Kategori dan layar perwakilan di awal dan akhir gulir. Periksa baris terakhir dan pagination tetap dapat dijangkau. Gunakan data uji, tanpa memasukkan rahasia atau mengirim pembayaran.

## Mockup

[File sumber HTML](../modul/ui/referensi-mockup/batch-19des/disetujui/19des-ikon-dan-wallet/mockup-ikon-sidebar-dan-bilah-simpan.html) · [Keputusan desain](../modul/ui/referensi-mockup/batch-19des/disetujui/19des-ikon-dan-wallet/README.md). Hanya **Usulan** menjadi acuan. Gambar berikut dapat diperbesar.

| Bagian | Laptop | HP |
|---|---|---|
| Ikon HO | [![HO laptop][ho-l]][ho-l] | [![HO HP][ho-h]][ho-h] |
| Ikon CK | [![CK laptop][ck-l]][ck-l] | [![CK HP][ck-h]][ck-h] |
| Ikon Crew | [![Crew laptop][cr-l]][cr-l] | [![Crew HP][cr-h]][cr-h] |
| Akun awal | [![Supplier laptop][aw-l]][aw-l] | [![Supplier HP][aw-h]][aw-h] |
| Akun Karyawan | [![Karyawan laptop][ka-l]][ka-l] | [![Karyawan HP][ka-h]][ka-h] |
| Sambungan | [![Sambungan laptop][sa-l]][sa-l] | [![Sambungan HP][sa-h]][sa-h] |
| Kategori | [![Kategori laptop][kt-l]][kt-l] | [![Kategori HP][kt-h]][kt-h] |

[ho-l]: ../modul/ui/referensi-mockup/batch-19des/disetujui/19des-ikon-dan-wallet/bukti/aplikasi-asli/usulan-sidebar-ho-1280-terang.png
[ho-h]: ../modul/ui/referensi-mockup/batch-19des/disetujui/19des-ikon-dan-wallet/bukti/aplikasi-asli/usulan-sidebar-ho-360-terang.png
[ck-l]: ../modul/ui/referensi-mockup/batch-19des/disetujui/19des-ikon-dan-wallet/bukti/aplikasi-asli/usulan-sidebar-ck-1280-terang.png
[ck-h]: ../modul/ui/referensi-mockup/batch-19des/disetujui/19des-ikon-dan-wallet/bukti/aplikasi-asli/usulan-sidebar-ck-360-terang.png
[cr-l]: ../modul/ui/referensi-mockup/batch-19des/disetujui/19des-ikon-dan-wallet/bukti/aplikasi-asli/usulan-sidebar-crew-1280-terang.png
[cr-h]: ../modul/ui/referensi-mockup/batch-19des/disetujui/19des-ikon-dan-wallet/bukti/aplikasi-asli/usulan-sidebar-crew-360-terang.png
[aw-l]: ../modul/ui/referensi-mockup/batch-19des/disetujui/19des-ikon-dan-wallet/bukti/aplikasi-asli/usulan-akun-awal-1280-terang.png
[aw-h]: ../modul/ui/referensi-mockup/batch-19des/disetujui/19des-ikon-dan-wallet/bukti/aplikasi-asli/usulan-akun-awal-360-terang.png
[ka-l]: ../modul/ui/referensi-mockup/batch-19des/disetujui/19des-ikon-dan-wallet/bukti/aplikasi-asli/usulan-akun-karyawan-1280-terang.png
[ka-h]: ../modul/ui/referensi-mockup/batch-19des/disetujui/19des-ikon-dan-wallet/bukti/aplikasi-asli/usulan-akun-karyawan-360-terang.png
[sa-l]: ../modul/ui/referensi-mockup/batch-19des/disetujui/19des-ikon-dan-wallet/bukti/aplikasi-asli/usulan-sambungan-tersambung-1280-terang.png
[sa-h]: ../modul/ui/referensi-mockup/batch-19des/disetujui/19des-ikon-dan-wallet/bukti/aplikasi-asli/usulan-sambungan-tersambung-360-terang.png
[kt-l]: ../modul/ui/referensi-mockup/batch-19des/disetujui/19des-ikon-dan-wallet/bukti/aplikasi-asli/usulan-kategori-1280-terang.png
[kt-h]: ../modul/ui/referensi-mockup/batch-19des/disetujui/19des-ikon-dan-wallet/bukti/aplikasi-asli/usulan-kategori-360-terang.png
