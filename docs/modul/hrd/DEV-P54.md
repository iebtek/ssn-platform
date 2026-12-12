# DEV P54 · Periode dan Rekap gaji

Menu **Head Office › Gaji › Periode gaji** membuka 4 langkah WIB, temuan, dan riwayat. Rekap dan rincian mempertahankan bulan pada tautan. Export CSV mencakup semua hasil pencarian dan filter bulan yang dipilih. Nominal di CSV disimpan sebagai angka utuh. Teks yang dapat terbaca sebagai rumus spreadsheet diberi awalan aman.

Atas arahan PM, rentang migrasi P54 menjadi `20261218005400`–`20261218005499`. Jalankan `20261218005400` untuk data periode, lalu `20261218005401` untuk retensi foto, dan `20261218005402` untuk urutan kunci P46/M2. Blok tanggal 18 dipakai sesuai opsi A setelah P56 menambah `20261217005603`. Urutan gabung yang direncanakan PM adalah P56, P76, lalu P54.

## Sumber dan akses

- Edge Function `periode-gaji` memeriksa sesi dan memanggil `peran_saya`. Owner, Manager, HRD, dan Finance boleh membaca rekap. Rincian draf lengkap tersedia bagi Owner, HRD, dan Finance sesuai 109. Database memeriksa peran kembali. Dua RPC internal hanya dapat dipanggil dari layanan server. JWT gateway memakai bawaan Supabase.
- Edge memanggil `hitungGajiUntukRekap` P53 untuk komponen nominal, dengan tarif P52, kalender efektif P48/P47, dan denda P50. Absensi masuk dan pulang dipasangkan per orang dan tanggal kerja. Durasi Outlet lintas tengah malam dibaca dari waktu kejadian, selama pasangan itu lolos pemeriksaan. Outlet tanpa pulang dan belum menang banding tidak dibayar (137). Banding lupa absen CK dengan pasangan jam lengkap tetap menghitung lembur (138). P75 menjaga denda telat.
- Penutupan memeriksa perubahan sumber dan status pembayaran sejak dialog dibuka. Hasil, masukan efektif termasuk versi tarif, waktu dan pelaku disimpan dalam satu transaksi. Penutupan ulang mengembalikan waktu yang sama. P46/P47/P48/M2 dan data penyesuaian mengambil kunci per bulan. Pembayaran resmi tetap dapat masuk setelah penutupan.
- Keputusan 64 dipersempit oleh PM. Karyawan Tampil yang tidak wajib absen tetap masuk rekap jika memenuhi cakupan tanggal. Karyawan dengan tanggal mulai setelah absen sah terakhir dikecualikan dari perubahan visibilitas. Periode tanpa satu pun absen sah tidak menyembunyikan karyawan. HRD dapat memulihkan melalui Data Karyawan. Gaji HO berada di luar M5 ini.

## Sambungan paket lain

| Paket | Kontrak |
|---|---|
| P55 | `hrd.p54_penyesuaian` menyimpan hasil penyesuaian bulanan per ID dan dikunci saat periode ditutup. Penulis P55 memeriksa peran dan mengaudit perubahan. |
| P56 | Jumlah voucher dan status penyelesaian membaca `hrd.berkah_voucher` dan `hrd.berkah_hasil`. Siklus voucher tetap berjalan sendiri. |
| P57 | Saat mencatat pembayaran resmi di `hrd.p54_transfer_resmi`, tulis `status='dibayar'`, `pada`, dan `nominal` dari transaksi yang sama. Simpan nominal TF 1 beku di `hrd.p54_tf1_beku`. Nominal TF 1 dalam riwayat dikunci dengan snapshot, status pembayaran tetap dapat diperbarui. Tautan Transfer karyawan aktif setelah tujuan P57 muncul di menu. |
| P58 | `hrd.p54_slip_resmi` menyimpan versi, jam terbit, dan isi `HasilPegawai`. Format web bersama ada di `FormatPayslip`. P58 memasok PDF serta penerbitan dan pengiriman. |

