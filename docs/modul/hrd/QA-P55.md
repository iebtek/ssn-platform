# QA P55 · Tunjangan dan penyesuaian

## Hasil

| Kriteria | Status | Bukti |
| --- | --- | --- |
| Tanda dan pembulatan rupiah | Lulus | 6 tes domain P55 meliputi pecahan terbesar, seri ID, tim kosong, hari nol, kelayakan Reward, perubahan manual termasuk nol, dan catatan. Hitung P53/P54 dengan masukan fiktif Reward 100, Bonus 50, Selisih 20, Potongan 7 menghasilkan TF 2 bertambah Rp123. TF 1 beku tetap Rp12.000. |
| Simpan utuh, akses, catatan dan kunci | Lulus | 48 tes SQL P55 di Supabase lokal jalur 2. HRD bisa menyimpan, Owner hanya membaca, Finance tidak dapat menulis, Crew tidak dapat membaca. Batch dengan satu baris tanpa catatan batal seluruhnya. Periode terkunci, draf basi, pecahan rupiah, dan ID di luar periode ditolak. |
| Rekap dan revisi slip | Lulus untuk kontrak P55 | SQL membuktikan keempat nominal masuk ke data sumber P54, TF 1 beku utuh, slip lama utuh, dan riwayat menandai perubahan nominal untuk P58. Regresi P54 periode dan retensi lulus 31 pemeriksaan. Uji kunci transaksi P54 juga lulus. |
| Status Reward P56 dan edit manual | Lulus | SQL membuktikan status mati memberi Reward Rp0 pada P54, nilai manual tersimpan dan muncul kembali saat status aktif, serta simpan catatan tetap berjalan saat status mati. SQL juga menolak Reward baru pada baris riwayat saja dan saat skema berubah menjadi tidak berhak. Penerima transfer yang ikut Rekap normal tetap berhak. Kelengkapan pasangan jam, batas durasi Outlet, status perlu dicek, Banding lupa absen, dan karyawan nonwajib ikut diuji. Playwright memeriksa isian Reward tertutup bagi skema tidak berhak, nominal tersimpan tetap ada, dan kolom Selisih stok masih bisa disimpan. |
| Bagi per Outlet, Batal, dan Simpan | Lulus | Playwright memeriksa total Rp3.001 dibagi Rp2.001/Rp1.000/Rp0, perubahan manual menjadi total aktual Rp3.100, Simpan → reload → total Rp6.000 menghasilkan Rp2.100/Rp2.000. Edit tabel menjadi nol atau sama dengan bagian awal tetap manual. Rencana Outlet, jenis, dan bulan lain terpisah. Batal membuang perubahan dialog. Satu Simpan mengirim dua baris draf walau satu tersaring. |
| Catatan wajib dan tinggi baris | Lulus | Playwright memeriksa bingkai galat melalui `aria-invalid`, tinggi baris tetap sama, jumlah di bilah bawah, penjelasan lewat ketuk HP dan arahkan kursor laptop, Simpan terkunci sampai diisi, dan satu pesan berhasil. |
| Tabel bersama dan ukuran layar | Lulus | 15 skenario Playwright P55 pada Chromium 360/1280 dan WebKit 360. Dua pengukuran bilah Chromium lulus ulang. Pengukuran bilah P55 di WebKit dilewati sesuai cakupan. Halaman P55 dan Supplier dibuka berdampingan di 360 dan 1280. Tepi kiri judul, cari, tabel, dan pagination sejajar. Pilihan bulan dan pengantar menambah ruang di atas tabel P55. Pagination mengikuti kaki tabel, tampil dengan 28 baris dan hilang saat filter menyisakan 2 baris. Di 360 px, tabel bisa digeser dan Nama tetap beku. Keseragaman daftar CK lulus di kedua ukuran Chromium. WebKit dilewati oleh tes CK sesuai konfigurasi. |
| Migrasi naik dari P54 | Lulus | `node tests/p55-upgrade.mjs supabase_db_ssn-ck-jalur-2` menjalankan keempat berkas migrasi P55 pada skema P54 dalam transaksi. 13 pemeriksaan mencakup Bonus/Potongan lain lama tanpa Catatan di periode terbuka dan tertutup, angka tepat di batas dan di atas batas, snapshot dan TF 1 beku utuh, serta validasi ketat saat simpan baru. |
| Dua tab menyimpan bersamaan | Lulus | `node tests/p55-kunci-bersamaan.mjs supabase_db_ssn-ck-jalur-2` memakai dua sesi aktif. Tab B terbukti menunggu kunci bulan yang dipegang Tab A. Setelah Tab A commit, Tab B gagal karena revisi nominal lama atau revisi rencana lama. Untuk konflik rencana, nominal dan audit Tab B ikut batal. |
| Pemeriksaan repo | Lulus | `pnpm typecheck` lulus 4 paket. `pnpm lint` tanpa galat dengan 3 peringatan yang sudah ada di referensi. `pnpm test` lulus, termasuk Vitest 414 tes dan 2 dilewati, serta cakupan domain 90,68%. `pnpm jalur build` lulus memakai konfigurasi build jalur 2. |

