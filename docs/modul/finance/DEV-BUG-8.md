# DEV BUG-8 — Catatan Wallet ringkas

Kotak **Akan dicatat** di dialog Bayar memakai pratinjau dari `fin_pilihan_bayar`. Bagian Catatan menampilkan barang, supplier, dan `BYR-…` sampai nomor pembayaran dibuat. Migrasi `20261207002300` membentuk catatan kiriman dari snapshot pembayaran dan mengganti penanda itu dengan nomor BYR sebenarnya. Catatan tidak menyertakan tautan, nomor Faktur, atau nama pengguna. Pemotongan memakai panjang karakter PostgreSQL dan menyisakan nomor BYR utuh dalam batas 255 karakter.

Catatan internal pembayaran tetap sama. Trigger sesi TES masih mencari kata **TES** pada snapshot internal, jadi pemangkasan untuk Wallet tidak memengaruhi jatah satu pembayaran uji. Saat rotasi versi, migrasi memindahkan catatan kirim lama yang belum tercatat ke `wallet_catatan_lama` dengan UPDATE ber-`WHERE`. Catatan pendek dibekukan saat klaim pertama oleh pekerja baru. Pekerja lama tidak menerima klaim baru selama jeda antara migrasi dan deploy Edge.

Jika hasil kirim belum pasti, pekerja mencocokkan catatan lama persis seperti saat dikirim dan juga catatan baru. Satu hasil menyimpan ID, hasil ganda atau pencarian gagal menahan POST, dan jika keduanya kosong POST memakai catatan singkat. Token, aturan akses, batas upaya, dan pencocokan akun, jumlah, mata uang, serta waktu tetap mengikuti P14c-3.
