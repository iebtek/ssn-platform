# P6g · Pemantauan galat browser

## Membuat proyek Sentry gratis

1. Buka Sentry dan daftar untuk paket gratis **Developer**. Gunakan akun Owner.
2. Di dasbor Sentry, buka **Projects** lalu **Create Project**. Pilih **Browser JavaScript**, beri nama proyek `ssn-web`, lalu klik **Create Project**.
3. Di Sentry, buka **Settings → Projects → ssn-web → Client Keys (DSN)**. Klik **Copy** pada DSN. DSN adalah alamat tujuan yang dipakai aplikasi untuk mengirim laporan galat.
4. Di pengaturan proyek, buka **Security & Privacy** dan aktifkan **Prevent Storing of IP Addresses**.

## Mengaktifkan di Staging

1. Di Cloudflare, buka **Workers & Pages → stag → Settings → Build**. Di **Build Variables and Secrets**, tambahkan variabel `NEXT_PUBLIC_SENTRY_DSN`, tempel nilai yang disalin, lalu simpan.
2. Di **Build configuration**, isi **Build command** dengan `pnpm --filter @ssn/web build`. Perintah ini membuat versi web dengan membaca DSN dan kode versi dari Cloudflare. Build web repo melalui Turbo saat ini menyaring kedua variabel tersebut.
3. Buka **Deployments → View build history**. Jalankan ulang build terbaru di cabang `main` agar Staging memakai pengaturan baru.
4. Untuk Prod nanti, ulangi langkah ini pada Worker **app** ketika Owner mengizinkan rilis. Untuk mematikan pemantauan, hapus variabel DSN dan jalankan ulang build.

[Pengaturan build Cloudflare](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/)

## Menerima email ketika ada galat baru

1. Di Sentry, buka **Monitors → Alerts → Create Alert**. Pilih **Alert on all issues in selected projects**, lalu pilih `ssn-web`.
2. Di **When**, pilih **A new issue is created**. Pilih lingkungan **staging** ketika tersedia. Jika daftar lingkungan masih kosong, mulai dengan **All Environments** dan ubah sesudah laporan pertama muncul.
3. Di **Then**, pilih **Notify on preferred channel → Member** dan pilih akun Owner. Di **User Settings → Notifications**, pilih email untuk pemberitahuan Alerts. Klik **Send Test Notification** pada aturan untuk memeriksa email, lalu klik **Create Alert** untuk menyimpan. Untuk Prod nanti, buat aturan serupa di lingkungan **production**.

[Panduan aturan notifikasi Sentry](https://docs.sentry.io/product/monitors-and-alerts/alerts/create-alerts/)

## Membaca laporan

1. Buka **Issues** dan pilih proyek `ssn-web`. Saring lingkungan `staging`, `pratinjau`, atau `production` untuk menemukan laporan yang sesuai.
2. Buka satu laporan. Baca pesan galat dan lihat `asal` untuk mengetahui apakah galat muncul di browser, tampilan React, atau permintaan CK. Jika tersedia, `peran` berisi peran pengguna, **User** berisi ID Supabase, dan **Release** menunjukkan commit untuk versi aplikasi itu. Daftar lokasi kode di **Stack Trace** membantu tim menelusuri sumber galat.

SDK `@sentry/browser` dipakai untuk laporan browser pada ekspor statis Next.js. Aplikasi memuat SDK setelah galat pertama dan hanya jika DSN terisi. Email dan nomor telepon disamarkan dari pesan. Riwayat klik, isi formulir, badan permintaan, rekaman sesi, dan pelacakan performa tidak dikirim. Galat validasi CK yang sudah dikenali tetap ditampilkan kepada pengguna. Peringatan koneksi dibatasi satu per lima menit selama halaman terbuka.

Nanti, bila Owner menyetujui token pengunggahan, tim bisa menambahkan peta sumber pada proses build. Peta sumber membantu mencocokkan lokasi pada JavaScript yang sudah diringkas dengan berkas kode aslinya.
