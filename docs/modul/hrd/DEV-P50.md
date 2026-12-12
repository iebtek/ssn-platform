# DEV P50 · Pengaturan jadwal

## Lingkup

- Head Office › HRD › Pengaturan jadwal memuat Jam kerja, Denda telat, Kebutuhan orang, Omzet Majoo, Butuh per hari, dan Tanggal merah.
- Denda mengikuti keputusan Owner 2 A. Satu aturan berlaku untuk semua Outlet. Revisi global disimpan di `hrd.jadwal_denda` dengan jenjang mulai menit, nominal, dan pengali jika frekuensi telat melewati batas. Tabel ini berdiri sendiri. Jika cakupan denda kelak diperluas per Outlet, tambahkan `outlet_id` opsional dan utamakan revisi Outlet di pembaca efektif, dengan null sebagai aturan global.
- Tangga dan saklar disimpan dalam satu revisi. Simpan memakai tanggal WIB server dan menolak revisi usang. Riwayat menyimpan waktu dan akun pelaku. Owner dan HRD bisa mengubah, Manager bisa membaca. Tabel privat menerapkan RLS dan aksi tulis lewat RPC (fungsi database).
- Acuan kebutuhan = bulan kalender penuh sebelumnya. Keluarkan omzet nol atau negatif, tanggal merah, dan tanggal bertanda Abaikan. Abaikan berlaku sekaligus untuk semua Outlet pada tanggal itu. CK dan Head Office keluar dari perhitungan. Untuk tanggal merah, kalikan rata-rata omzet hari bersangkutan dengan pengali global sebelum mengambil ambang tangga. Hari tanpa sampel tetap kosong.
- Gunakan format Excel Detail Penjualan yang dibaca Apps Script: ringkasan `Total Transaksi` dan `Total Penjualan` di atas kolom detail. Satu berkas per Outlet. Pratinjau membandingkan jumlah transaksi unik dan total dengan ringkasan. Baris transaksi berulang harus punya tanggal dan nominal yang sama. Hari berjalan dibandingkan di pratinjau, lalu dilewati saat simpan seperti Apps Script.
- Impor menimpa omzet hanya untuk pasangan tanggal dan Outlet yang ada di berkas. Simpan kelompok bersifat atomik. Tanda Abaikan berada di tabel terpisah dan dipertahankan saat impor diulang. Satu penyimpanan memuat paling banyak 20 berkas dan 366 hari per Outlet.
- Sinkron memakai kalender Google libur nasional Indonesia lewat `pg_net` dan jadwal lokal database `pg_cron`. Migrasi memasang ekstensi dan jadwal di database `postgres`. Database klon untuk uji transaksi hanya menerima skema dan fungsi P50. Proses dijalankan mulai pukul 05.00 WIB, mencoba lagi esok hari bila gagal, dan berhenti meminta lagi setelah berhasil pada bulan itu. Umpan memuat bulan sebelumnya sampai 12 bulan berikutnya. Tambahan dan penghapusan HRD disimpan terpisah dari data Google. Tambahan HRD mendapat kuota lebih dulu lalu Google diurutkan dari tanggal paling awal. Kalender terakhir dipertahankan jika sumber gagal terbaca. [Kalender libur Google](https://support.google.com/calendar/answer/13748345?hl=en-AS) · [pg_net](https://supabase.com/docs/guides/database/extensions/pg_net)
- Nomor migrasi P50 adalah `20261213005000` sampai `20261213005002`, di atas batas PM `20261213000000`. Nomor itu juga lebih baru dari nomor P46 yang dipakai P69. Tidak ada paket tambahan.

## Jam kerja

- PM menetapkan tanggal berlaku mengikuti keputusan review M4 no. 2. Dialog memakai tanggal hari ini WIB sebagai bawaan untuk perubahan dari baris aktif atau aturan pertama. Saat membuka versi terjadwal, dialog memakai tanggal versi itu. Server menolak tanggal mundur. Alasan perubahan wajib.
- `hrd_baca_jam_kerja_jadwal()` menampilkan versi aktif dan versi mendatang per Outlet. `hrd_simpan_jam_kerja_jadwal(data)` memperbarui tabel `hrd.jam_kerja_outlet` milik P46. Absensi tetap membaca `hrd.jam_kerja_efektif` atau RPC publik P46 sesuai tanggal absen. Ubah dari Rp6.500/jam untuk CK tetap memakai satuan per jam. P47 dan P53 menerapkan satuan lembur pada perhitungan.
- Versi baru untuk pasangan Outlet dan tanggal efektif menerima kunci `revisi` yang kosong atau tidak dikirim. Untuk mengubah versi yang sudah ada, server mencocokkan revisinya sebelum memperbarui. Audit privat mencatat pelaku, waktu server, alasan, dan aturan sebelum serta sesudah perubahan. Mengirim ulang nilai yang sama cukup mendapat respons sukses.
- Keputusan Owner 12 Des. Owner, HRD, dan Manager boleh mengubah Jam Kerja. Manager hanya membaca denda, tangga dan saklar, omzet Majoo, Abaikan, serta tanggal merah. Izin editor Jam Kerja mengikuti tanda dari pembaca khusus tab itu.

## Kontrak pembaca

| Pemakai | Kontrak |
|---|---|
| P47 dan P53 | `hrd.denda_jadwal_efektif(tanggal)` untuk fungsi server berizin. `public.hrd_baca_pengaturan_jadwal(p_tanggal)` untuk klien Owner, HRD, dan Manager. Ambil aturan serta revisi yang dipakai. |
| P49 | `public.hrd_baca_bulan_jadwal(p_bulan)` menerima tanggal pertama bulan target. Hasil memuat omzet, Abaikan, dan tanggal merah untuk bulan target serta bulan sebelumnya. Ambil tangga dan saklar dari `hrd.kebutuhan_jadwal_efektif(tanggal)` atau pembaca publik. Pakai `kebutuhanPerHari` dan `kebutuhanPadaTanggal` di `packages/domain/src/hrd/kebutuhan-jadwal.ts`. |

## Pola layar

- Atur rute untuk satu `TabelCK` aktif, pemilih di bilah sebelum tab, ikon baris, dan dialog tanggal. Dialog Jam Kerja mengikuti Atur rute untuk isian waktu dan kaki dialog, serta Koreksi CheckPoint untuk pilihan lembur. Pengaturan gaji untuk isian di tabel, `BilahAksi` HP, dan konfirmasi Batal. Faktur Pembelian untuk lebar dan perataan isian nominal. Pengajuan saya untuk pemilih Bulan. Impor Acuan Produksi untuk pemilih berkas Excel.
- `TabelCK` menangani kolom pertama beku, aksi kanan, pilihan kolom, dan pagination bersyarat. Abaikan dan pengaturan peringatan memakai Switch. Tiap tindakan menampilkan satu pesan.

## Sisa untuk PM

- Uji mundur K20 dan rekonsiliasi berkas Majoo yang disamarkan masih diperlukan sebelum peralihan.
