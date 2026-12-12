# P76 · Revisi gabungan hasil uji Owner P49 dan P50 (13 butir)

**Tujuan:** Menutup semua temuan Owner saat menguji Jadwal (P49) dan Pengaturan jadwal (P50) di Staging dalam satu tugas, satu cabang, satu kali CI dan satu kali naik Staging, supaya layar Jadwal, Pengaturan jadwal, Absen masuk dan semua tabel kosong terasa rapi dan konsisten sebelum Owner menguji ulang.

**Jenis:** revisi gabungan (butir kecil, tampilan). **Effort:** high. **Cabang:** `codex/p76`. **Satu commit per butir**, satu kali push di akhir, laporan agent merujuk nomor butir.

**Keputusan Owner (12 dan 13 Des 2026):**
- Semua 13 butir di bawah disetujui dikerjakan. Mockup `docs/modul/hrd/referensi-mockup/mockup-revisi-uji-p49.html` sudah di-ACC Owner untuk butir 1, 7, 9, 12 dan 13.
- Butir 7 (tabel kosong berilustrasi) dipasang di komponen tabel bersama sehingga berlaku di semua menu; wording dan tombolnya disesuaikan per menu (Owner 13 Des, "tolong disesuaikan untuk wording dan menunya").
- Menu samping **Pengaturan jadwal** dihapus karena tombolnya sudah ada di layar Jadwal (butir 10).
- Tidak ada kasus Freelance dua shift dalam sehari; tidak ada perubahan Freelance di tugas ini.

## Baca dulu
`AGENTS.md`, `docs/brief/P46-P60-aturan-bersama.md`, `docs/panduan/design-system/index.html` dan `tabel.html` (hub komponen), `docs/brief/P49-hrd-m4-jadwal.md`, `docs/modul/hrd/DEV-P49.md`, `docs/modul/hrd/DEV-P50.md`. Aturan UI tetap berlaku di layar berdaftar: daftar memakai tabel bersama (`TabelCK`/`DaftarInduk`), pagination hanya tampil bila baris lebih dari ukuran halaman terkecil, satu hasil aksi satu pesan, di HP tabel melebar ke samping.

## Wilayah berkas
`apps/web/app/head-office/jadwal/**`, `apps/web/app/head-office/pengaturan-jadwal/**`, `apps/web/app/outlet/jadwal/**`, `apps/web/app/_hrd/absensi/**`, `apps/web/app/outlet/freelance/shift.tsx` (hanya butir 8), `apps/web/app/gaya/workspaces.ts` (hanya butir 10), komponen bersama `apps/web/app/central-kitchen/_bersama/` (`tabel.tsx`, `pagination.tsx`, `pilih-tanggal.tsx`, `bilah-aksi.tsx`), `packages/domain/src/hrd/jadwal.ts` dan tesnya, migrasi baru bila perlu, `docs/panduan/design-system/**`, `docs/modul/hrd/DEV-P76.md`, `QA-P76.md`, `qa-screenshot/p76/`.

