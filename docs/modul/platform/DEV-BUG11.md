# DEV BUG-11 — Kartu ringkasan stabil saat memuat

- `KartuRingkasHariIni` mempertahankan ruang yang biasanya dipakai panah lipat dan tombol utama ketika rincian atau aksinya sedang tidak tersedia. Nilai JSX `false` berarti slot dipakai dalam keadaan lain, sedangkan nilai yang tidak diberikan berarti kartu tidak punya slot tersebut. Panah kosong tersembunyi dan nonaktif, dan slot aksi kosong tidak merender kontrol.
- Catatan PO lama saat ringkasan kosong memakai baris angka yang sama. Tautan **Lihat** tetap tersedia, sementara rincian yang berisi data tetap memakai susunan P22c.
- Data Karyawan dan Pembayaran Supplier menampilkan kerangka lewat komponen yang sama dari permintaan pertama. Tab Perlu cek harga dan kartu Dibayar memakai status memuat dari daftar yang sudah ada. Keadaan gagal tetap mengikuti pola pesan sebelumnya. Tab, tabel, pagination, dan pesan aksi tetap menggunakan komponen sebelumnya.
- Batas 1 px berlaku untuk kartu tertutup sesuai keputusan PM. Rincian terbuka tetap mengikuti jumlah baris. Aturan ini tercantum di panduan kartu, contoh HTML, dan hub design system.
