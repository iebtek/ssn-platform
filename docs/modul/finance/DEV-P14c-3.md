# DEV P14c-3 — Pengiriman Wallet

## Antrean dan akses

- Pembayaran yang sudah disimpan tetap Lunas. Status Wallet diselesaikan oleh Edge Function `wallet-kirim` terpisah. Migrasi `20261207001300` membangunkan pekerja sesudah simpan pembayaran, simpan token, dan Coba lagi. Cron memeriksa antrean setiap menit, termasuk percobaan yang sudah jatuh tempo.
- PostgreSQL mengunci baris pengaturan saat mengambil klaim dan menyimpan masa klaim sebelum panggilan jaringan. Pada satu sambungan hanya satu klaim aktif. Klaim berlaku lima menit, di atas durasi normal satu pekerjaan Edge. Jika pekerja berhenti, klaim dapat diambil kembali dan pembayaran wajib dicocokkan lebih dulu. Respons pekerja lama tidak dapat menimpa klaim baru. Pergantian token mencegah 401/403 dari token lama memutus sambungan baru.
- RPC pengambilan token dari Vault hanya dapat dipanggil peran server. Token dipakai di header permintaan Wallet. Respons Edge hanya memuat jumlah pekerjaan atau pesan umum. Hasil Wallet mentah, isi token, dan header otorisasi tidak dikembalikan ke UI atau dicetak.
- Owner, Manager, dan Finance bisa memasukkan pembayaran Gagal ke antrean ulang. Purchasing membaca Laporan saja. Inventory tidak berhak membaca Laporan atau mengirim ulang. Percobaan yang sudah antre tetap dilanjutkan saat Owner menyimpan token baru. Pembayaran yang berhenti karena hasil ambigu menunggu tindakan manual.
- Akun dan kategori disegarkan ketika token berganti dan setiap satu jam. Akun baru belum diizinkan sampai Owner mencentangnya. Supplier mengambil kategori yang ditemukan, termasuk kategori bawaan dan pilihan tersimpan sebelumnya. Kategori pembayaran dibekukan pada simpan supaya perubahan Supplier di kemudian hari tidak mengubah pembayaran lama.

### Perbaikan safeupdate pada koneksi API

Diagnosis PM di Staging menemukan `token_id_terisi=false` dan `nama_secret_ada=false`. Benturan nama Vault yang diuji sebelumnya adalah kasus terpisah. Penghalang Simpan ialah `safeupdate`, yang dimuat oleh role `authenticator` dan tetap berlaku di dalam fungsi `SECURITY DEFINER`. Dengan `LOAD 'safeupdate'` di jalur 3, Simpan lama gagal dengan SQLSTATE `21000`. Pekerja lama juga gagal saat menyegarkan daftar Wallet.

Audit memeriksa 315 definisi SQL dan PL/pgSQL aktif dari katalog PostgreSQL di luar fungsi bawaan dan fungsi milik ekstensi, termasuk helper lintas modul, trigger, 141 pernyataan UPDATE/DELETE statis, dan SQL dinamis proyek. Migrasi `20261207002200` memperbaiki tiga operasi pada dua fungsi aktif:

- `public.fin_simpan_pengaturan_wallet(jsonb)` menulis ulang izin semua akun sesuai pilihan Owner.
- `public.fin_wallet_selesai(jsonb)` menandai semua akun tidak tersedia, lalu menghapus daftar kategori lama sebelum mengisi daftar baru.

Ketiga operasi memang mencakup seluruh tabel, sehingga memakai `WHERE true` untuk mempertahankan perilakunya. Uji Wallet tiruan di `scripts/ck/uji-bersamaan.mjs` sekarang memuat `safeupdate` dan menjalankan RPC dengan otorisasi sesi `authenticator` serta peran API yang sesuai. Ini mencakup Simpan dan sinkronisasi daftar. Verifikasi Staging menunggu migrasi dan uji ulang PM.

Di jalur 3, seluruh 1.706 pgTAP dan uji bersamaan lulus. Kedua spec SQL Wallet lulus lagi dengan `LOAD 'safeupdate'` (53 pemeriksaan).

## Kontrak Wallet

