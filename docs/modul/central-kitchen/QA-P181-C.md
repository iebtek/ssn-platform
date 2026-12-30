# QA P181-C · Popup pemilih barang Central Kitchen

## Hasil

| Pemeriksaan | Hasil |
| --- | --- |
| Popup P181-B Outlet setelah merge | Lulus 8/8 pada Chromium 360 px |
| Regresi popup CK pada Chromium 360 px | Lulus 11/11 pada putaran fungsional final |
| Regresi popup CK pada Chromium 1280 px | Lulus 8/8 pada putaran fungsional final |
| Kerangka P181-A/B | Lulus. Komponen, pagination setelah pencarian, jumlah terpilih, dan pilihan lintas halaman diuji oleh `tests/p181-komponen.spec.ts` dan P181-B |
| Typecheck | Lulus |
| Lint | Lulus tanpa error. Ada peringatan lama di berkas referensi |
| Unit | 86 lulus, 0 gagal |
| Build | Lulus lewat `pnpm jalur build` |
| Pilih Semua | Tidak ada pada enam popup CK dan asersi terkait sudah diperbarui |
| Bukti layar | 13 PNG terang dengan ukuran 360×900 atau 1280×900, termasuk enam popup CK, tersimpan di `qa-screenshot/p181-c/` |

Tangkapan yang tersedia mencakup Purchase Order, Penjualan ke Outlet, Stok Opname, Acuan Produksi, Acuan Packing, dan Rencana Produksi. Ada satu tangkapan tambahan dari Faktur Pembelian CK pada 360 px.