**Hindari bentrok:** P54 (C#1) dan P56 (C#3) berjalan bersamaan. Gabungkan `origin/main` ke cabangmu sebelum mulai dan sebelum push. Di `workspaces.ts` ubah hanya baris menu HRD "Pengaturan jadwal"; jangan menyentuh menu lain. Migrasi baru (bila perlu) memakai nomor `20261215007600` sampai `20261215007699`, lebih besar dari main (`20261215004800`) dan semua cabang aktif.

## Butir (urut, satu commit per butir)

1. **Analisa tim kosong: tombol ke Omzet Majoo.** Bila belum ada data omzet, kartu Analisa kebutuhan tim di Jadwal menampilkan keterangan singkat dan tombol **Buka Omzet Majoo** yang membuka Pengaturan jadwal tab Omzet Majoo (hanya untuk peran yang boleh mengaksesnya). Acuan: mockup tampilan `analisa`; kode `head-office/jadwal/analisa.tsx` (teks "Belum ada data omzet", sekitar baris 76).
2. **Tambah orang: baris per halaman tidak berfungsi.** Di dialog Tambah orang (`head-office/jadwal/tambah-orang.tsx`, tabel Karyawan aktif) pilihan 25/50/75/100 tidak mengubah jumlah baris (tetap "1 dari 2"). Penyebab belum didiagnosis: **reproduksi dulu dengan Playwright**, tulis penyebabnya di DEV-P76, perbaiki di komponen bersama (`tabel.tsx` atau `pagination.tsx`) bila di sana akarnya, dan tambah tes yang gagal sebelum perbaikan. Periksa apakah tabel lain di dalam dialog punya cacat yang sama.
3. **"Outlet asal 00" menjadi "00-Central Kitchen".** `packages/domain/src/hrd/jadwal.ts` baris ~94 mencetak kode saja. Pakai format Outlet yang sama dengan tempat lain (kode-nama). Tambah tes domain.
4. **Batal dan Simpan versi sejajar dengan isian Berlaku mulai dan Alasan.** Dasar tombol sejajar dengan dasar isian di laptop; di HP boleh turun ke baris sendiri tanpa terpotong. Ubah lewat properti **opt-in** di `central-kitchen/_bersama/bilah-aksi.tsx` supaya layar lain tidak bergeser.
5. **Tanggal lampau tidak bisa diklik di kalender Berlaku mulai.** Tambah `min` di `central-kitchen/_bersama/pilih-tanggal.tsx` (opt-in) dan pakai hari ini WIB sebagai batas di Jadwal. Periksa fungsi RPC penerbitan versi: bila server menerima tanggal lampau, tolak di server juga (migrasi baru) dengan pesan jelas dan tes SQL. Jangan memengaruhi layar lain yang memakai pemilih tanggal.
6. **Hapus dialog "Buang perubahan?" saat ganti tanggal mulai.** Mengganti tanggal Berlaku mulai tidak memunculkan dialog; isian dan perubahan draf dipertahankan. Dialog tetap dipakai untuk **pindah tab Outlet** dan **tombol Batal**. Kode: `head-office/jadwal/page.tsx` (sekitar baris 84–90 untuk tanggal; ~147 pindah tab; ~201 Batal) dan `central-kitchen/_bersama/dialog-konfirmasi.tsx`.
7. **Tabel kosong berilustrasi di semua tabel bersama** (rincian di bagian sendiri di bawah, termasuk wording per menu dan pembaruan design hub).
8. **Absen masuk: kotak bawah rata, "Alasan lokasi" menyebut statusnya.** Di `_hrd/absensi/ringkasan.tsx` (grid `items-start`, sekitar baris 64 dan 75) kartu Ringkasan dan kartu Alasan lokasi tingginya mengikuti kartu foto di kiri; buat kolom kanan memenuhi tinggi yang sama dengan kartu foto (stretch) tanpa ruang kosong yang janggal di HP. Judul kartu alasan menyebut status yang sama dengan label Lokasi di Ringkasan (mis. "Alasan: lokasi tidak terbaca"). Terapkan juga ke `outlet/freelance/shift.tsx` sekitar baris 99.
9. **Jadwal Crew dengan dua Outlet: tab per Outlet.** Crew yang terjadwal di dua Outlet (mis. Outlet asal dan Outlet pinjaman) melihat tab per Outlet di `outlet/jadwal/page.tsx` (RPC `hrd_jadwal_crew`); satu Outlet tidak menampilkan tab. Acuan: mockup tampilan `jadwal-crew` (`crew-satu-outlet`, `crew-dua-outlet`, `crew-outlet-b`). Ubah RPC lewat migrasi baru bila perlu; tes SQL dan satu skenario Playwright.
10. **Hapus menu samping "Pengaturan jadwal".** Hapus dari `gaya/workspaces.ts` baris ~38; tombol **Pengaturan jadwal** di layar Jadwal menjadi satu-satunya jalan masuk. Pastikan: (a) dari Pengaturan jadwal ada jalan kembali ke Jadwal (tautan atau tombol **Kembali ke Jadwal**, breadcrumb benar), (b) pencarian menu, rute langsung, dan hak akses tetap berfungsi, (c) tes yang menyebut menu itu disesuaikan.
11. **Kebutuhan orang: rapikan tata letak.** Di `pengaturan-jadwal/kebutuhan.tsx` hilangkan ruang kosong tinggi di bawah tabel (tinggi tabel mengikuti isi), dua saklar Peringatan jadwal **satu baris** (membungkus rapi di HP), dan beri margin bawah halaman.
12. **Omzet Majoo: catatan dipindah ke popup sebelum pilih berkas.** Hapus catatan kaki "Unggah Detail Penjualan (.xlsx)…" (`pengaturan-jadwal/omzet.tsx` sekitar baris 154). Tombol **Pilih berkas Majoo** membuka popup dulu; popup tertutup dengan **Batal** (fokus awal) atau **Pilih berkas** (baru lalu membuka jendela pilih berkas). Teks persis seperti mockup: judul "Sebelum pilih berkas Majoo"; isi "Pilih berkas Detail Penjualan (.xlsx) dari Majoo, satu berkas untuk satu Outlet." dan "Setelah tersimpan, tanggal yang tidak wajar (mis. ada acara atau Outlet tutup) bisa ditandai Abaikan supaya tidak ikut menghitung kebutuhan orang. Tanda pada satu tanggal berlaku untuk semua Outlet." Pakai komponen dialog bersama.
13. **Pesan kosong tidak terpotong.** "Belum ada data omzet pa…" terpotong di tab Omzet Majoo. Tidak ada pesan kosong yang terpotong di laptop (1280) maupun HP (360); periksa juga `jadwal/analisa.tsx:76`, `jadwal/tabel-pola.tsx` (pesan kosong), `outlet/jadwal/page.tsx:40` dan `jadwal/page.tsx:140`. Butir 7 menyelesaikan sebagian besar; sisanya diperbaiki di sini.

## Butir 7 · Tabel kosong berilustrasi (rincian)

Acuan visual: mockup tampilan `tabel-kosong` (Broadcast), tangkapan `tabel-belum-ada-*` dan `tabel-hasil-kosong-*`. Pasang **sekali di `TabelCK`** (`central-kitchen/_bersama/tabel.tsx`, baris pesan kosong sekitar 148); semua layar yang memakai `TabelCK` atau `DaftarInduk` ikut otomatis. Bawaan lama "Belum ada data yang sesuai." diganti.

**Dua keadaan:**
| Keadaan | Ilustrasi | Judul | Kalimat | Tombol |
| --- | --- | --- | --- | --- |
| Data memang kosong | berkas | "Belum ada …" | ajakan singkat | tombol buat yang sama dengan tombol di atas tabel, hanya bila peran boleh membuat |
| Hasil cari atau filter kosong | kaca pembesar | "Tidak ada hasil yang cocok" | "Ubah kata kunci atau filter untuk melihat hasil." | "Hapus pencarian dan filter" (mengosongkan cari dan filter tabel itu) |

Galat muat tetap memakai `GalatMuat` (tidak diganti ilustrasi). Properti baru bersifat opsional (mis. `kosong={{ judul, catatan, aksi }}`); layar yang tidak mengisinya memakai teks umum "Belum ada data" tanpa tombol.

**Wording per menu (usulan PM; sesuaikan dengan nama kolom dan tombol di layar, catat pilihan akhir di DEV-P76):**
| Layar | Judul | Kalimat | Tombol |
| --- | --- | --- | --- |
| Broadcast | Belum ada broadcast | Buat broadcast pertama untuk tim. | Buat broadcast |
| Jadwal (HO), tabel orang | Belum ada orang di jadwal | Tambah orang atau pakai pola contoh. | Tambah orang |
| Jadwal Outlet (Crew) | Belum ada jadwal terbit | Jadwal akan muncul setelah HRD menerbitkannya. | tanpa tombol |
| Pengaturan jadwal, Omzet Majoo | Belum ada data omzet pada periode ini | Pilih berkas Majoo untuk mengisi omzet. | Pilih berkas Majoo |
| Dokumen, Kelola kategori | Belum ada kategori | Tambah kategori pertama. | Tambah kategori |
| Freelance (Outlet) | Belum ada freelance | Daftarkan freelance yang bekerja di Outlet ini. | Daftar freelance baru |
| Lapor kerusakan | Belum ada laporan | Laporan kerusakan Outlet ini akan muncul di sini. | Lapor kerusakan |
| Atur rute | Belum ada rute | Tambah rute pertama. | Tambah rute |
| Penjualan ke Outlet | Belum ada dokumen penjualan | Buat dokumen penjualan pertama. | Buat dokumen |
| Acuan Produksi | Belum ada resep | Impor resep untuk mulai. | Import resep |
| Bahan Baku | Belum ada bahan baku | Impor data awal untuk mulai. | Import data awal |
| Acuan Packing | Belum ada acuan packing | Tambah acuan packing pertama. | Tambah Acuan Packing |
| Pengumuman, Panduan, Riwayat absen, Pengajuan saya, tabel baca-saja lain | Belum ada <benda> | kalimat singkat yang menjelaskan kapan isi muncul | tanpa tombol |

Aturan wording: judul kalimat singkat tanpa titik, kalimat ajakan satu baris, tombol memakai kata kerja yang sama dengan tombol di atas tabel. Jangan menambah tombol yang tidak ada di layar.

**Cakupan yang wajib dicek:** Head Office (Data Karyawan, Broadcast, Dokumen dan Kelola kategori, Freelance, Jadwal termasuk pola/tambah orang/pakai pola/riwayat, Pengaturan jadwal, Pengaturan gaji, Kelola pengguna, Maintenance, Laporan CheckPoint, Ambil barang, Atur rute); Team Outlet (Jadwal, pilihan orang Absenkan teman, Riwayat absen, Pengajuan saya, Pengumuman, Panduan, Freelance, Lapor kerusakan); Central Kitchen dan Finance (Supplier, Bahan Baku, Data Pembeli, Harga Produk, Acuan Produksi dan Packing, Rencana Produksi, Log Produksi, Penjualan ke Outlet, daftar dokumen, Purchase Order, Laporan Pembayaran, Pengaturan Wallet); tabel di dalam kartu ringkasan bila tabelnya tampil. Tabel yang tidak memakai komponen bersama dicatat di DEV-P76 dengan alasannya.

**Design hub (wajib di tugas yang sama):** tambahkan bagian "Tabel kosong dengan ilustrasi" di `docs/panduan/design-system/tabel.html` (dan indeksnya): dua keadaan, tangkapan 1280 dan 360, aturan wording, daftar layar. Cek hub dulu, pakai komponen dan token yang ada. Tes lama yang menyebut "Belum ada data yang sesuai." atau teks kosong lama dicari (`grep`) dan disesuaikan.

## Cara uji Owner
1. **Jadwal (HRD):** bila belum ada omzet, kartu Analisa punya tombol **Buka Omzet Majoo**. Buka Tambah orang, ganti baris per halaman 50: jumlah baris berubah. Kolom Outlet asal tertulis "00-Central Kitchen". Tombol Batal dan Simpan versi sejajar dengan isian. Tanggal kemarin tidak bisa diklik; ganti tanggal mulai tidak memunculkan "Buang perubahan?" tetapi pindah tab Outlet dan Batal tetap bertanya.
2. **Pengaturan jadwal:** tidak ada menu samping "Pengaturan jadwal"; dari tombol di Jadwal masuk lalu ada jalan kembali. Tab Kebutuhan orang rapi (dua saklar satu baris, tanpa ruang kosong). Tab Omzet Majoo: ketuk **Pilih berkas Majoo**, popup muncul dulu, lalu Pilih berkas membuka jendela berkas; pesan kosong terbaca penuh.
3. **Absen masuk (Crew):** kolom kanan rata dengan kartu foto; "Alasan lokasi" menyebut status lokasi.
4. **Jadwal Crew:** akun dengan dua Outlet melihat tab per Outlet; satu Outlet tanpa tab.
5. **Tabel kosong:** buka Broadcast tanpa data (ilustrasi dan tombol Buat broadcast), ketik pencarian yang tidak ada (ilustrasi pencarian dan tombol Hapus pencarian dan filter). Cek beberapa menu lain dengan data kosong di laptop dan HP.

## Mockup
Tampilan baru dari mockup yang sudah di-ACC Owner. Klik gambar untuk memperbesar. **File sumber HTML:** [`mockup-revisi-uji-p49.html`](../modul/hrd/referensi-mockup/mockup-revisi-uji-p49.html) (unduh dan buka di peramban; pilih tab di atas halaman).

**Analisa tim kosong dan tombol Buka Omzet Majoo (butir 1):**
[![Analisa laptop](../modul/hrd/referensi-mockup/p76/analisa-laptop.png)](../modul/hrd/referensi-mockup/p76/analisa-laptop.png) [![Analisa HP](../modul/hrd/referensi-mockup/p76/analisa-hp.png)](../modul/hrd/referensi-mockup/p76/analisa-hp.png)

**Tabel kosong berilustrasi (butir 7 dan 13):**
[![Belum ada data laptop](../modul/hrd/referensi-mockup/p76/tabel-belum-ada-laptop.png)](../modul/hrd/referensi-mockup/p76/tabel-belum-ada-laptop.png) [![Belum ada data HP](../modul/hrd/referensi-mockup/p76/tabel-belum-ada-hp.png)](../modul/hrd/referensi-mockup/p76/tabel-belum-ada-hp.png)
[![Hasil kosong laptop](../modul/hrd/referensi-mockup/p76/tabel-hasil-kosong-laptop.png)](../modul/hrd/referensi-mockup/p76/tabel-hasil-kosong-laptop.png) [![Hasil kosong HP](../modul/hrd/referensi-mockup/p76/tabel-hasil-kosong-hp.png)](../modul/hrd/referensi-mockup/p76/tabel-hasil-kosong-hp.png)

**Jadwal Crew, tab per Outlet (butir 9):**
[![Satu Outlet laptop](../modul/hrd/referensi-mockup/p76/crew-satu-outlet-laptop.png)](../modul/hrd/referensi-mockup/p76/crew-satu-outlet-laptop.png) [![Dua Outlet laptop](../modul/hrd/referensi-mockup/p76/crew-dua-outlet-laptop.png)](../modul/hrd/referensi-mockup/p76/crew-dua-outlet-laptop.png) [![Outlet B laptop](../modul/hrd/referensi-mockup/p76/crew-outlet-b-laptop.png)](../modul/hrd/referensi-mockup/p76/crew-outlet-b-laptop.png)
[![Satu Outlet HP](../modul/hrd/referensi-mockup/p76/crew-satu-outlet-hp.png)](../modul/hrd/referensi-mockup/p76/crew-satu-outlet-hp.png) [![Dua Outlet HP](../modul/hrd/referensi-mockup/p76/crew-dua-outlet-hp.png)](../modul/hrd/referensi-mockup/p76/crew-dua-outlet-hp.png) [![Outlet B HP](../modul/hrd/referensi-mockup/p76/crew-outlet-b-hp.png)](../modul/hrd/referensi-mockup/p76/crew-outlet-b-hp.png)

**Omzet Majoo dan popup sebelum pilih berkas (butir 12 dan 13):**
[![Tab Omzet laptop](../modul/hrd/referensi-mockup/p76/tab-omzet-majoo-laptop.png)](../modul/hrd/referensi-mockup/p76/tab-omzet-majoo-laptop.png) [![Popup laptop](../modul/hrd/referensi-mockup/p76/popup-majoo-laptop.png)](../modul/hrd/referensi-mockup/p76/popup-majoo-laptop.png)
[![Tab Omzet HP](../modul/hrd/referensi-mockup/p76/tab-omzet-majoo-hp.png)](../modul/hrd/referensi-mockup/p76/tab-omzet-majoo-hp.png) [![Popup HP](../modul/hrd/referensi-mockup/p76/popup-majoo-hp.png)](../modul/hrd/referensi-mockup/p76/popup-majoo-hp.png)

Butir lain (2 sampai 6, 8, 10, 11) memakai komponen dan gaya aplikasi yang ada; tidak ada mockup baru.

## Tangkapan (temuan Owner di Staging, 12 Des 2026)
Nama orang, foto wajah, logo, dan nama akun sudah ditutup. Tangkapan pertama dipakai untuk butir 1 dan 4.

| Butir | Tangkapan |
| --- | --- |
| 1 dan 4 · Analisa kosong; Batal dan Simpan versi | [![b01-b04](../modul/hrd/referensi-kumpulan-bug/revisi-uji-p49/b01-b04-analisa-kosong-batal-simpan.png)](../modul/hrd/referensi-kumpulan-bug/revisi-uji-p49/b01-b04-analisa-kosong-batal-simpan.png) |
| 2 · Baris per halaman di Tambah orang | [![b02](../modul/hrd/referensi-kumpulan-bug/revisi-uji-p49/b02-tambah-orang-baris-per-halaman.png)](../modul/hrd/referensi-kumpulan-bug/revisi-uji-p49/b02-tambah-orang-baris-per-halaman.png) |
| 3 · Outlet asal 00 | [![b03](../modul/hrd/referensi-kumpulan-bug/revisi-uji-p49/b03-outlet-asal-00.png)](../modul/hrd/referensi-kumpulan-bug/revisi-uji-p49/b03-outlet-asal-00.png) |
| 4 · Batal dan Simpan tidak sejajar | [![b04](../modul/hrd/referensi-kumpulan-bug/revisi-uji-p49/b04-batal-simpan-tidak-sejajar.png)](../modul/hrd/referensi-kumpulan-bug/revisi-uji-p49/b04-batal-simpan-tidak-sejajar.png) |
| 5 · Tanggal lampau bisa diklik | [![b05](../modul/hrd/referensi-kumpulan-bug/revisi-uji-p49/b05-tanggal-lampau-bisa-diklik.png)](../modul/hrd/referensi-kumpulan-bug/revisi-uji-p49/b05-tanggal-lampau-bisa-diklik.png) |
| 6 · Buang perubahan saat ganti tanggal | [![b06](../modul/hrd/referensi-kumpulan-bug/revisi-uji-p49/b06-buang-perubahan-ganti-tanggal.png)](../modul/hrd/referensi-kumpulan-bug/revisi-uji-p49/b06-buang-perubahan-ganti-tanggal.png) |
| 7 · Tabel kosong tanpa ilustrasi (Jadwal Outlet) | [![b07](../modul/hrd/referensi-kumpulan-bug/revisi-uji-p49/b07-tabel-kosong-jadwal-outlet.png)](../modul/hrd/referensi-kumpulan-bug/revisi-uji-p49/b07-tabel-kosong-jadwal-outlet.png) |
| 8 · Absen masuk tidak rata | [![b08](../modul/hrd/referensi-kumpulan-bug/revisi-uji-p49/b08-absen-masuk-tidak-rata.png)](../modul/hrd/referensi-kumpulan-bug/revisi-uji-p49/b08-absen-masuk-tidak-rata.png) |
| 9 · Jadwal Crew dua Outlet hanya satu | [![b09](../modul/hrd/referensi-kumpulan-bug/revisi-uji-p49/b09-jadwal-crew-dua-outlet.png)](../modul/hrd/referensi-kumpulan-bug/revisi-uji-p49/b09-jadwal-crew-dua-outlet.png) |
| 10 · Menu samping Pengaturan jadwal | [![b10](../modul/hrd/referensi-kumpulan-bug/revisi-uji-p49/b10-menu-pengaturan-jadwal.png)](../modul/hrd/referensi-kumpulan-bug/revisi-uji-p49/b10-menu-pengaturan-jadwal.png) |
| 11 · Kebutuhan orang, ruang kosong | [![b11](../modul/hrd/referensi-kumpulan-bug/revisi-uji-p49/b11-kebutuhan-orang-ruang-kosong.png)](../modul/hrd/referensi-kumpulan-bug/revisi-uji-p49/b11-kebutuhan-orang-ruang-kosong.png) |
| 12 dan 13 · Catatan Majoo di bawah; pesan kosong terpotong | [![b12-b13](../modul/hrd/referensi-kumpulan-bug/revisi-uji-p49/b12-b13-omzet-majoo-catatan-terpotong.png)](../modul/hrd/referensi-kumpulan-bug/revisi-uji-p49/b12-b13-omzet-majoo-catatan-terpotong.png) |

Berkas Excel asli dari Majoo **tidak** disalin ke repo. Laporan galat unggah (BUG-19) sudah diperbaiki di tugas terpisah dan tidak ikut di sini.

## Uji
- Tes domain untuk butir 3; tes komponen atau Playwright yang gagal sebelum perbaikan untuk butir 2, 5, 6, 9, 10 dan 12; tes SQL bila ada migrasi (butir 5 dan 9).
- Tes layar tetap ramping: alur, akses, dan cek terukur (tidak ada teks terpotong, tombol sejajar bila bisa diukur). Tampilan dinilai Owner di Staging.
- Tangkapan QA 1280 dan 360 px di `docs/modul/hrd/qa-screenshot/p76/`, termasuk tabel kosong dua keadaan, Absen masuk, Jadwal Crew dua Outlet, dan popup Majoo. Bandingkan berdampingan dengan mockup.
- Jalankan tes lokal yang relevan sebelum push; CI penuh dipantau PM.

## Selesai bila
Semua 13 butir selesai, masing-masing satu commit; tes baru lulus; hub design system diperbarui (tabel kosong); `DEV-P76.md` dan `QA-P76.md` ditulis (termasuk diagnosis butir 2, keputusan wording butir 7, dan tabel yang tidak memakai komponen bersama); push cabang `codex/p76`; lapor setelah push (PM memantau CI).
