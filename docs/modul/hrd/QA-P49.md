# QA P49 · Jadwal Outlet dan Central Kitchen

## Hasil pada Supabase lokal jalur 1

| Kriteria | Hasil dan bukti |
|---|---|
| Versi efektif pada tanggal yang dipilih | Lulus. SQL memeriksa tanggal mundur, alasan kosong, pola belum lengkap, versi mendatang, dan tanggal berlakunya. Pembaca per orang, Outlet dan tanggal mengembalikan null bila belum ada jadwal. |
| Revisi tanggal sama dan riwayat lama | Lulus. SQL membuktikan revisi baru efektif, audit perubahan dan pengeluaran anggota tercatat, serta snapshot lama tetap utuh. Browser membuka riwayat dua versi dan snapshot lewat ikon mata. |
| Simpan tetap berjalan saat ada peringatan | Lulus. SQL menyimpan tujuh hari Masuk. Browser menyimpan pola yang menimbulkan peringatan lintas Outlet dengan tanggal dan alasan. |
| Tambah lintas Outlet | Lulus untuk cari, konfirmasi, tambah ke draf, dan peringatan. SQL membuktikan Outlet asal tidak berubah dan peringatan dapat membaca versi Outlet lain yang mulai lebih dari sepekan kemudian. Pola awal otomatis Outlet biasa menunggu keputusan Owner. |
| Akses per peran | Lulus untuk anon, Inventory, Crew, Owner, dan HRD. SQL juga membuktikan Manager bisa membaca. Izin simpan Manager menunggu keputusan. |
| Crew hanya melihat jadwal Outlet sendiri | Lulus. SQL menolak Outlet lain, simpan, riwayat, dan baca tabel langsung. Browser memakai login Crew lokal dan membuka Jadwal dari Absensi. |
| CK dan Analisa | Lulus. Browser memeriksa pola CK Sen–Sab, Batal mengembalikan Minggu menjadi Libur, CK tanpa Analisa/Butuh, kebutuhan tanggal merah dari acuan P50, pembaruan Terjadwal saat draf berubah, dan pesan Belum ada data omzet. |
| UI HP dan laptop | Lulus untuk layar yang diuji. Nama tetap terlihat ketika tabel utama, Analisa, dan tabel Crew digeser di 360 px. Browser memeriksa pagination tersembunyi untuk riwayat dan roster pendek, cari di atas tab, dan satu pesan sukses saat simpan. |

## Rangkaian tes

- `pnpm typecheck` lulus untuk empat paket. `pnpm lint` lulus dengan dua peringatan lama di skrip mockup. `pnpm test` lulus untuk tiga paket. Vitest domain melaporkan 375 lulus dan 2 dilewati, termasuk 6 tes P49 yang lulus.
- `SSN_JALUR=1 pnpm jalur build -- --webpack` lulus. Turbopack pada build standar berhenti saat port internal dibatasi oleh lingkungan. Build Webpack dipakai untuk tes browser.
- `supabase/tests/p49_jadwal_outlet.test.sql` lulus 38 cek dengan pgTAP di Supabase lokal, dijalankan lewat psql. Jalur lokal memiliki riwayat migrasi lama P46/P47. Migrasi P50 dan P49 yang belum ada diterapkan langsung pada jalur itu untuk QA.
- `tests/p49-jadwal.spec.ts` lulus 3 skenario per profil di Chromium 360, Chromium 1280, dan WebKit 360. Browser memakai respons jadwal fiktif dan login lokal. SQL menguji akses sungguhan ke RPC.
- `tests/keseragaman-daftar.spec.ts` lulus di Chromium 360 dan Chromium 1280. Percobaan awal tertahan karena Storage lokal belum aktif untuk unggahan nota uji. Pengulangan dengan Storage aktif lulus.

## Tindak lanjut CI 48939622685

