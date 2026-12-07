# DEV P14c-3 — Pengiriman Wallet

## Antrean dan akses

- Pembayaran yang sudah disimpan tetap Lunas. Status Wallet diselesaikan oleh Edge Function `wallet-kirim` terpisah. Migrasi `20261207001300` membangunkan pekerja sesudah simpan pembayaran, simpan token, dan Coba lagi. Cron memeriksa antrean setiap menit, termasuk percobaan yang sudah jatuh tempo.
- PostgreSQL mengunci baris pengaturan saat mengambil klaim dan menyimpan masa klaim sebelum panggilan jaringan. Pada satu sambungan hanya satu klaim aktif. Klaim berlaku lima menit, di atas durasi normal satu pekerjaan Edge. Jika pekerja berhenti, klaim dapat diambil kembali dan pembayaran wajib dicocokkan lebih dulu. Respons pekerja lama tidak dapat menimpa klaim baru. Pergantian token mencegah 401/403 dari token lama memutus sambungan baru.
- RPC pengambilan token dari Vault hanya dapat dipanggil peran server. Token dipakai di header permintaan Wallet. Respons Edge hanya memuat jumlah pekerjaan atau pesan umum. Hasil Wallet mentah, isi token, dan header otorisasi tidak dikembalikan ke UI atau dicetak.
- Owner, Manager, dan Finance bisa memasukkan pembayaran Gagal ke antrean ulang. Purchasing membaca Laporan saja. Inventory tidak berhak membaca Laporan atau mengirim ulang. Percobaan yang sudah antre tetap dilanjutkan saat Owner menyimpan token baru. Pembayaran yang berhenti karena hasil ambigu menunggu tindakan manual.
- Akun dan kategori disegarkan ketika token berganti dan setiap satu jam. Akun baru belum diizinkan sampai Owner mencentangnya. Supplier mengambil kategori yang ditemukan, termasuk kategori bawaan dan pilihan tersimpan sebelumnya. Kategori pembayaran dibekukan pada simpan supaya perubahan Supplier di kemudian hari tidak mengubah pembayaran lama.

## Kontrak Wallet