Retensi per jam mengambil maksimal 100 selfie Crew/Freelance dan foto awal pengajuan yang melewati tiga bulan kalender sejak ditutup. Untuk foto pengajuan yang dipakai lintas bulan, semua periode yang merujuknya harus melewati retensi. Edge menghapus lewat Storage API dan meninggalkan metadata transaksi. Jadwal perlu nilai Vault `p54_project_url`, `p54_retensi_anon_jwt`, dan `p54_retensi_scheduler`. Nilai jadwal terakhir perlu cocok dengan konfigurasi Edge `P54_RETENSI_SCHEDULER`. PM mengaktifkannya di Staging. Pembersihan unggahan yatim dan pemindahan R2 perlu jadwal terpisah.

## Pola layar

- Periode memakai Stepper Absenkan teman, kartu angka Rekap absen, dan tabel kartu ringkasan bersama. Rekap memakai TabelCK dan BilahFilter seperti Rekap absen serta Supplier. Rincian memakai pola tautan Kembali Rekap absen dan format slip dari mockup. Dialog Tutup mengikuti pola dialog Pengaturan jadwal dan memakai tabel kartu ringkasan bersama.
- Tautan Absen perlu dicek membuka tab dan bulan yang sesuai. Temuan Banding dan Izin membuka Verifikasi pengajuan dengan Jenis, Bulan, dan Menunggu HRD terpasang. Tautan Foto memakai parameter tanggal awal yang diterima P48. Filter periode penuh Periksa foto lama mengikuti kemampuan halaman tujuan.

## Tindak lanjut peninjauan 53eb6cac

- Penutupan baru dapat dijalankan mulai tanggal 3 pukul 00.00 WIB menurut `hrd.batas_banding`. Tanggal 16 tetap anjuran. Penutupan ulang mengembalikan waktu penutupan sebelumnya.
- P46 dan M2 mengambil kunci bulan terlebih dahulu. Pengajuan rentang tanggal dan batch P48 mengunci bulan dari yang tertua. P48 dan penutupan mengambil kunci Crew setelah bulan. Penguncian P51 tetap di subjek Freelance dan shift. Pemeriksaan foto P48 mengambil kunci shift tanpa mengambil kunci subjek Freelance sesudahnya. Kejadian masuk bulan lebih baru ikut tanda sumber dan diperiksa ulang di bawah kunci Crew sebelum perubahan Data Karyawan.
- Kelayakan, atribut, dan nominal memakai evaluasi harian P53 yang sama. Durasi pasangan Outlet yang sah ikut evaluasi, termasuk lintas tengah malam.
- P57 wajib memasok `nominal` untuk status Dibayar pada `hrd.p54_transfer_resmi`. TF 1 beku dan pembayaran resmi tetap terbaca setelah koreksi absen. Baris yang bertahan hanya karena catatan pembayaran memiliki `riwayatTransfer` dan `hasil: null`. Gunakan informasi ini untuk mencegah tagihan baru. Angka tahap yang belum tersedia tetap kosong di layar dan CSV. Snapshot menyimpan angka saat penutupan dan status pembayaran resmi tetap bisa berubah.
- Dialog Tutup menampilkan daftar terpisah untuk status TF belum lengkap dan status resmi yang menunjukkan pembayaran tertunda. Pada layar Verifikasi, nilai awal filter dibaca dari URL. Tautan lonceng tetap mencari detail dari seluruh daftar.
- P54 menyentuh pengisian awal filter di `apps/web/app/outlet/pengajuan-saya/bersama.tsx`. P76 menyentuh tampilan daftar kosong pada komponen yang sama. Gabungkan P76 sebelum P54 dan cek ulang daftar Verifikasi, termasuk saat dikosongkan dan saat dibuka dari lonceng.

