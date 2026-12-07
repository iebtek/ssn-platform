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

Setelah cabang digabung, tunggu **Migrasi ssn-staging** hijau. Deploy memasang `wallet-kirim` dengan `--no-verify-jwt`. Variabel repo `WALLET_MODE` yang kosong disalin ke Edge sebagai `mati`. Mode nyata hanya lewat workflow manual.

1. PM membuka **Actions → Wallet ssn-staging → Run workflow**, pilih **main** untuk tiap aksi. Jalankan **pasang** untuk menyiapkan rahasia pemicu Edge dan Vault dari secrets GitHub yang sudah ada. Nilai rahasia tidak tampil di log. Aksi ini mengatur mode `mati`.
2. Jalankan **tahan**, lalu **status**. Pastikan `mode=mati`, `siap_kirim=0`, `sesi_tes=true`, dan `tes_dibuat=false`. Jumlah `tertahan` menunjukkan jadwal yang disimpan secara permanen sampai aksi **pulihkan**. Jadwal tersimpan walaupun runner berhenti.
3. Jalankan **nyalakan**. Workflow menolak bila masih ada pembayaran siap kirim, pekerja aktif, atau sesi tes belum disiapkan. Hindari deploy Staging lain sampai tes selesai karena deploy menyalin mode dari variabel repo.
4. **Owner** menempelkan token Wallet di Pengaturan Wallet, lalu membuat satu pembayaran fiktif **TES Rp1.000** ke **Kasir**. Gunakan nama supplier contoh yang memuat kata **TES** agar masuk ke catatan pembayaran. Saat daftar Wallet selesai dimuat, hanya Kasir yang tersedia untuk dipilih dalam sesi ini. Jika nama Kasir tidak ditemukan atau muncul lebih dari sekali, tunda tes. Workflow mengizinkan kiriman untuk pembayaran pertama yang memenuhi syarat itu. Pembayaran lain tetap ditahan, termasuk yang baru masuk atau dijadwalkan ulang saat sesi tes.
5. PM memeriksa hasil di Laporan Pembayaran dan mencocokkannya dengan satu record pengeluaran Rp1.000 di Kasir. Jika hasil belum pasti, segera jalankan **matikan** dan periksa Wallet sebelum mengambil tindakan lanjutan. Setelah tes, jalankan **matikan**, cek **status** sampai mode mati dan pekerja tidak aktif, lalu jalankan **pulihkan**. Aksi ini mengembalikan jadwal yang ditahan. Biarkan variabel repo kosong agar deploy berikutnya memakai mode mati.

Workflow menolak ref proyek di luar pengaturan Staging repo. Status membaca pengenal mode dari daftar rahasia Edge dan hanya mencetak mode, jumlah, serta penanda sesi/pekerja. Jika mode dilaporkan **tidak diketahui**, jalankan **matikan** sebelum tindakan lain. [Management API untuk daftar rahasia](https://supabase.com/docs/reference/api/v1-list-all-secrets)

## Layar

Laporan mengikuti TabelCK dan PesanInduk. Detail Faktur Lunas serta Laporan berbagi lencana Wallet. Pembayaran Supplier dan Pengaturan Wallet memakai kotak peringatan kartu kuning seperti pola tujuan pembayaran fase sebelumnya. Bukti penggunaan layar ada di [QA P14c-3](QA-P14c-3.md).