CI cabang dijalankan di [workflow P181-C](https://github.com/iebtek/ssn-platform/actions/runs/52459889163). Saat laporan ini dibuat, status workflow masih berjalan. Cakupan CI memilih pemeriksaan web dan kode. P179 tidak dijalankan.

## Catatan uji

Satu percobaan membuat ulang semua bukti dengan helper screenshot berhenti pada runner Acuan setelah tes fungsional sebelumnya lulus. Bukti 13 PNG yang tercatat sudah diverifikasi ukurannya. Tes fungsional tanpa helper screenshot dan tes P181-B tetap lulus.

Belum diuji pada iPhone fisik, login Google sungguhan, atau Staging.

## Koreksi tinjauan PM

| Pemeriksaan | Hasil |
| --- | --- |
| `pnpm typecheck` | Lulus |
| `pnpm lint` | Lulus, 0 error dan 3 warning lama di berkas referensi |
| `pnpm test` | Lulus, suite unit 86 lulus dan suite paket terkait lulus |
| `pnpm build` | Lulus |
| `tests/p4-pembelian.spec.ts` Chromium 360 | Lulus 3/3 pada putaran sebelumnya setelah koreksi, mencakup tambah, hapus, tambah kembali lewat Terapkan |
| `tests/p181-komponen.spec.ts` Chromium 360 | Lulus 3/3 pada putaran sebelumnya |
| `tests/p8b-produksi.spec.ts` | Gagal pada fixture lama karena produk `Adonan Wonton e9806` tidak ditemukan sebagai checkbox di popup Atur Produk, sebelum pemeriksaan disabled. Ini belum membuktikan regresi di kode koreksi |
| Playwright jalur 5 pada putaran terakhir | Tidak dapat dimulai karena Supabase lokal gagal menulis telemetry di luar worktree |

Bukti layar P181-C yang sudah tersedia tetap 13 PNG terang ukuran 360×900 atau 1280×900 di `qa-screenshot/p181-c/`. P181-B sebelumnya lulus 8/8. Belum diuji di iPhone fisik, login Google sungguhan, atau Staging. CI koreksi baru menunggu push.

## Koreksi tes terakhir

| Tes jalur resmi 5 | Hasil |
| --- | --- |
| P4 `tests/p4-pembelian.spec.ts` Chromium 360 | Lulus 3/3 |
| P5 `tests/p5-stok.spec.ts` Chromium 360 | Lulus 3/3, termasuk Kategori aktif lalu `Hapus filter` dan hasil kembali |
| P8a `tests/p8a-acuan.spec.ts` Chromium 360 | 4/9 lulus. Lima alur popup timeout 120 detik di audit aksesibilitas sebelum pencarian berikutnya, termasuk dari database lokal yang sudah di-reset. Ini belum lulus penuh |
| P8b `tests/p8b-produksi.spec.ts` Chromium 360 | Lulus 2/2 terang dan gelap |
| P8f `tests/p8f-penjualan.spec.ts` Chromium 360 | Lulus 2/2 |
| P181 `tests/p181-komponen.spec.ts` Chromium 360 | Lulus 3/3 |
| Typecheck dan lint | Lulus. Lint 0 error, 3 warning lama di berkas referensi |

Asersi popup barang CK di P8a, P8b, dan P8f sekarang mengikat tombol di dialog dengan pola `Terapkan (n)`. P8b juga mencari produk melalui kotak Cari produk sebelum memeriksa checkbox pada dua pembukaan Atur Produk. Atur Kemasan yang memakai kerangka sama ikut diperbaiki. Perubahan belum dipush karena syarat PM meminta seluruh P4, P5, P8a, P8b, P8f, dan P181 lulus, sedangkan P8a masih terhambat timeout audit lokal.

## Koreksi Owner terakhir

- Kerangka `PopupPilihBarang` mengembalikan `type="search"` pada kotak cari. Selector popup yang terdampak di P8b dan P181-B memakai role `searchbox`, sedangkan selector isian biasa tetap `textbox`.
- Tiga selector checkbox P8a memakai nama aksesibel dengan awalan `Pilih `.

| Tes final jalur resmi 5 | Hasil |
| --- | --- |
| P4 `tests/p4-pembelian.spec.ts` Chromium 360 | Lulus 3/3 |
| P5 `tests/p5-stok.spec.ts` Chromium 360 | Lulus 3/3 |
| P8a `tests/p8a-acuan.spec.ts` Chromium 360 | Lulus 9/9 |
| P8b `tests/p8b-produksi.spec.ts` Chromium 360 | Lulus 2/2 terang dan gelap |
| P8f `tests/p8f-penjualan.spec.ts` Chromium 360 | Lulus 2/2 |
| P181 `tests/p181-komponen.spec.ts` Chromium 360 | Lulus 3/3 |
| P181-B `tests/p181-b-popup-outlet.spec.ts` Chromium 360 | Lulus 8/8 |
| Typecheck, lint, unit, build | Lulus. Lint 0 error dan 3 warning lama di berkas referensi |

P4 dijalankan dengan Storage lokal aktif melalui `NOTA_AI_MODE=contoh` agar fixture foto nota dapat diunggah. Tidak ada migrasi baru, P179, perubahan hak akses, atau perubahan Outlet.

## Perbaikan setelah CI WebKit merah (29 Des)

CI #52478971768 dan #52529309657 merah di WebKit. Batas 18 menit per bagian ikut habis sehingga sebagian tes tidak sempat jalan. Semua pemakai pola lama di `tests/` ditelusuri, tidak hanya yang tercatat merah.

| Kelompok kegagalan | Golongan | Tindakan |
| --- | --- | --- |
| Tombol `Terapkan` tanpa jumlah (P11, P14, P136, P149, P8, P9, alur pembelian, isian angka) | Tes usang | Diperiksa dengan jumlah pasti |
| Kotak cari dicari sebagai `textbox` (P12b, P156, P176b, P176c, P146, P6k) | Tes usang | Memakai `searchbox` |
| Label centang tanpa `Pilih ` (P12c, P9k, P9t) | Tes usang | Nama lengkap baru |
| Barang tidak ada di halaman pertama (P9y, P11d, P11l, P14b, isian angka) | Tes usang | Barang dicari dulu |
| P88, tabel melewati tombol Terapkan | Bug aplikasi | Satu area gulir, kepala tabel tetap |
| P8c, jenis barang hilang dari baris | Bug aplikasi | Dipulihkan |
| P156 dan P9z, pesan kosong berubah | Bug aplikasi | Dipulihkan |
| Jarak tombol Jenis dan Kategori hilang, ditemukan dari tangkapan layar | Bug aplikasi | Jarak 8 px, dijaga P169 |

| Pemeriksaan jalur 5, 45 berkas tes terdampak | Hasil |
| --- | --- |
| Chromium 360 | Bagian pertama 398 lulus, 2 gagal (P136 stok-terbuang dan P14b). P14b diperbaiki, lalu bagian sisa beserta P14b 57 lulus, 0 gagal. Dibagi dua karena sesi terputus |
| Chromium 1280 | 444 lulus, 0 gagal |
| WebKit 360 | 417 lulus, 2 gagal (P136 stok-terbuang dan P146 isi Paket) |
| Ulang 9 berkas setelah perbaikan jarak tombol | 41, 41, dan 46 lulus, 0 gagal |
| Typecheck, lint, unit, build | Lulus. Unit 86/86, lint 0 error dan 3 warning lama |

Dua kegagalan lokal itu juga terjadi di `main`:

- P136 stok-terbuang gagal dengan angka yang sama (0,96716) di salinan `main` pada database lokal yang sama. Pesan galatnya terpotong sekitar 3%.
- P146 isi Paket gagal acak sebelum popup dibuka. Di `main` 2 dari 15 kali, di cabang ini 5 dari 15 kali.

Bukti layar P181-C diperbarui menjadi 14 PNG. Belum diuji di iPhone fisik, login Google sungguhan, atau Staging.

CI cabang pada commit `dcc11365`: [#52553083154](https://github.com/iebtek/ssn-platform/actions/runs/52553083154) hijau. WebKit 458, 409, dan 502 lulus. Chromium 1280 1.459 lulus. Job `check` 1.499 tes browser lulus. Tidak ada yang gagal, flaky, atau tidak sempat jalan. P136 stok-terbuang lulus di sana pada percobaan pertama. Commit sesudahnya hanya mengubah catatan ini.

## Pelengkap sebelum gabung (Owner memilih B, 29–30 Des)

| Permintaan | Hasil | Penjaga |
| --- | --- | --- |
| Rencana Produksi: Kategori, SKU di bawah nama, cari lewat SKU | Selesai tanpa database baru | `tests/p181-c-popup-ck.spec.ts`, termasuk saat SKU dan Kategori gagal dimuat |
| Acuan Produksi: SKU pada opsi Produk tampil dan bisa dicari | Selesai | `tests/p181-c-popup-ck.spec.ts` |
| Spasi ganda di pencarian kembali cocok | Selesai di kerangka bersama, berlaku untuk popup CK dan Outlet | `tests/p181-c-popup-ck.spec.ts` dan `tests/p181-komponen.spec.ts` |
| Daftar panjang popup Outlet bisa digulir vertikal | Ketujuh popup diuji dengan 40 baris: baris terakhir tercapai dan bisa dicentang, kepala tabel tetap terlihat, tabel tidak menutupi Terapkan | `tests/p181-b-popup-outlet.spec.ts`. Saat gulir sengaja dimatikan, ketujuh tes gagal seperti seharusnya |

Tidak ada butir yang membutuhkan migrasi atau RPC. Saringan Kategori popup Outlet tidak dikerjakan (P181-E).

E2e jalur 5, 78 berkas tes yang memakai popup atau layar terkait:

| Proyek | Lulus | Gagal | Tidak dijalankan oleh tesnya sendiri |
| --- | --- | --- | --- |
| Chromium 360 | 704 | 12 | 17 |
| Chromium 1280 | 696 | 9 | 15 |
| WebKit 360 | 617 | 11 | 92 |

Penyebab kegagalan lokal:

- `p14c-1-pembayaran` (9 di tiap proyek): fixture-nya hanya menerima jalur 1–3 dan CI, jadi selalu menolak jalur 5.
- `p136-tabel-geser` stok-terbuang (Chromium 360 dan WebKit): kegagalan lama yang juga ada di `main`, tergantung nama barang di database lokal.
- `p8f-penjualan` simpan Pembeli (Chromium 360): 74 Pembeli sisa uji membuat baris baru jatuh di urutan 35, di luar halaman pertama yang berisi 25.
- `p11d-produksi-db` Telat Input (WebKit): putaran berjalan melewati pukul 00.00 WIB. Diulang sesudahnya, lulus 5 dari 5.
- `p170-gerak-halus` Inventori Stok Outlet (Chromium 360): gagal acak, 2 dari 20 saat diulang. Layarnya tidak memakai kode yang diubah. Belum dibandingkan dengan `main`.

Tangkapan layar menunjukkan nama panjang terpotong di HP pada Atur Produk. Sel nama kini memakai susunan yang sama dengan Purchase Order CK: nama tidak keluar dari sel dan nama lengkap terbuka saat diketuk, dijaga tes baru. Sesudah perbaikan itu, di tiga proyek: tes popup CK diulang dua kali lulus 18 dari 18, dan enam berkas Rencana, Log, serta isian angka lulus 105, gagal 0, dilewati oleh tesnya sendiri 33. 78 berkas tadi tidak diulang seluruhnya di lokal, melainkan lewat CI.

Typecheck, lint (0 error, 3 warning lama), unit 86/86, dan build lulus. Belum diuji di iPhone fisik, login Google sungguhan, atau Staging.

CI cabang pada commit `6936466d`: [#52577600729](https://github.com/iebtek/ssn-platform/actions/runs/52577600729) hijau. WebKit 461, 413, dan 505 lulus (1.379). Chromium 1280 1.469 lulus. Job `check` 1.509 tes browser lulus. Tidak ada yang gagal atau flaky, jadi kelima kelompok kegagalan lokal di atas tidak muncul di CI. Commit sesudahnya hanya mengubah catatan ini.

## Review kedua · bukti QA tambahan

Tes `tests/p181-c-popup-ck.spec.ts` sekarang mencakup seluruh enam pemakai popup CK secara interaktif.

- Purchase Order memeriksa kolom Pilih, Nama, Kategori, Satuan, menerapkan pilihan, lalu menguji pilih kategori A+B, filter A, mengubah pilihan, dan memastikan barang B tetap masuk.
- Penjualan ke Outlet memeriksa kolom Barang, Stok CK, Satuan, Harga Jual, lalu memastikan `Terapkan (1)` menambah barang.
- Stok Opname memeriksa kolom Pilih, Nama, Kategori, Satuan, Jenis, Stok Sistem, lalu menguji pilihan lintas filter A+B seperti PO.
- Acuan Packing memeriksa kolom pemilih bahan dan memastikan `Terapkan (1)` menambah bahan ke tabel Komposisi.
- Fallback identitas diuji saat `ck_produk` gagal dan saat `ck_kategori` gagal. Keduanya tetap menampilkan galat gabungan, pilihan produk tetap bisa dicentang, dan data identitas muncul setelah Coba lagi.

Perbandingan `tests/p170-gerak-halus.spec.ts:142` dengan `origin/main` menunjukkan baris dan perilakunya identik. Tidak ada perubahan P170 di cabang ini, sehingga kegagalan acak P170 sebelumnya tidak dapat dikaitkan dengan P181-C.

| Pemeriksaan tambahan | Hasil |
| --- | --- |
| `tests/p181-c-popup-ck.spec.ts` Chromium 360 | Lulus 8/8 |
| Regresi P4, P5, P8a, P8b, P8f, P181-B | Lulus 34/34 |
| `pnpm typecheck` | Lulus |
| `pnpm lint` | Lulus, 0 error dan warning lama tetap ada |
| `pnpm test` | Lulus |
| `pnpm build` | Lulus |

## Koreksi fixture CI

## Koreksi nama panjang pada DialogAtur

| Skenario | Hasil |
| --- | --- |
| Acuan Produksi, nama bahan terpotong, Chromium 360 | Lulus sesudah patch |
| Acuan Produksi, nama bahan terpotong, WebKit 360 | Lulus sesudah patch |
| Acuan Packing, nama bahan terpotong, Chromium 360 | Lulus sesudah patch |
| Acuan Packing, nama bahan terpotong, WebKit 360 | Lulus sesudah patch |
| Regresi Acuan Produksi, Chromium/WebKit 360 | Lulus 2/2 |

Tes baru gagal sebelum patch pada keempat kombinasi browser dan popup karena tooltip nama lengkap tidak muncul setelah ketukan. Sesudah patch, tes memeriksa nama lengkap pada tooltip, nama tetap berada di dalam sel, dan checkbox tetap tidak terpilih. Bukti terang 360 px tersimpan di `qa-screenshot/p181-c/acuan-produksi-nama-lengkap-360.png` dan `acuan-packing-nama-lengkap-360.png`.

Helper lintas filter kini memakai kategori bahan yang sudah tersedia di fixture CI. Bila fixture hanya menyediakan satu kategori, helper membuat bahan kedua dengan `kategori_baru` melalui jalur simpan bahan yang sudah digunakan fixture, tanpa menambah RPC atau mengubah aplikasi. P181-C tetap membuktikan pilihan A+B, filter A, ubah pilihan, dan B tetap dipertahankan.

| Tes setelah koreksi fixture | Hasil |
| --- | --- |
| P181-C | Lulus 8/8 |
| Regresi P4 dan P5 | Lulus 6/6 |
