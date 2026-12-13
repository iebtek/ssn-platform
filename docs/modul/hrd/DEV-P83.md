# DEV P83 · Data contoh Staging

Skrip `scripts/data-contoh/data_contoh.py` memakai penjaga ref, TLS, dan sesi PostgreSQL dari skrip Wallet Staging. Workflow manual hanya boleh dijalankan dari `main` dan berbagi antrean dengan migrasi Staging. Keluaran operasi hanya jumlah, kode Outlet, tanggal berlaku, dan status.

## Data dan aturan

- Skrip mengisi dua Karyawan contoh per lokasi aktif, jadwal dengan pola Senin–Sabtu, dan absen 1 November–12 Desember 2026. Jadwal berlaku mulai 1 November untuk lokasi yang sebelumnya belum punya versi berlaku pada tanggal itu. Versi lebih baru tetap berlaku pada tanggalnya.
- Rekap November memuat telat ringan, telat berat, lebih dari lima kali telat, lembur Outlet per hari, lembur CK per menit, serta izin sakit. Desember memuat banding telat menunggu. Outlet memakai SPV pada salah satu posisi dan foto belum diperiksa tersedia di kedua bulan.
- Gambar JPEG dibuat oleh skrip dan memakai prefix UUID tetap. `isi` menjalankan pemeriksaan dampak baca saja sebelum mengunggah foto melalui Storage API. Transaksi tetap memeriksa dampak aktual. Jika pengisian batal setelah unggah, skrip membersihkan foto yang baru diunggah dan belum dirujuk. `isi` juga melaporkan jumlah Outlet nonaktif yang dilewati. `hapus` membersihkan berkas yang tak dirujuk setelah transaksi database.
- `cek` membaca jumlah karyawan, jadwal, absen, pengajuan, foto tersedia dan foto kurang, Outlet aktif dan masa berlaku jadwal, status periode, tarif umum, denda telat, serta cakupan jam kerja. Tarif per orang yang kosong mengikuti tarif umum. `cek` memperkirakan dampak rekap, lalu `isi` memeriksa perubahan aktual dalam transaksinya.
- `hapus` mengenali data dari ID tetap. Riwayat pengajuan ber-ID P83 dan putusan foto atau hari karyawan contoh dalam rentang P83 ikut dibersihkan jika pengajuan atau periode boleh diubah. Untuk Seblak Berkah, catatan review dihapus sebelum hasil voucher contoh yang belum dibayar dan bebas dari rujukan transfer maupun audit salin rekening. Data periode tertutup, slip resmi, bukti transfer, dan referensi tambahan tetap dilindungi. Keluaran memuat jumlah tiap jenis yang dihapus atau dipertahankan. Trigger database tetap aktif.
- `cek` juga melaporkan jumlah bulan dengan pengaturan Outlet Seblak Berkah serta jumlah voucher terjadwal yang belum dikunci.
- **Rujukan tambahan hasil pemeriksaan kode** mencakup keputusan alpa Seblak Berkah, audit salin rekening, penyesuaian gaji, dan versi tarif khusus yang dibuat saat uji. Referensi ini dapat menahan penghapusan karyawan melalui relasi database. Riwayat Data Karyawan, keanggotaan jadwal versi lain, serta lampiran dan kompensasi pengajuan juga dapat mempertahankan data. P83 melaporkan baris induk yang dipertahankan.

## Uji Owner

Di November, buka Rekap absen dan Periode gaji untuk memeriksa telat, lembur, serta Temuan. Buka Periksa foto untuk melihat gambar bertanda CONTOH. Untuk Outlet dengan jadwal lebih baru, cari versi contoh di Riwayat versi. Outlet dengan versi berlaku per 1 November dilewati untuk pengisian jadwal. Di Finance, semua Karyawan contoh tertahan karena rekening kosong. Jangan tandai voucher Seblak Berkah milik Karyawan contoh sebagai dibayar.

Jika `cek` atau `isi` melaporkan karyawan lama terdampak, jangan pilih **Tutup periode** untuk November atau Desember ketika data contoh masih ada. Penutupan bisa menyembunyikan karyawan itu dari web. Hapus data contoh dulu. Orchestrator memakai `izinkan_terdampak=true` setelah Owner setuju.

## Akses Storage Staging

Keputusan Owner 13 Des 2026 (2 A) mengizinkan workflow memakai secret `SUPABASE_ACCESS_TOKEN` untuk mengambil kunci server Staging. Skrip memeriksa ref memakai konfigurasi Wallet Staging sebelum tersambung. Skrip memakai endpoint daftar kunci Management API yang mendukung kunci lama, lalu memilih hanya `service_role` dari respons untuk klien Storage. Dalam langkah yang sama, `add-mask` dipasang sebelum klien dibuat. Kunci berada di memori proses Python dan hanya dipakai untuk unggah atau hapus selfie P83. Log, berkas, artefak, dan `GITHUB_ENV` bebas dari nilai kunci. Aksi `cek` cukup memakai koneksi database. Pemanggilan `psql` memakai batas 45 detik dari skrip Wallet Staging.

## Lingkup yang ditunda PM

Registri dan shift Freelance serta pembeda satu karyawan tanpa rekening masuk tugas lanjutan. Data tujuan pembayaran Karyawan contoh dibiarkan kosong karena aturan repo membatasi penulisan nilai kontak dan rekening.