- [OpenAPI Wallet 2.1.1](https://rest.budgetbakers.com/wallet/openapi/ui) mendefinisikan `POST /v1/api/records` sebagai array. Satu pembayaran menghasilkan satu item, dengan `accountId`, `amount.value` negatif, `currencyCode: IDR`, `recordDate` dalam UTC, `categoryId`, `recordState: cleared`, `note`, dan `transfer.pairingMode: unpaired`. Mode unpaired membuat satu record tanpa mutasi akun pasangan. Ketiga metode aplikasi menghasilkan bentuk kiriman yang sama. Tidak ada label, penerima, atau lampiran.
- Catatan mengambil catatan pembayaran yang tersimpan dan menambahkan nomor pembayaran unik. Bila alamat aplikasi dikonfigurasi, catatan berisi tautan Laporan yang sudah difilter ke pembayaran itu. Catatan dibatasi 255 karakter sesuai OpenAPI dengan menyisakan nomor dan tautan. Versi persis yang dikirim disimpan untuk pencocokan.
- `GET /v1/api/records` memakai filter `accountId`, `recordDate` berulang (`gte.` dan `lte.`), `amount=eq.`, `note=eq.`, serta pagination `limit`/`offset` dan `nextOffset`. Server memeriksa ulang akun, waktu ±2 menit, mata uang, jumlah, dan catatan secara persis. Hasil tunggal menyimpan ID. Hasil kosong mengizinkan upaya berikutnya bila kuotanya masih ada. Hasil ambigu, respons tidak lengkap, atau data Wallet yang masih sinkron memberi status Gagal.
- Penolakan yang jelas seperti 429 dijadwalkan ulang dengan jeda bertahap. Timeout, putus jaringan, dan 5xx setelah POST mewajibkan pencocokan, termasuk setelah upaya POST terakhir. Maksimum satu upaya awal ditambah tiga percobaan ulang. [Referensi BudgetBakers](https://rest.budgetbakers.com/wallet/reference) mendokumentasikan `X-RateLimit-Remaining`, `Retry-After`, pembatasan 300 permintaan per jam, serta dua kondisi rentang. Pekerja memakai 300 sebagai batas lokal bergulir dan mengikuti header respons. Sumber resmi saat dibaca mencantumkan batas lebih rendah dari pengamatan akun dalam brief.
- OpenAPI tidak mendokumentasikan idempotency key. Pencocokan melindungi kasus respons putus ketika transaksi sudah terlihat melalui GET. Sinkronisasi Wallet yang terlambat tanpa penanda masih menjadi keterbatasan penyedia. Semua skenario pengerjaan memakai Wallet tiruan.

## Aktivasi Staging oleh PM

1. Setelah perubahan ini masuk `main`, pastikan workflow **Migrasi ssn-staging** berhasil. Workflow memasang `wallet-kirim` dengan `--no-verify-jwt` karena fungsi memeriksa rahasia pemicu sendiri. Biarkan variabel repo `WALLET_MODE` kosong atau hapus variabelnya. Deploy Staging menyalin nilai itu ke Edge, termasuk nilai kosong.
2. Dari terminal PM, sediakan `STAGING_PROJECT_REF`, `STAGING_DB_URL`, dan `SUPABASE_ACCESS_TOKEN` melalui pengelola rahasia. Jalankan `python3 scripts/finance/pasang-wallet-staging.py` dengan `psql` 17+. Script memvalidasi ref dan alamat database terhadap Staging di repo, menonaktifkan mode Edge, dan membuat rahasia pemicu baru untuk Edge dan Vault. Koneksi database memverifikasi nama host dan sertifikat. Bila koneksi Staging memerlukan CA khusus, set `STAGING_DB_CA` ke jalur sertifikat Supabase. Jika salah satu pemasangan gagal, pertahankan mode mati dan ulangi script setelah penyebabnya diperbaiki. [Management API Supabase](https://supabase.com/docs/reference/api/v1-bulk-create-secrets)
3. Jadwalkan jeda singkat di Staging. Selama jeda, hentikan pembayaran lain dan penggunaan **Coba lagi** oleh penguji maupun otomatisasi. Dari sesi `psql` Staging yang sama dan dibiarkan terbuka dengan `ON_ERROR_STOP` aktif, cek semua pembayaran tertunda sebelum memasukkan token. Tahan jadwalnya tanpa mengubah status atau isi pembayaran.

   ```sql
   SELECT nomor, tanggal, total, status_wallet, wallet_coba_pada
   FROM fin.pembayaran
   WHERE status_wallet IN ('belum_tercatat', 'gagal') AND transaksi_wallet_id IS NULL
   ORDER BY tanggal, nomor;

   BEGIN;
   DO $$
   BEGIN
     IF EXISTS (SELECT FROM fin.pengaturan_wallet WHERE pekerja_sampai > now()) THEN
       RAISE EXCEPTION 'Masih ada pekerja Wallet aktif. Tunggu sebelum menahan antrean.';
     END IF;
   END
   $$;
   CREATE TEMP TABLE jadwal_wallet_sebelum_tes AS
   SELECT id, wallet_coba_pada FROM fin.pembayaran
   WHERE status_wallet = 'belum_tercatat' AND transaksi_wallet_id IS NULL;
   UPDATE fin.pembayaran p SET wallet_coba_pada = 'infinity'
   FROM jadwal_wallet_sebelum_tes j WHERE p.id = j.id;
   SELECT count(*) AS siap_kirim FROM fin.pembayaran
   WHERE status_wallet = 'belum_tercatat' AND transaksi_wallet_id IS NULL
     AND wallet_coba_pada <= now();
   COMMIT;
   ```

   Pastikan `siap_kirim = 0`. Baris **Gagal** tidak dikirim otomatis. Pastikan juga tidak ada pengiriman lama yang masih berjalan. Jika jeda pembayaran tidak bisa dijamin, tunda aktivasi.
4. PM boleh mengaktifkan Edge Staging sementara dengan `pnpm exec supabase secrets set WALLET_MODE=nyata --remote="$STAGING_PROJECT_REF" --yes`. Pastikan ref itu milik Staging. Biarkan variabel repo kosong agar deploy berikutnya kembali mati. Hindari deploy bersamaan selama tes. Setelah Owner menyambungkan Wallet dan daftar akun tersinkron, izinkan akun **Kasir**. Simpan tepat satu pembayaran **TES Rp1.000** lewat alur normal. Pastikan satu-satunya pembayaran yang boleh dikirim adalah TES dan nomor di Laporan cocok dengan satu record pengeluaran Rp1.000 di Kasir. Jika status Gagal atau hasil belum pasti, hentikan tes dan periksa Wallet sebelum tindakan lanjutan.
5. Set mode Edge kembali kosong dengan `pnpm exec supabase secrets set WALLET_MODE= --remote="$STAGING_PROJECT_REF" --yes`. Pastikan variabel repo tetap kosong dan pengiriman yang sedang berjalan sudah selesai. Baru pulihkan jadwal lama dari sesi `psql` yang sama, lalu akhiri jeda pembayaran.

   ```sql
   UPDATE fin.pembayaran p SET wallet_coba_pada = j.wallet_coba_pada
   FROM jadwal_wallet_sebelum_tes j
   WHERE p.id = j.id AND p.status_wallet = 'belum_tercatat'
     AND p.transaksi_wallet_id IS NULL AND p.wallet_coba_pada = 'infinity';
   DROP TABLE jadwal_wallet_sebelum_tes;
   ```

   Jika sesi `psql` terputus, pembayaran yang ditahan tetap tertahan. Biarkan mode mati dan tinjau jadwal per pembayaran sebelum memulihkannya.

## Layar

Laporan mengikuti TabelCK dan PesanInduk. Detail Faktur Lunas serta Laporan berbagi lencana Wallet. Pembayaran Supplier dan Pengaturan Wallet memakai kotak peringatan kartu kuning seperti pola tujuan pembayaran fase sebelumnya. Bukti penggunaan layar ada di [QA P14c-3](QA-P14c-3.md).