- Penjaga BilahAksi mendeteksi rute Jadwal, lalu menunggu tombol Buat dokumen yang tidak ada di layar itu. Tes kini langsung membuka Jadwal, memeriksa tombol Batal dan Simpan versi, lalu mengukur posisi bilah.
- Uji ulang lokal lulus 11 kasus. Penjaga bilah lulus di Chromium 360 dan 1280. Tiga alur Jadwal lulus di masing-masing profil, termasuk WebKit 360. Sesuai cakupan penjaga, pengukuran bilah Jadwal hanya berjalan di Chromium.
- WebKit (1/3) pada run tersebut berhenti sebelum tes karena repositori paket Microsoft untuk Ubuntu mengembalikan HTTP 403. Hasil CI setelah push masih menunggu pemantau.

## Pembanding Supplier

Riwayat versi dan Supplier dibuka pada ukuran yang sama dengan 26 baris uji. Posisi kiri judul, bilah cari, serta tabel sama pada kedua layar di 360 dan 1280 px. Kotak cari sama-sama 160 × 32 px di HP dan 224 × 32 px di laptop. Pagination berada 16 px dari dasar kartu pada kedua layar. Matriks jadwal yang dapat diedit mengikuti pola tabel isian. Kartu Analisa tertutup dan terbuka memakai komponen dari panduan kartu ringkasan.

## Tangkapan terang

| Layar | 360 px | 1280 px |
|---|---|---|
| Jadwal | [Tertutup](qa-screenshot/p49/jadwal-ringkas-360-terang.png) · [Analisa terbuka](qa-screenshot/p49/jadwal-analisa-360-terang.png) | [Tertutup](qa-screenshot/p49/jadwal-ringkas-1280-terang.png) · [Analisa terbuka](qa-screenshot/p49/jadwal-analisa-1280-terang.png) |
| Jadwal CK | [360](qa-screenshot/p49/jadwal-ck-360-terang.png) | [1280](qa-screenshot/p49/jadwal-ck-1280-terang.png) |
| Team Outlet | [360](qa-screenshot/p49/jadwal-to-360-terang.png) | [1280](qa-screenshot/p49/jadwal-to-1280-terang.png) |
| Tambah orang | [360](qa-screenshot/p49/jadwal-tambah-360-terang.png) | [1280](qa-screenshot/p49/jadwal-tambah-1280-terang.png) |
| Konfirmasi Outlet asal | [360](qa-screenshot/p49/jadwal-tambah-cek-360-terang.png) | [1280](qa-screenshot/p49/jadwal-tambah-cek-1280-terang.png) |
| Pakai pola contoh | [360](qa-screenshot/p49/jadwal-pola-360-terang.png) | [1280](qa-screenshot/p49/jadwal-pola-1280-terang.png) |
| Riwayat versi | [Daftar](qa-screenshot/p49/jadwal-versi-360-terang.png) · [Snapshot](qa-screenshot/p49/jadwal-versi-snapshot-360-terang.png) | [Daftar](qa-screenshot/p49/jadwal-versi-1280-terang.png) · [Snapshot](qa-screenshot/p49/jadwal-versi-snapshot-1280-terang.png) |

## Coba di HP

1. Masuk sebagai Crew di Team Outlet. Buka Absensi › Jadwal.
2. Cek nama dan jam Outlet. Geser tabel ke kanan hingga Minggu sambil melihat kolom Nama tetap di tempat.
3. Sebagai HRD, buka Head Office › HRD › Jadwal. Coba pindah Outlet, buka Analisa, pakai pola contoh, dan tambah seorang karyawan dari Outlet berbeda. Pilih tanggal berlaku dan isi alasan untuk menyimpan versi. Buka Riwayat versi lalu ketuk ikon mata.

## Masih perlu verifikasi

- Empat keputusan Owner di [DEV P49](DEV-P49.md#sisa-untuk-pm), khususnya sumber jadwal lintas Outlet untuk klasifikasi Riwayat absen.
- Penerapan migrasi lewat CI pada database bersih, Staging, login Google sungguhan, perangkat HP asli, omzet Sheet asli, dan uji mundur K20.
