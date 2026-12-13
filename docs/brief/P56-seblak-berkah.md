# P56 · Seblak Berkah (cabang `codex/p56`)

**Tujuan:** HRD dan Finance bisa menelusuri kelayakan, voucher hangus dan koreksi alpa tiap bulan agar orang yang tepat menerima voucher terpisah dari gaji.

Baca: `docs/brief/P46-P60-aturan-bersama.md`, antrean paket 11, mockup final `docs/modul/hrd/referensi-mockup/mockup-hrd-v4-m4.html`, `docs/modul/hrd/referensi-review-m4/keputusan-review-m4.md` nomor 23, 32, 70–71, 74, 80–81, 103, 106, 113. Baca juga `docs/modul/hrd/peta-migrasi.md` M5, tab `Seblak_Berkah` di `docs/modul/hrd/rumus-sheet/rumus-master-hr.txt`, `SN-Sistem/src/payroll/Seblak Berkah.js` (`sbRumusList_`, `sbEvalAlpa_`, `sbVoucherHangus_`, `sbCekReviewEdit_`).

## Butir (satu commit per butir)

1. **Domain + tes.** Pertahankan aturan voucher lama yang masih berlaku: pilihan 1/2 voucher per bulan, nilai awal Rp20.000 dan Jumat ke-2/ke-4, penilaian masa kerja minimal 14 hari pada tanggal voucher, status keluar/Tidak tampil, Outlet dapat, review sebelumnya dan alpa. Jendela alpa mulai tanggal voucher terdahulu hingga sebelum tanggal voucher tujuan. Dua alpa di jendela pertama dapat menghanguskan kedua voucher. Tes lintas bulan, batas 14 hari, jendela satu/dua voucher, izin/banding sah, pengganti dan batal alpa. Verifikasi sumber jadwal, pengganti/freelance, penanda Perlu dicek dan pencatatan review dengan PM. Sistem lama hanya memblokir review yang ditandai Belum. Mockup belum punya alur pengisian review.
2. **Database + RLS + RPC.** Simpan konfigurasi umum/per Outlet per bulan, kelayakan per karyawan/voucher dan audit pembatalan alpa. Bulan depan dapat menyalin bulan sebelumnya sekali dan tetap bisa disunting. Bulan lewat hanya baca. Perubahan bulan berjalan berlaku untuk voucher berikutnya. Jaga hasil voucher terdahulu dan riwayatnya. Batalkan alpa hanya oleh HRD dengan alasan, tanggal dan pelaku, lalu hitung ulang kelayakan tanpa mengubah absen/gaji atau menghapus penghalang kelayakan lain. Gunakan `hrd.karyawan`, `hrd.outlet` dan pembacaan terbatas data tujuan di `hrd.karyawan_rahasia`. Jangan pakai nomor kontak sebagai pengganti. Sediakan kontrak kandidat/status bayar untuk P57 dan status Bonus checkpoint menurut Outlet/bulan untuk P55. Transfer/Wallet di P57.
3. **`berkah` — Finance › Seblak Berkah (23, 70, 80).** Bulan berjalan bawaan, tampilkan voucher, tanggal dan nominal. Pencarian nama, filter Outlet/Status, status Layak / Hangus · alpa / Tidak layak · sebab, e-wallet mengikuti aplikasi Outlet. HRD juga perlu rute untuk pengaturan/koreksi. Karena `workspaces.ts` saat ini menyaring Finance dari navigasi HRD, beri akses terbatas pada layar terkait menurut keputusan PM.
4. **`berkah-atur`, `berkah-atur-depan` (70–71, 80–81, 103).** Nominal, jumlah voucher, pilihan Jumat dan aturan Tidak layak. Dua saklar per Outlet: Dapat Seblak Berkah dan Bonus checkpoint. Bonus hanya bisa menyala bila Dapat menyala. Saat mati tampilkan — pada Aplikasi dan E-wallet. Otomatis ShopeeFood→ShopeePay, GoFood→GoPay, GrabFood→OVO. Bulan depan tampilkan asal salinan dan kapan berlaku. Voucher tetap dapat mencakup CK dan HO sesuai konfigurasi. Gaji HO di luar cakupan.
5. **`berkah-riwayat`, `berkah-riwayat-outlet` (80, 106).** Bulan lalu hanya baca. Tab garis bawah Penerima dan Status outlet dengan filter di atas. Penerima memuat hasil tiap voucher dan audit pembatalan, Status outlet hanya filter Outlet dan saklar terkunci.
6. **`berkah-batal-alpa` (70).** Dari ikon Aksi, tampilkan kejadian dan voucher terdampak, minta alasan wajib, lalu perbarui status dari hitungan server. Bila alpa satu-satunya sebab, voucher kembali Layak. Satu pesan hasil.

