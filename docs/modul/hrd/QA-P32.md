# QA P32 · Revisi uji HRD 9 Des

## 1. Layar baca Panduan

Lulus di Chromium 360 dan 1280 dengan dokumen contoh yang sama pada dua build. Tes memeriksa tepi kiri dan lebar banner, kartu, dan kolom, posisi kolom di tengah, ukuran teks 16/28 px, judul Heading 20 px, serta konfirmasi setelah gulir. Tangkapan Owner menjadi acuan susunan awal. Build asal tangkapan itu belum bisa diidentifikasi dari gambar saja.

- [Banding sebelum dan sesudah · 360 px](qa-screenshot/p32/banding-baca-360.png)
- [Banding sebelum dan sesudah · 1280 px](qa-screenshot/p32/banding-baca-1280.png)

## 2. Enam daftar di HP dan laptop

20 tes Chromium lulus pada putaran butir 2, termasuk P30. Pemeriksaan mencakup urutan kolom, semua kolom tersedia, petunjuk cari, pagination tersembunyi untuk data pendek, halaman tidak melebar, serta kedua tepi tabel tetap pada tempatnya selama digeser. Baris pengajuan Data Karyawan memeriksa latar sel beku opak. Di 1280 px seluruh kolom muat dengan data contoh, sehingga bukti geser diambil pada 360 px.

## 3. Status per kategori

Lulus di Chromium 360, Chromium 1280 dan WebKit 360. Kategori contoh Tersinkron, Gagal dan Belum diisi menampilkan hasil masing-masing. Tes memeriksa elipsis terpakai (teks lebih lebar dari sel), isi tooltip utuh, ikon gagal, sorot opak, dan pengaturan kolom Sinkron terakhir.

## 4. Popup Hasil sinkron

P24 dan P30 lulus di Chromium 360 dan 1280 untuk hasil campuran dan semua berhasil. Tes melihat lencana, jumlah dokumen dan dilewati, satu tombol Tutup, dan tautan yang membuka kategori tepat dengan galat tetap pada barisnya.

## 5. BUG-15 · Unduh gambar

Tes unit memakai respons tiruan. Lihat [QA BUG-15](QA-BUG15.md). Unduhan gambar nyata dan pemasangan Edge Function di Staging baru dapat dikonfirmasi setelah cabang digabung ke main.

## 6. Cek harga Faktur

Tiga profil lulus untuk skenario tanda nota dan barang luar PO, termasuk cek warna latar token peringatan, dua nominal dalam teks tebal, label normal, ikon, dan hitungan sesudah perubahan harga.

## Bukti layar aplikasi

| Daftar | HP 360 awal | HP 360 digeser | Laptop 1280 |
| --- | --- | --- | --- |
| Broadcast | [Awal](qa-screenshot/p32/broadcast-360-awal.png) | [Digeser](qa-screenshot/p32/broadcast-360-geser.png) | [Laptop](qa-screenshot/p32/broadcast-1280-awal.png) |
| Dokumen | [Awal](qa-screenshot/p32/dokumen-360-awal.png) | [Digeser](qa-screenshot/p32/dokumen-360-geser.png) | [Laptop](qa-screenshot/p32/dokumen-1280-awal.png) |
| Kelola kategori | [Awal](qa-screenshot/p32/kategori-360-awal.png) | [Digeser](qa-screenshot/p32/kategori-360-geser.png) | [Laptop](qa-screenshot/p32/kategori-1280-awal.png) |
| Data Karyawan | [Awal](qa-screenshot/p32/data-karyawan-360-awal.png) | [Digeser](qa-screenshot/p32/data-karyawan-360-geser.png) | [Laptop](qa-screenshot/p32/data-karyawan-1280-awal.png) |
| Panduan Outlet | [Awal](qa-screenshot/p32/panduan-360-awal.png) | [Digeser](qa-screenshot/p32/panduan-360-geser.png) | [Laptop](qa-screenshot/p32/panduan-1280-awal.png) |
| Pengumuman Outlet | [Awal](qa-screenshot/p32/pengumuman-360-awal.png) | [Digeser](qa-screenshot/p32/pengumuman-360-geser.png) | [Laptop](qa-screenshot/p32/pengumuman-1280-awal.png) |

