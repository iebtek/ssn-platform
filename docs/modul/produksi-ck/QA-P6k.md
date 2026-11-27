# QA P6k · Kecepatan CK sebelum live

Build statis sebelum perubahan berasal dari `a4b1e32`. Kedua versi memakai Supabase lokal jalur 2, Chromium 360 px, CPU 4× lebih lambat, unduh 9 Mbps, unggah 1,5 Mbps, dan tambahan 150 ms per permintaan Supabase di atas latensi dasar 20 ms. Angka adalah median tiga percobaan. Buka memakai konteks browser baru sampai isi tampil. Pindah dihitung dari klik tautan sidebar sampai isi tampil. Simpan dihitung dari konfirmasi final sampai pesan tersimpan. JS dihitung dari berkas unik yang diminta sebelum isi tampil dan dikompresi gzip. Jumlah permintaan mencakup semua permintaan Supabase sampai titik yang sama.

Seed menambahkan sekitar 120 bahan, 30 supplier, dan 50 dokumen per menu. Jalur 2 juga menyimpan data uji dari putaran sebelumnya. Potret saat benchmark berisi 233 bahan, 171 supplier, 341 PO, 363 Faktur, 51 Opname, dan 139 Terbuang. Simpan menambah dokumen selama pengujian. Beban ini lebih besar dari acuan brief dan laptop dipakai bersama. Angka tidak mewakili uji perangkat asli.

## Sebelum → sesudah

Target yang dinilai di brief adalah buka Beranda, Daftar Stok, dan PO ≤ 2.000 ms, pindah semua menu ≤ 500 ms, dan simpan final ≤ 1.000 ms. Target buka juga ditampilkan sebagai pembanding untuk layar lain yang ikut diukur.

| Layar | Buka (ms) | Pindah (ms) | Simpan (ms) | JS gzip (KiB) | Permintaan Supabase |
| --- | ---: | ---: | ---: | ---: | ---: |
| Beranda CK | 1.098 ✅ → 1.273 ✅ | 320 ✅ → 359 ✅ | — | 417,8 → 417,8 | 1 → 1 |
| Bahan Baku | 1.446 ✅ → 1.518 ✅ | 1.193 ❌ → 1.174 ❌ | — | 489,3 → 489,3 | 6 → 6 |
| Supplier | 1.489 ✅ → 1.549 ✅ | 727 ❌ → 728 ❌ | — | 482,5 → 482,5 | 2 → 2 |
| Daftar Stok | 1.709 ✅ → 1.672 ✅ | 1.203 ❌ → 1.222 ❌ | — | 520,0 → 520,1 | 7 → 7 |
| Purchase Order | 2.074 ❌ → 1.596 ✅ | 1.242 ❌ → 1.217 ❌ | 1.499 ❌ → 962 ✅ | 498,4 → 498,4 | 7 → 7 |
| Faktur Pembelian | 2.043 ❌ → 2.079 ❌ | 1.696 ❌ → 1.220 ❌ | 1.514 ❌ → 995 ✅ | 498,4 → 498,4 | 8 → 8 |
| Stok Opname | 1.762 ✅ → 1.529 ✅ | 830 ❌ → 698 ❌ | 260 ✅ → 344 ✅ | 497,4 → 497,4 | 7 → 7 |
| Stok Terbuang | 1.640 ✅ → 1.454 ✅ | 1.274 ❌ → 1.167 ❌ | 1.906 ❌ → 1.385 ❌ | 497,4 → 497,4 | 7 → 7 |

Buka Beranda, Daftar Stok, dan PO memenuhi target. Buka Faktur masih 2.079 ms pada pengukuran tambahan, dengan 8 permintaan dan sekitar 498 KiB JS sampai siap. Simpan PO dan Faktur sekarang memenuhi target setelah membaca ulang katalog dan baris secara paralel. Simpan Terbuang masih melewati 1 detik. Foto membutuhkan penerbitan draf, pembacaan ID baris, unggah, dan finalisasi. Usulan untuk putaran berikutnya adalah fungsi khusus yang mengembalikan ID baris bersama hasil simpan draf dan menangani finalisasi sesuai aturan pemulihan foto.

Pindah ke daftar data dan dokumen masih melewati 500 ms. Daftar memuat ulang data setelah pindah rute, memakai maksimal 8 permintaan Supabase dan sekitar 480–520 KiB JS pada pembukaan awal. Usulan berikutnya adalah uji ulang pada database jalur bersih sesuai ukuran brief, lalu ukur pemuatan awal daftar bersama di Beranda dengan penyimpanan sementara per sesi dan pembaruan setelah mutasi. Uji perangkat asli tetap diperlukan pada langkah 17.

## Menu dan gladi impor

- **Menu lulus.** Tes memastikan menu acuan absen dari sidebar dan hasil pencarian. Menu operasional tetap bisa ditemukan. [Tangkapan Chromium 360](qa-screenshot/p6k/menu-chromium-360.png)
- **Gladi impor sebagian.** Owner memilih kedua berkas dari sumber acuan di dialog lokal. Pemeriksaan selesai dalam 2.905 ms dan jumlah cocok, yaitu 122 bahan, 52 produk, serta 28 supplier. Konfirmasi terkunci karena jalur 2 sudah berisi data dan aturan nama lama lebih dari 30 karakter hanya berlaku pada impor awal ke database kosong. Data jalur dipertahankan. Durasi simpan dan pemeriksaan tiga layar setelah impor asli belum terbukti. Tes P3 dengan data fiktif berhasil menyimpan impor dan memeriksa datanya setelah simpan.

## Pemeriksaan lokal

- Typecheck, lint, tes unit, build statis, dan seluruh 327 tes SQL lulus.
- Chromium 360 meluluskan 10 tes menu, data induk, serta PO/Faktur. Alat ukur juga menyelesaikan tiga simpan final Opname dan Terbuang per build, termasuk foto Terbuang.
- Tiga tes regresi P5 berhenti sebelum membuka layar. `tests/p5-stok.spec.ts` hanya mengizinkan port 54321, 60101, dan 60301, sementara jalur 2 memakai 60201. Perlu penyesuaian dari pemilik spec bila akan dijalankan di jalur 2.
- CI cabang, Staging, 1280 px, dan perangkat asli belum diverifikasi di putaran ini.