- Kontrak kiriman terbaru mengikuti P14c-5. Satu pembayaran dikirim sebagai pengeluaran biasa berlabel metode pembayaran. Lihat [DEV-P14c-5](DEV-P14c-5.md).
- Catatan mengambil catatan pembayaran yang tersimpan dan menambahkan nomor pembayaran unik. Bila alamat aplikasi dikonfigurasi, catatan berisi tautan Laporan yang sudah difilter ke pembayaran itu. Catatan dibatasi 255 karakter sesuai OpenAPI dengan menyisakan nomor dan tautan. Versi persis yang dikirim disimpan untuk pencocokan.
- `GET /v1/api/records` memakai filter `accountId`, `recordDate` berulang (`gte.` dan `lte.`), `amount=eq.`, `note=eq.`, serta pagination `limit`/`offset` dan `nextOffset`. Server memeriksa ulang akun, waktu ±2 menit, mata uang, jumlah, dan catatan secara persis. Hasil tunggal menyimpan ID. Hasil kosong mengizinkan upaya berikutnya bila kuotanya masih ada. Hasil ambigu, respons tidak lengkap, atau data Wallet yang masih sinkron memberi status Gagal.
- Penolakan yang jelas seperti 429 dijadwalkan ulang dengan jeda bertahap. Timeout, putus jaringan, dan 5xx setelah POST mewajibkan pencocokan, termasuk setelah upaya POST terakhir. Maksimum satu upaya awal ditambah tiga percobaan ulang. [Referensi BudgetBakers](https://rest.budgetbakers.com/wallet/reference) mendokumentasikan `X-RateLimit-Remaining`, `Retry-After`, pembatasan 300 permintaan per jam, serta dua kondisi rentang. Pekerja memakai 300 sebagai batas lokal bergulir dan mengikuti header respons. Sumber resmi saat dibaca mencantumkan batas lebih rendah dari pengamatan akun dalam brief.
- OpenAPI tidak mendokumentasikan idempotency key. Pencocokan melindungi kasus respons putus ketika transaksi sudah terlihat melalui GET. Sinkronisasi Wallet yang terlambat tanpa penanda masih menjadi keterbatasan penyedia. Semua skenario pengerjaan memakai Wallet tiruan.

## Aktivasi Staging oleh PM

Setelah cabang digabung, tunggu **Migrasi ssn-staging** hijau. Deploy memasang `wallet-kirim` dengan `--no-verify-jwt`. Variabel repo `WALLET_MODE` yang kosong disalin ke Edge sebagai `mati`. Mode nyata hanya lewat workflow manual.

### Siapkan sertifikat database (Owner, sekali)

1. Buka dashboard Supabase dan pilih proyek **ssn-staging**.
2. Klik **Project Settings → Database**. Di bagian **SSL Configuration**, klik **Download Certificate** untuk mengunduh sertifikat root. [Panduan SSL Supabase](https://supabase.com/docs/guides/platform/ssl-enforcement#manage-ssl-enforcement-via-the-dashboard)
3. Buka berkas sertifikat dengan editor teks polos dan salin seluruh isinya, termasuk baris pembuka dan penutup sertifikat.
4. Di repo GitHub **ssn-platform**, klik **Settings → Secrets and variables → Actions**, buka tab **Secrets**, lalu klik **New repository secret**. [Panduan secret GitHub](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets#creating-secrets-for-a-repository)
5. Isi **Name** dengan `STAGING_DB_CA`. Tempel isi berkas di kolom **Secret**, lalu klik **Add secret**.

Runner menulis sertifikat ke berkas sementara yang hanya bisa diakses pemiliknya, meneruskan jalurnya ke PostgreSQL, lalu menghapus berkas saat langkah selesai. Koneksi tetap memverifikasi sertifikat dan nama server dengan `verify-full`. Aksi **matikan** hanya memakai Edge API dan tetap tersedia tanpa sertifikat database.

### Jalankan workflow (PM)

1. PM membuka **Actions → Wallet ssn-staging → Run workflow**, pilih **main** untuk tiap aksi. Jalankan **pasang** untuk menyiapkan rahasia pemicu Edge dan Vault dari secrets GitHub yang sudah ada. Nilai rahasia tidak tampil di log. Aksi ini mengatur mode `mati`.
2. Jalankan **tahan**, lalu **status**. Pastikan `mode=mati`, `siap_kirim=0`, `sesi_tes=true`, dan `tes_dibuat=false`. Jumlah `tertahan` menunjukkan jadwal yang disimpan secara permanen sampai aksi **pulihkan**. Jadwal tersimpan walaupun runner berhenti.
3. Jalankan **nyalakan**. Workflow menolak bila masih ada pembayaran siap kirim, pekerja aktif, atau sesi tes belum disiapkan. Hindari deploy Staging lain sampai tes selesai karena deploy menyalin mode dari variabel repo.
4. **Owner** membuat tiga label **QRIS**, **Transfer**, dan **Tunai** di Wallet bila belum ada. Pastikan hanya ada satu label untuk setiap nama. Setelah itu, Owner menempelkan token Wallet di Pengaturan Wallet, lalu membuat satu pembayaran fiktif **TES Rp1.000** ke **Kasir**. Gunakan nama supplier contoh yang memuat kata **TES** agar masuk ke catatan pembayaran. Saat daftar Wallet selesai dimuat, hanya Kasir yang tersedia untuk dipilih dalam sesi ini. Jika nama Kasir tidak ditemukan atau muncul lebih dari sekali, tunda tes. Workflow mengizinkan kiriman untuk pembayaran pertama yang memenuhi syarat itu. Pembayaran lain tetap ditahan, termasuk yang baru masuk atau dijadwalkan ulang saat sesi tes.
5. PM memeriksa hasil di Laporan Pembayaran dan mencocokkannya dengan satu record pengeluaran Rp1.000 di Kasir. Jika hasil belum pasti, segera jalankan **matikan** dan periksa Wallet sebelum mengambil tindakan lanjutan. Setelah tes, jalankan **matikan**, cek **status** sampai mode mati dan pekerja tidak aktif, lalu jalankan **pulihkan**. Aksi ini mengembalikan jadwal yang ditahan. Biarkan variabel repo kosong agar deploy berikutnya memakai mode mati.

Workflow menolak ref proyek di luar pengaturan Staging repo. Status membaca pengenal mode dari daftar rahasia Edge dan hanya mencetak mode, jumlah, serta penanda sesi/pekerja. Jika mode dilaporkan **tidak diketahui**, jalankan **matikan** sebelum tindakan lain. [Management API untuk daftar rahasia](https://supabase.com/docs/reference/api/v1-list-all-secrets)

## Layar

Laporan mengikuti TabelCK dan PesanInduk. Detail Faktur Lunas serta Laporan berbagi lencana Wallet. Pembayaran Supplier dan Pengaturan Wallet memakai kotak peringatan kartu kuning seperti pola tujuan pembayaran fase sebelumnya. Bukti penggunaan layar ada di [QA P14c-3](QA-P14c-3.md).