## Uji ulang CI 49045899082

Chromium 360 dan 1280 gagal karena penjaga bilah menunggu tombol Buat dokumen di layar P55. Setelah skenario membuka periode contoh sebagai HRD dan layar memakai tata letak formulir Pengaturan gaji, kedua pemeriksaan bilah lulus dengan jarak ke dasar kartu maksimal 1 px. Sembilan skenario P55 lulus ulang di Chromium 360/1280 dan WebKit 360. Penjaga bilah P55 dilewati di WebKit sesuai cakupannya. Typecheck, lint, tes repo, dan build lulus ulang. Empat tangkapan tetap sama setelah diambil ulang.

## CI 49058157765 percobaan 1

WebKit shard 3/3 berhenti saat AWS ECR menjawab `Rate exceeded` pada dua percobaan unduhan image Edge Runtime. Playwright belum mulai, sehingga langkah unggah tidak menemukan `webkit-3.zip`. Bukti kegagalan berada di persiapan runner. Pengujian P55 tetap masuk cakupan pada CI ulang cabang.

Jalur 2 menjalankan shard WebKit 3/3 dengan Edge Runtime lokal yang sudah tersedia. Hasilnya 194 lulus, 6 dilewati, dan 1 gagal di tes P8e3 Penjualan Central Kitchen karena pemilih menemukan dua tombol Buat dokumen saat daftar kosong. Kelima skenario P55 lulus dan arsip `webkit-3.zip` lulus pemeriksaan `unzip -tq`. Typecheck, lint, tes repo, build, dan 13 tes skrip persiapan juga lulus. Akses unduhan ECR dari runner dengan cache kosong masih menunggu CI ulang.

## Tangkapan tema terang

| Layar | HP 360 px | Laptop 1280 px |
| --- | --- | --- |
| Tunjangan/Penyesuaian | [input-360](qa-screenshot/p55/input-360.png) | [input-1280](qa-screenshot/p55/input-1280.png) |
| Bagi per Outlet | [input-bagi-360](qa-screenshot/p55/input-bagi-360.png) | [input-bagi-1280](qa-screenshot/p55/input-bagi-1280.png) |

## Belum terbukti

- Playwright memakai data fiktif untuk respons Rekap dan penyesuaian. RPC dan hitungan Rekap diperiksa terpisah. Alur dengan layanan P54/P55 yang berjalan bersama di Staging, login Google dan iPhone asli belum diuji.
- Terbitnya versi Revisi dan lonceng karyawan menunggu P58. Pembayaran sungguhan dan data gaji Sheet asli belum diuji.
- CI cabang dan penerapan migrasi ke Staging diverifikasi PM setelah push.

## Cara uji Owner di HP

Buka **Head Office › Gaji › Tunjangan/Penyesuaian** dengan peran HRD. Pilih bulan contoh, bagi **Selisih stok** satu Outlet, ubah satu bagian, dan ketuk **Masukkan ke tabel**. Simpan dan muat ulang halaman. Buka dialog, naikkan total, lalu periksa bagian manual tetap dan bagian lain ikut dihitung. Coba Bonus tanpa Catatan, ketuk ikonnya, lalu lengkapi dan ketuk **Simpan**. Buka **Rekap gaji** dan cek TF 2 beserta TF 1 yang sudah dibayar. Geser tabel dan perhatikan Nama tetap beku.
