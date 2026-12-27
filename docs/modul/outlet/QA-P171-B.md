# QA P171-B · Koreksi 1

Tangkapan di `qa-screenshot/p171-b/` menyandingkan mockup di kiri dan aplikasi dengan data fiktif di kanan. Bukti baru diambil di Chromium terang pada 360 dan 1280 px.

| Butir | Hasil yang dibuktikan | Bukti |
|---|---|---|
| 9 | Rentang sah dari URL dipakai oleh rekap. Tanggal kalender yang tidak sah dan rentang terbalik diabaikan. Nomor dokumen tetap berupa teks karena halaman dokumen Outlet belum tersedia. | `p146-1b-bahan-stok.spec.ts`, `inventori-stok-detail-{360,1280}.png` |
| 31, 34 | Pilihan Status tampil di Buat dan Ubah Outlet. Opsi Buka nonaktif saat outlet baru atau belum lengkap. Tes juga memeriksa kedua judul. | `p146-outlet.spec.ts`, `daftar-outlet-form-{360,1280}.png` |
| 35 | Daftar Outlet memperlihatkan radius `1.250 m`. | `daftar-outlet-list-{360,1280}.png` |
| 36 | Semua Outlet menampilkan “Beda per outlet” untuk harga tersimpan yang berbeda. Saat outlet 02 dipilih, modal per kg tampil Rp15.000 dengan faktor konversi 1.000. Saat modal seragam, Semua Outlet menampilkan nilai Rp38.000 pada bahan contoh. | `p146-1b-bahan-stok.spec.ts`, `bahan-baku-form-{360,1280}.png` |
| 37 | Minimum umum `1.250`, minimum outlet 02 `2.500`, dan petunjuk pada kotak outlet 03 yang kosong `1.250`. | `p146-1b-bahan-stok.spec.ts`, `bahan-baku-minimum-{360,1280}.png` |
| 39 | Finance membuka mode baca di kedua sisi. Tangkapan memperlihatkan pengaturan outlet dan isian minimum nonaktif. | `bahan-baku-baca-{360,1280}.png` |
| 40 | Kartu stok menampilkan SKU, satuan dasar dan sumber. Identitas di bawah judul memuat outlet. | `inventori-stok-detail-{360,1280}.png` |
| 52 | Maps dan Baca titik berada pada baris yang sama. Pemeriksaan awal mengukur keduanya 36 px di aplikasi. | `daftar-outlet-maps-{360,1280}.png` |
| 55 | Pemeriksaan awal mengukur Jumlah satuan dan Simpan pada garis tengah yang sama di 1280 px. | `bahan-baku-form-1280.png` |
| 56 | Judul dan kartu tetap tampil saat memuat dan setelah permintaan detail gagal. Stok sekarang dan modal berisi “—” pada kedua keadaan di aplikasi. | `p146-1b-bahan-stok.spec.ts`, `inventori-stok-{memuat,galat}-{360,1280}.png` |
| Ringkas | Kode dan SKU tampil di bawah nama. Popup daftar outlet tetap terbuka dari ringkasan. Popup pemilih CK menampilkan SKU di bawah nama. | `daftar-outlet-list-{360,1280}.png`, `bahan-baku-list-{360,1280}.png`, `bahan-baku-pilih-ck-{360,1280}.png`, `p146-1b-bahan-stok.spec.ts` |
| Animasi P170 | Di CK dan Outlet, tombol Rincian Masuk tetap menggerakkan lebar saat dibuka dan ditutup. Saat mengetik “Bah” dengan rincian terbuka, Faktur tetap selebar hasil buka dan kolom rincian tidak memulai transisi lagi. | `p170-gerak-halus.spec.ts` |

## Tes

- Typecheck berhasil untuk 4 paket. Lint selesai tanpa galat dengan peringatan yang sudah ada di dua berkas referensi.
- Unit test seluruh repo dan build lewat `scripts/lokal/jalur.mjs` berhasil. Build menghasilkan 83 halaman.
- Jalur 3 menjalankan 51 tes Playwright di Chromium 360 dan 1280 px serta WebKit 360 px. Semua lulus. Sesi berasal dari Supabase lokal dan data menu memakai respons uji.
- Setelah merge P170, jalur 1 menjalankan ulang kedua suite Outlet dan suite gerak P170. Hasilnya 73 lulus dan 8 skenario khusus desktop dilewati pada profil HP. Keenam skenario animasi Inventori lulus di tiga profil. Supabase jalur 1 dimatikan.
- Uji Owner di Staging belum dilakukan.
