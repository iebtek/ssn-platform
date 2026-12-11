# DEV P50 · Pengaturan jadwal

## Lingkup

- Head Office › HRD › Pengaturan jadwal memuat Denda telat, Kebutuhan orang, Omzet Majoo, Butuh per hari, dan Tanggal merah.
- Denda mengikuti keputusan PM 3 A sementara. Revisi global disimpan di `hrd.jadwal_denda` dengan jenjang mulai menit, nominal, dan pengali jika frekuensi telat melewati batas. Tabel ini berdiri sendiri. Jika Owner memilih pengaturan per Outlet, tambahkan `outlet_id` opsional dan utamakan revisi Outlet di pembaca efektif, dengan null sebagai aturan global.
- Tangga dan saklar disimpan dalam satu revisi. Simpan memakai tanggal WIB server dan menolak revisi usang. Riwayat menyimpan waktu dan akun pelaku. Owner dan HRD bisa mengubah, Manager bisa membaca. Tabel privat menerapkan RLS dan aksi tulis lewat RPC (fungsi database).
- Acuan kebutuhan = bulan kalender penuh sebelumnya. Keluarkan omzet nol atau negatif, tanggal merah, dan tanggal bertanda Abaikan. Abaikan berlaku sekaligus untuk semua Outlet pada tanggal itu. CK dan Head Office keluar dari perhitungan. Untuk tanggal merah, kalikan rata-rata omzet hari bersangkutan dengan pengali global sebelum mengambil ambang tangga. Hari tanpa sampel tetap kosong.
- Gunakan format Excel Detail Penjualan yang dibaca Apps Script: ringkasan `Total Transaksi` dan `Total Penjualan` di atas kolom detail. Satu berkas per Outlet. Pratinjau membandingkan jumlah transaksi unik dan total dengan ringkasan. Baris transaksi berulang harus punya tanggal dan nominal yang sama. Hari berjalan dibandingkan di pratinjau, lalu dilewati saat simpan seperti Apps Script.
- Impor menimpa omzet hanya untuk pasangan tanggal dan Outlet yang ada di berkas. Simpan kelompok bersifat atomik. Tanda Abaikan berada di tabel terpisah dan dipertahankan saat impor diulang. Satu penyimpanan memuat paling banyak 20 berkas dan 366 hari per Outlet.
- Sinkron memakai kalender Google libur nasional Indonesia lewat `pg_net` dan jadwal lokal database `pg_cron`. Migrasi memasang ekstensi dan jadwal di database `postgres`. Database klon untuk uji transaksi hanya menerima skema dan fungsi P50. Proses dijalankan mulai pukul 05.00 WIB, mencoba lagi esok hari bila gagal, dan berhenti meminta lagi setelah berhasil pada bulan itu. Umpan memuat bulan sebelumnya sampai 12 bulan berikutnya. Tambahan dan penghapusan HRD disimpan terpisah dari data Google. Tambahan HRD mendapat kuota lebih dulu lalu Google diurutkan dari tanggal paling awal. Kalender terakhir dipertahankan jika sumber gagal terbaca. [Kalender libur Google](https://support.google.com/calendar/answer/13748345?hl=en-AS) · [pg_net](https://supabase.com/docs/guides/database/extensions/pg_net)
- Nomor `20261212005000` dan `20261212005001` berada setelah migrasi P46 dan migrasi terakhir di main saat pekerjaan diperiksa. Tidak ada paket tambahan.

## Kontrak pembaca

| Pemakai | Kontrak |
|---|---|
| P47 dan P53 | `hrd.denda_jadwal_efektif(tanggal)` untuk fungsi server berizin. `public.hrd_baca_pengaturan_jadwal(p_tanggal)` untuk klien Owner, HRD, dan Manager. Ambil aturan serta revisi yang dipakai. |
| P49 | `public.hrd_baca_bulan_jadwal(p_bulan)` menerima tanggal pertama bulan target. Hasil memuat omzet, Abaikan, dan tanggal merah untuk bulan target serta bulan sebelumnya. Ambil tangga dan saklar dari `hrd.kebutuhan_jadwal_efektif(tanggal)` atau pembaca publik. Pakai `kebutuhanPerHari` dan `kebutuhanPadaTanggal` di `packages/domain/src/hrd/kebutuhan-jadwal.ts`. |

## Pola layar

- Atur rute untuk satu `TabelCK` aktif, pemilih di bilah sebelum tab, ikon baris, dan dialog tanggal. Pengaturan gaji untuk isian di tabel, `BilahAksi` HP, dan konfirmasi Batal. Faktur Pembelian untuk lebar dan perataan isian nominal. Pengajuan saya untuk pemilih Bulan. Impor Acuan Produksi untuk pemilih berkas Excel.
- `TabelCK` menangani kolom pertama beku, aksi kanan, pilihan kolom, dan pagination bersyarat. Abaikan dan pengaturan peringatan memakai Switch. Tiap tindakan menampilkan satu pesan.

## Sisa untuk PM

- P46 sudah di main. Editor Jam Kerja dan RPC edit masih menunggu kesepakatan waktu efektif. Usulan: perubahan Outlet yang sudah punya aturan berlaku esok hari WIB, dan aturan awal Outlet baru berlaku hari ini. Gunakan tabel dan fungsi baca P46. Simpan audit bila tanggal efektif yang sama direvisi.
- Denda global mengikuti arahan sementara PM sambil menunggu keputusan Owner tentang pengecualian per Outlet. Uji mundur K20 dan rekonsiliasi file Majoo yang disamarkan masih diperlukan sebelum peralihan.