## Tindak lanjut peninjauan 3b84aadd

- M2 mengambil kunci setiap bulan dalam rentang izin yang valid sebelum membuat pengajuan. Rentang 31 Januari–1 Maret mengambil Januari, Februari, lalu Maret, sejalan dengan batch P48. Validasi tanggal, durasi, dan peran tetap dijalankan oleh M2.
- Kartu Transfer membaca status dan nominal pembayaran resmi terbaru untuk Owner, HRD, dan Finance. Nilainya berasal dari catatan transfer, sehingga tetap tersedia setelah tutup untuk penerima yang tidak lagi punya absen sah. Angka hitung/CSV tetap mengikuti snapshot dan slip terbit tetap memakai versinya. Manager tetap bisa membaca status sesuai akses yang sudah ada.
- Kontrak nominal wajib berlaku untuk TF 1 dan TF 2. Proses P57 tetap mengambil nominal aktual dari sumber transaksi sesuai briefnya. P54 tidak menulis transaksi pembayaran.

## Verifikasi akhir pemisahan nominal

- Rekap dan CSV memakai komponen P53, TF 1 beku, dan selisih banding TF 2 sesuai keputusan 51. Saat ditutup, Edge menyimpan hasil ini dalam `nominalHitung`. Setelah tutup, status resmi tetap diperbarui di Rekap. Nominal transaksi terbaru ditampilkan di kartu Transfer milik Owner, HRD, dan Finance.
- Manager menerima angka rekap, status resmi, dan slip terbit sesuai keputusan 109 dan 115. Respons Manager menyembunyikan nominal pada catatan transfer. Isi slip terbit tetap berasal dari versi P58 yang tersimpan.
- Penerima tanpa absen sah tetap masuk riwayat dengan status resmi dan nilai TF 1 beku bila tersedia. Kolom hitung lain kosong. Sumber nominal P57 tetap memakai tagihan hasil P54 dan mencatat nominal transaksi pada tabel transfer.
- Arsip uji format lama dapat menyimpan angka transaksi di `nominalTercatat`. Untuk arsip itu, rekap membaca komponen P53 yang tersimpan. TF 1 beku dan koreksi TF 2 historis yang tidak terpisah dengan jelas di arsip lama tidak direkonstruksi dari data terkini. Arsip lama dan slip terbit tetap tersimpan utuh.

## Perlu keputusan Owner

- Parameter historis yang belum punya pengaturan, seperti pembulatan 11,5 jam dan ambang denda atribut, memakai baseline fiktif yang sama dengan contoh P53. PM/Owner perlu memverifikasi parameter asli pada uji mundur P60 sebelum dipakai untuk pembayaran.
- Setelah TF 1 dibekukan, hanya koreksi Banding yang ditandai TF 2 (keputusan 51) dipindahkan otomatis ke TF 2. Selisihnya dibandingkan memakai P53 yang sama. Selisih lain menunggu penyesuaian resmi Finance melalui P55/P57 seperti alur lama.

## Sisa untuk PM

- Pratinjau cabang memerlukan migrasi, Edge P54, dan tarif contoh di Staging. Workflow migrasi dan deploy Edge Staging baru berjalan setelah gabung ke main. Verifikasi login, retensi otomatis, dan kontrak P55/P57/P58 saat paketnya tersedia.
- Pengaturan awal P54 memakai bulan berjalan. Pilih bulan absen yang sudah selesai untuk membuka dialog penutupan.

## Cara uji Owner

Di HP buka **Periode gaji**, pilih bulan contoh, dan ketuk **Buka** di baris **Absen perlu dicek**. Kembali, buka **Rekap gaji**, pilih **Menunggu**, buka satu nama, dan periksa pita draf. Kembali ke periode lalu buka **Tutup periode**. Setelah konfirmasi, cek bulan baru dan buka riwayat untuk memastikan angka lama tetap sama.
