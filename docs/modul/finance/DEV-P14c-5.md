# DEV P14c-5 — Label metode bayar di Wallet

- Setiap pembayaran dikirim sebagai satu pengeluaran biasa dengan nominal negatif dalam IDR. Satu ID di `labelIds` mengikuti metode yang tersimpan saat bayar. Payload tidak mengirim `transfer` atau penerima. Kontrak ini mengikuti `CreateRecordRequest` dan `GET /v1/api/labels` dalam [OpenAPI Wallet 2.1.1](https://rest.budgetbakers.com/wallet/openapi/ui).
- Pekerja membaca daftar label sebelum setiap POST, termasuk setelah **Coba lagi**. Nama dibandingkan tanpa memperhitungkan kapitalisasi dan spasi tepi. Label arsip dilewati. Daftar kosong atau lebih dari satu label yang cocok menghasilkan status Gagal dengan pesan sesuai metode. Aplikasi tidak membuat label.
- Pencocokan transaksi yang mungkin sudah tersimpan tetap dijalankan lebih dulu. Transaksi lama yang cocok tetap dapat diakui meskipun labelnya belum tersedia.
- Migrasi `20261207001500` meneruskan metode dari pembayaran tersimpan ke pekerja dan memakai metode yang sama untuk pesan galat. Dialog Bayar memakai pemetaan label yang sudah ada, dengan satu baris tambahan di kotak Akan dicatat.
- Runbook Staging meminta Owner memastikan label QRIS, Transfer, dan Tunai sudah tersedia sebelum TES. [Aktivasi Staging](DEV-P14c-3.md#aktivasi-staging-oleh-pm)

## Sisa untuk PM

Pengaturan Wallet masih memuat kalimat lama tentang Transfer di `apps/web/app/_finance/pengaturan-wallet.tsx`. Brief membatasi perubahan tampilan putaran ini pada Dialog Bayar.