- Tooltip galat kategori [HP](qa-screenshot/p32/kategori-360-tooltip.png) dan [laptop](qa-screenshot/p32/kategori-1280-tooltip.png).
- Hasil sinkron campuran [HP](qa-screenshot/p32/hasil-sinkron-360.png) dan [laptop](qa-screenshot/p32/hasil-sinkron-1280.png).
- Cek harga [HP](qa-screenshot/p32/cek-harga-360.png) dan [laptop](qa-screenshot/p32/cek-harga-1280.png).

Seluruh contoh memakai data fiktif. Komponen tabel asli memakai lebar isi, sehingga nama panjang di HP menyisakan lebih sedikit ruang untuk Status daripada beberapa baris mockup. Ketuk judul panjang untuk melihat teks utuh. Di laptop semua kolom contoh muat dalam satu tampilan, sehingga tidak ada keadaan geser terpisah.

## Batas uji

Tangkapan memakai browser lokal, termasuk WebKit untuk tes. HP asli, login Google, dan sinkron Google nyata belum diuji. Pada putaran 874d8f59, sinkron parsial masih memakai panggilan RPC terpisah. Revisi di bawah menambahkan tes pembatalan transaksi. Uji SOP Outlet di Staging menunggu pemasangan Edge Function melalui main.

## Putaran akhir lokal

Typecheck, lint, unit, dan build lulus. Playwright lulus 78/78 di Chromium 360/1280 dan WebKit 360, satu worker. Cakupannya P32, P30, P29, P24, P21b, P15b, dan P14z2. Tes P15b memakai Edge dengan mode contoh. Asersi lama yang melarang gulir tabel Panduan diganti dengan cek gulir hanya pada wadah tabel dan lebar halaman tetap 360 px. Tes Google tiruan lulus 13/13 dan tes SQL parsial lulus 4/4. Peninjau kedua memeriksa ulang perbaikan tanpa menemukan penghalang baru.

## Revisi setelah 874d8f59

- SQL memeriksa bahwa sumber SPK lama tetap bisa dipakai bila pengganti belum siap, sumber yang sengaja dikosongkan atau terbukti masuk sampah berhenti dipakai, dan izin RPC tetap tertutup bagi pengguna biasa. Tes membatalkan transaksi pada penulisan status dan memeriksa bahwa dokumen baru, penandaan file hilang, dan status tidak tersisa sebagian.
- Edge tiruan memeriksa satu panggilan simpan saat satu dokumen gagal dan satu berhasil. Pengganti template dengan gambar gagal tidak memanggil RPC perubahan sumber. Respons Google asli dan pencabutan akses yang tidak bisa dibedakan dari 404 belum diuji.
- Bukti 360 px: [Dokumen](qa-screenshot/p32/dokumen-360-awal.png) dan [Broadcast](qa-screenshot/p32/broadcast-360-awal.png). Tes mengukur batas lencana Status terhadap kolom pertama dan Aksi. Ketuk pada layar HP, sorot di laptop, dan gulir ke kolom panjang diperiksa pada data fiktif.
- Rincian galat per dokumen: [HP](qa-screenshot/p32/kategori-360-rincian.png) dan [laptop](qa-screenshot/p32/kategori-1280-rincian.png). Tes juga memeriksa penyaringan tautan dan kredensial, status lokal tetap tersedia setelah membuka kategori, retry daftar tanpa muat ulang, dan hitungan dilewati saat semua dokumen gagal.
- Turbo dry-run menampilkan pengunduh, tes Google, helper berkas, dan helper sumber sebagai input cache unit domain.

