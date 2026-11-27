# QA P3i · Logika impor awal

| Kriteria | Hasil dan bukti |
|---|---|
| Sumber asli sesuai PRD | Lolos melalui `python3 scripts/ck/cek-impor.py`. Bahan 122, ber-SKU 74, tanpa SKU 48, berharga 119. Produk 52, kemasan ulang berinduk 10. Supplier 28. |
| Penyaringan dan koreksi | 17 produk di master bahan dan 24 bahan lama dilewati. Dua harga modal memakai aturan koreksi. Tiga bahan belum berharga. Sebanyak 19 produk masih perlu klasifikasi. |
| Unit dan cakupan | Fixture fiktif menguji faktor bertingkat, konversi tidak sah, duplikat, induk, koreksi, baris yang dilewati dan header. Cakupan parser lokal 98,77% baris dan 94,81% cabang. Tes menegakkan ambang 90% baris. |
| SQL | Tes di CI mencakup buat/ulang/perbarui, cocok nama beda kapitalisasi, induk, saldo nol, telepon manual dan impor, konflik SKU beserta pembatalan transaksi, dan peran. Lihat hasil workflow CI pada commit cabang. |
| Privasi dan wilayah | Pembacaan sumber di memori. Fixture sintetis, keluaran skrip hanya jumlah per alasan. Berkas sumber tidak ditambahkan ke git. |
| Layar dan perangkat | Dialog menyusul di P3. Belum menguji dialog, HP asli, atau impor sumber asli ke database. |

Pemeriksaan lokal lulus: `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`. Supabase lokal tidak dijalankan C#2. SQL dan uji browser aplikasi yang sudah ada berjalan di CI.

CI pertama mendeteksi parameter SKU ambigu saat membaca pemilik SKU kembar. Migrasi baru memperjelas parameter tersebut agar penolakan memakai pesan P2b.
