# Cadangan database SSN

Cadangan berjalan sekitar **02.07 WIB setiap hari** (19.07 UTC hari sebelumnya). Uji pulih berjalan **tanggal 2 pukul 04.17 WIB** (tanggal 1 pukul 21.17 UTC). GitHub dapat menunda jadwal saat runner sibuk. Kedua workflow punya tombol **Run workflow** di cabang utama. Push dan pull request di semua cabang menjalankan uji data contoh bila ada perubahan di `scripts/cadangan/**` atau salah satu dari kedua workflow cadangan. [Cadangan](../../../.github/workflows/cadangan.yml) · [Uji pulih](../../../.github/workflows/uji-pulih.yml)

## Yang disalin

- Semua skema aplikasi, termasuk skema baru yang dibuat modul, `public`, seluruh struktur dan data `auth` (termasuk pengguna, identitas, undangan dan riwayat migrasi Auth), serta `supabase_migrations` bila ada. Arsip PostgreSQL menyimpan tabel, urutan nomor, fungsi, pemicu, pemilik, izin akses dan kebijakan keamanan baris. Objek besar PostgreSQL ikut disalin.
- Daftar peran dan keanggotaan disalin tanpa kata sandi peran database. Peran aplikasi yang memakai kata sandi tersendiri perlu diberi kata sandi baru saat pemulihan. Data akun di dalam tabel Auth tetap ikut dalam arsip terenkripsi. [Dokumentasi pg_dumpall](https://www.postgresql.org/docs/17/app-pg-dumpall.html)
- Katalog internal `pg_*` dan `information_schema` dibangun oleh PostgreSQL. Skema layanan `storage`, `realtime`, `_realtime`, `graphql`, `graphql_public`, `pgbouncer`, `supabase_functions`, `extensions`, `vault`, `net`, `cron`, `pgsodium`, dan `pgsodium_masks` dilewati. Skema ini berisi komponen platform, berkas, penjadwalan, atau rahasia layanan di luar P6a. Daftar ekstensi yang terpasang di `extensions` ikut dalam arsip agar bisa dipasang kembali. Sebelum SSN memakai layanan tersebut, ekstensi tambahan atau menyimpan objek bisnis di skema yang dilewati, PM perlu memperluas cakupan dan uji pulih.
- Pengaturan dasbor, kredensial penyedia login, berkas Storage, publikasi Realtime dan pengaturan tingkat server memerlukan penyiapan tersendiri. [Panduan migrasi Supabase](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore)

## Cara kerjanya

Postgres 17 membuka satu transaksi baca dan membagikan titik waktu yang sama ke proses salin serta hitung baris. Transaksi aplikasi yang masuk saat penyalinan tidak menciptakan selisih palsu. Peran tingkat server diambil terpisah. Supabase menyediakan **Session pooler** pada port 5432 untuk runner GitHub yang memakai IPv4. Skrip membatasi alamat cadangan cloud ke pooler Supabase dan meminta koneksi terenkripsi. [Snapshot PostgreSQL](https://www.postgresql.org/docs/17/app-pgdump.html) · [Cadangan lewat GitHub Actions](https://supabase.com/docs/guides/deployment/ci/backups)

Dua berkas memakai ID yang sama di bawah `cadangan/` dalam satu bucket khusus lingkungan. Arsip `.tar.age` memuat isi database. Ringkasan `.manifest.age` memuat waktu UTC, versi Postgres, ukuran dan SHA-256 arsip terenkripsi, jumlah baris tiap tabel, dan sidik jari riwayat migrasi. Ringkasan diunggah terakhir sebagai tanda pasangan lengkap. Uji pulih mengambil pasangan lengkap terbaru, memeriksa ukuran dan checksum, lalu mengisi Postgres 17 kosong di runner. Daftar tabel dan jumlah baris harus cocok persis. Runner berikut data sementaranya dibuang setelah pekerjaan berakhir.

Python 3 memakai pustaka standar. Klien resmi PostgreSQL 17 membuat salinan, `age` mengenkripsi arsip dan ringkasan, AWS CLI mengakses R2 lewat API S3. Runner mengambil klien dari repositori resmi PostgreSQL. Supabase CLI versi yang sama dengan repo dan Docker hanya dipakai untuk sumber data uji. Tidak ada dependensi npm baru di proyek. [Paket resmi PostgreSQL](https://www.postgresql.org/download/linux/ubuntu/)

## Pengaturan Owner bersama PM

1. Di Cloudflare, aktifkan R2, buat **bucket privat khusus Staging**, lalu buka **Settings → Object lifecycle rules**. Tambahkan aturan aktif untuk menghapus objek berawalan `cadangan/` setelah **30 hari**. Kedua berkas tercakup. R2 biasanya memproses kedaluwarsa dalam 24 jam. Setiap malam skrip menghitung semua objek dalam awalan tersebut dan membuat workflow merah jika ada yang berumur lebih dari 31 hari. [Aturan retensi Cloudflare](https://developers.cloudflare.com/r2/buckets/object-lifecycles/)
2. Dari **R2 → Manage API tokens**, buat satu token **Object Read & Write** dan satu **Object Read Only**, masing-masing dibatasi ke bucket ini. Simpan endpoint S3 dari dasbor. Saat pindah lingkungan sesuai keputusan Owner, gunakan bucket dan kredensial tersendiri agar pemilihan cadangan terbaru selalu merujuk ke lingkungan yang dimaksud. [Pengaturan API S3 R2](https://developers.cloudflare.com/r2/get-started/s3/)
3. Owner membuat pasangan kunci di komputer sendiri dengan `age-keygen -o identitas-cadangan.txt` di folder privat di luar repo. Simpan berkas itu di pengelola rahasia dan simpan salinan pemulihan terpisah. Perintah `age-keygen -y identitas-cadangan.txt` menampilkan pasangan publiknya. Kunci publik cukup untuk membuat cadangan. Membaca bucket saja belum membuka data. Siapa pun yang menguasai kunci privat dan arsip dapat membacanya. Bila kunci privat hilang, arsip lama tidak dapat dipulihkan. Saat rotasi, simpan identitas lama sampai semua arsip terkait habis masa retensinya. [Panduan age](https://github.com/FiloSottile/age)
4. Buka **GitHub → Settings → Secrets and variables → Actions → New repository secret**. Isi nama di tabel. Selama Staging, gunakan kembali secret migrasi yang sudah terpasang. Owner dapat menghapus `BACKUP_DATABASE_URL` lama agar cadangan langsung memakai alamat Staging.

| Pengaturan GitHub | Isi yang disiapkan Owner | Dipakai oleh |
|---|---|---|
| `SUPABASE_STAGING_DB_URL` | Alamat Session pooler Staging yang dipakai migrasi | Cadangan bila alamat khusus kosong atau salah format |
| `BACKUP_DATABASE_URL` | Opsional selama Staging. Alamat khusus ini mendapat prioritas bila formatnya valid | Cadangan |
| `AGE_RECIPIENT` | Kunci publik age | Cadangan |
| `AGE_IDENTITY` | Isi berkas identitas privat age | Uji pulih |
| `R2_ENDPOINT`, `R2_BUCKET` | Endpoint S3 dan nama bucket khusus | Keduanya |
| `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` | Pasangan kredensial token baca-tulis | Cadangan |
| `R2_READ_ACCESS_KEY_ID`, `R2_READ_SECRET_ACCESS_KEY` | Pasangan kredensial token hanya-baca | Uji pulih |
| `CADANGAN_AKTIF` (repository variable) | Isi **terakhir**, setelah seluruh secret terpasang. Buka tab **Variables → New repository variable** dan isi `true`. | Keduanya |

5. Saat sakelar belum aktif, peringatan **Cadangan belum diaktifkan** muncul dan pekerjaan terjadwal selesai hijau. Saat aktif, secret yang kosong membuat pekerjaan terkait gagal dengan nama pengaturan yang harus diisi.
6. Setelah PM menggabungkan cabang, jalankan **Actions → Cadangan database → Run workflow** di `main`. Tunggu hijau dan cek dua objek di R2. Lalu jalankan **Uji pulih bulanan** dan buka **Summary**. Pastikan notifikasi Actions ke surel aktif di pengaturan pribadi akun yang menjalankan atau memperbarui jadwal. Langkah gagal membuat job merah. Pada jadwal berikutnya, PM memeriksa waktu, hasil dan penerima notifikasi sebenarnya.

Spasi dan baris baru di kedua ujung alamat dibuang sebelum pemeriksaan. Bila alamat khusus salah format, Actions memberi peringatan untuk menghapus atau membetulkannya. Bila formatnya valid tetapi koneksinya gagal, cadangan berhenti. Log pemilihan hanya menampilkan nama secret.

Saat Owner menyetujui perpindahan ke Prod kelak, PM menonaktifkan sakelar dan melepas pemetaan `SUPABASE_STAGING_DB_URL` dari workflow cadangan. Owner mengisi `BACKUP_DATABASE_URL` dari **Connect → Session pooler** lingkungan tujuan, port 5432, dengan karakter khusus kata sandi dikodekan untuk URL. Siapkan bucket, akses R2, dan kunci lingkungan tujuan sebelum mengaktifkan kembali dan menguji satu putaran cadangan serta pemulihan.

## Apakah cadangan mencegah project tertidur?

Supabase menilai aktivitas kueri pengguna selama tujuh hari. Beberapa permintaan database per hari biasanya cukup. Supabase tidak menjamin satu koneksi atau satu proses cadangan selalu memenuhi ambang. Cadangan malam SSN menjalankan pemeriksaan baca ringan `SELECT 1`, membaca versi, katalog dan jumlah baris tiap tabel. Ini menghasilkan beberapa permintaan database harian selama workflow berhasil. Kesimpulan bahwa aktivitas ini biasanya cukup merupakan perkiraan berdasarkan dokumentasi. Bukti pada Staging perlu diamati setelah jadwal aktif. [Aturan jeda proyek gratis Supabase](https://supabase.com/docs/guides/platform/free-project-pausing)

## Diagnosis unggah dan unduh R2

Kedua workflow mencatat versi AWS CLI saat menyiapkan runner. Cloudflare mendokumentasikan endpoint R2 khusus akun, region `auto`, dan dukungan checksum yang berbeda menurut algoritme dan jenis unggahan. Untuk kompatibilitas, SSN memakai opsi AWS CLI v2 `AWS_REQUEST_CHECKSUM_CALCULATION=when_required` dan `AWS_RESPONSE_CHECKSUM_VALIDATION=when_required`. Ini membatasi pemeriksaan tambahan di jalur S3. Saat pemulihan, skrip tetap mencocokkan ukuran dan SHA-256 arsip dengan ringkasan terenkripsi. [Panduan AWS CLI untuk R2](https://developers.cloudflare.com/r2/examples/aws/aws-cli/) · [Kompatibilitas S3 di R2](https://developers.cloudflare.com/r2/api/s3/api/) · [Pengaturan checksum AWS](https://docs.aws.amazon.com/sdkref/latest/guide/feature-dataintegrity.html)

Jika langkah gagal, log mencatat alat dan kode keluar. Skrip menyamarkan nilai sensitif sebelum mengambil kode layanan yang dikenali, status HTTP jika tersedia, atau frasa galat PostgreSQL dan age yang dikenal. Teks mentah dari alat dibuang. Untuk `InvalidAccessKeyId` atau `SignatureDoesNotMatch`, PM dan Owner memeriksa pasangan kunci dan endpoint akun. Untuk `AccessDenied`, periksa izin token di bucket tujuan. Untuk `NoSuchBucket`, periksa nama bucket dan akun. Penyebab percobaan Staging sebelumnya masih perlu dikonfirmasi dengan run manual baru.