## Bergantung

- P46 dan M2 sebagai sumber absen/izin. Antrean paket 11 menyebut keduanya. Aturan alpa lama juga membaca jadwal efektif dan pengganti termasuk freelance. Sepakati dengan PM apakah mengonsumsi hasil P47/P48/P49/P51 atau memakai kontrak data lain yang disetujui. Jangan menyimpulkan alpa dari ketiadaan absen saja. Siklus voucher terpisah dari Tutup periode P54.

## Wilayah berkas

- Halaman baru Seblak Berkah di `apps/web/app/head-office/`, menu `apps/web/app/gaya/workspaces.ts`, `packages/domain/src/hrd/`, migrasi P56 `20261211005600`–`20261211005699`, tipe DB, tes dan DEV/QA P56.

## Selesai bila

- Tes cakupan peran, kelayakan per voucher, koreksi alpa, privasi tujuan bayar, salin bulan depan tanpa menimpa edit, dan riwayat yang tidak bisa ditulis dari UI/RPC lulus. Tabel bersama, pagination bersyarat, satu pesan per aksi dan tabel HP geser. Bila memakai kartu ringkasan, ikuti `docs/panduan/desain-kartu-ringkasan.md`.

## Cara uji Owner

- Di HP, pilih bulan berjalan, matikan Dapat dan cek Bonus checkpoint terkunci. Buka bulan depan dan ubah salinan, lalu pastikan bulan lalu hanya baca. Sebagai HRD batalkan satu alpa fiktif dengan alasan dan lihat perubahan status voucher.

## Mockup

Tangkapan dari mockup desain asli dengan data contoh atau disamarkan. Klik gambar untuk memperbesar.

### Penerima bulan berjalan — Seblak Berkah

[![Mockup Penerima bulan berjalan — Seblak Berkah](../modul/hrd/referensi-mockup/p56/berkah.png)](../modul/hrd/referensi-mockup/p56/berkah.png)

### Pengaturan bulan berjalan — Seblak Berkah

[![Mockup Pengaturan bulan berjalan — Seblak Berkah](../modul/hrd/referensi-mockup/p56/berkah-atur.png)](../modul/hrd/referensi-mockup/p56/berkah-atur.png)

Petunjuk lama mengaitkan saklar Bonus checkpoint dengan nominal Reward Checkpoint otomatis. Sesuai keputusan P55, HRD mengisi total per Outlet dan bulan.

### Pengaturan bulan depan — Seblak Berkah

[![Mockup Pengaturan bulan depan — Seblak Berkah](../modul/hrd/referensi-mockup/p56/berkah-atur-depan.png)](../modul/hrd/referensi-mockup/p56/berkah-atur-depan.png)

Petunjuk Reward Checkpoint mengikuti keputusan P55 yang sama.

### Tab Penerima di riwayat — Seblak Berkah

[![Mockup Tab Penerima di riwayat — Seblak Berkah](../modul/hrd/referensi-mockup/p56/berkah-riwayat.png)](../modul/hrd/referensi-mockup/p56/berkah-riwayat.png)

### Tab Status outlet di riwayat — Seblak Berkah

[![Mockup Tab Status outlet di riwayat — Seblak Berkah](../modul/hrd/referensi-mockup/p56/berkah-riwayat-outlet.png)](../modul/hrd/referensi-mockup/p56/berkah-riwayat-outlet.png)

### Dialog Batalkan alpa — Seblak Berkah

[![Mockup Dialog Batalkan alpa — Seblak Berkah](../modul/hrd/referensi-mockup/p56/berkah-batal-alpa.png)](../modul/hrd/referensi-mockup/p56/berkah-batal-alpa.png)

Contoh ini kembali Layak karena alpa satu-satunya penghalang. Bila masih ada penghalang lain, voucher tetap tidak layak sesuai brief.

[File sumber HTML](../modul/hrd/referensi-mockup/mockup-hrd-v4-m4.html) — GitHub menampilkan kode sumbernya.