Build revisi lulus typecheck, lint, unit dan build. Putaran regresi enam spes HRD lulus 63/63. Setelah koreksi terakhir, spes P32 lulus lagi 24/24 di Chromium 360/1280 dan WebKit 360. Database jalur 3 direset tanpa seed sebelum 2.120 tes SQL lulus. Empat belas tes Edge/Google tiruan dan pemeriksaan tipe fungsi Edge juga lulus. Peninjau kedua mengecek ulang perbaikan status kolom asing dan retry ketika data lama tetap tampil. CI remote dan Staging belum diuji pada putaran ini.

### Jalur CI handler Edge

Di salinan bersih dari `git archive`, pemanggilan langsung sebelum penyiapan gagal dengan `ERR_MODULE_NOT_FOUND`. Blok shell yang sama persis dengan langkah CI kemudian lulus 1 skenario handler dengan seluruh asersinya, memakai Node 26 dan Bash 3.2 lokal. Uji memakai respons tiruan untuk penyimpanan parsial satu RPC, penyaringan pesan, pengganti template yang gagal dikonversi, penolakan Inventory, dan status `permintaan_gagal`. Asersi yang sengaja dibuat gagal hanya di salinan uji membuat langkah CI keluar dengan status gagal. Pada kedua putaran, folder runner sementara dibersihkan dan berkas hasil persiapan tetap tidak ada di checkout. Runner GitHub belum dijalankan pada putaran ini.

### CI 48368218223 · Pengumuman Team Outlet

Tes P21a lama mengharapkan wadah tanpa gulir. Kegagalan terulang lokal pada Chromium 360 dengan lebar isi 584 px dan wadah 326 px. Tabel Pengumuman sudah mengikuti P32. Tes kini memeriksa gulir di dalam wadah pada 360 px, lebar halaman tetap, Status di kolom kedua dan terlihat penuh pada posisi awal, serta Judul dan Aksi tetap di tempat saat digeser. Keterangan wajib dapat dibaca setelah digeser dan tautan Aksi masih bisa membuka pengumuman. Asersi akses per peran dan konfirmasi tetap diuji. Lulus di Chromium 360/1280 dan WebKit 360.

### CI 48368218223 · Template SPK di Dokumen

Asersi nol tombol dengan nama persis Template SPK juga gagal lokal. P22b menghapus tombol khusus di kepala layar. P32 memakai nama tersebut untuk pemicu tooltip di sel Judul. Tes sekarang memastikan tombol yang bernama persis Template SPK hanya ada di sel tersebut, membuka tooltip bila terpotong di HP, dan tidak membuka dialog pengaturan. Filter kategori Template dan tombol Atur di kolom Aksi tetap diuji. Lulus di Chromium 360/1280 dan WebKit 360.

CI mencatat tes pemeriksaan sesi berkala dan tes Inventory membuat Faktur sebagai flaky. Keduanya mencapai timeout 120 detik pada percobaan pertama lalu lulus saat diulang. Keduanya juga lulus pada ketiga profil dalam putaran lokal terarah yang mencakup empat skenario, 12/12 lulus.

### CI 48368218223 · Kasus flaky

Pemeriksaan sesi berkala gagal sekali dalam tiga pengulangan lokal pada Chromium 1280. Jejak tes menunjukkan `requestfailed` sudah tiba dan jam virtual sudah maju, tetapi tidak ada permintaan peran pada tick pemulihan. Penjaga sesi melewati tick bila pemeriksaan sebelumnya masih berjalan. Tes sekarang menunggu respons peran pada tick virtual berikutnya dan tetap memeriksa respons Inventory yang sukses serta halaman yang sama tetap terpasang. Lulus 10/10 pengulangan pada profil yang semula flaky.

Kasus Inventory membuat Faktur di `p14a-peran-purchasing.spec.ts` lulus 3/3 pengulangan WebKit 360. Timeout pertama hanya tercatat di CI dan tidak terulang lokal, sehingga tes dan alur Purchasing dibiarkan seperti semula.
