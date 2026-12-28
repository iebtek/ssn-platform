# DEV-P179 · Data contoh gaji

- Workflow manual dari `main` menjalankan `cek`, `isi`, atau `hapus`. Penjaga koneksi mengikuti P83/P90 dan keluaran hanya berisi status serta angka agregat.
- `cek` mensimulasikan `isi` dalam transaksi serializable lalu selalu membatalkannya. ID jadwal simulasi dihitung tanpa mengambil nomor dari sequence. `isi` mengulang pemeriksaan sebelum commit.
- Pembanding memakai rumus Rekap Gaji aplikasi dan membandingkan keanggotaan, rincian angka, denda, calon Tidak tampil, hasil serta proyeksi Berkah, dan alpa harian Outlet 01. Satu karyawan lama berubah sudah cukup untuk membatalkan isi. Jumlah orang sebelum dan sesudah tetap dilaporkan bila simulasi bisa berlangsung.
- Roster asli Outlet 01 harus tersedia pada 1 Desember. Skrip menyalin roster yang berlaku per hari dan hanya memasukkan P179 pada 1–5 serta 7 Desember. Versi pemulihan pada 8 Desember menghentikan pengulangan pola. Jam absen berasal dari jam efektif setiap tanggal dan skema gajinya normal.
- Jika tarif umum kosong, `cakupan_tarif` melaporkan jumlah karyawan lama dalam Rekap yang bisa terkena perubahan tarif. P179 hanya memeriksa tarif dan denda yang berlaku.
- Kolom foto wajib di database. Absen P179 berisi penanda teks bahwa foto belum diunggah. Pemeriksaan foto tetap terbuka.
- `hapus` mempertahankan seluruh rangkaian P179 saat menemukan periode tertutup, pembayaran atau slip, hasil Berkah dari cron, riwayat karyawan, audit salin rekening, atau rujukan lain yang menghalangi penghapusan. Log menampilkan alasan agregat tanpa isi baris. Baris roster asli tetap tersedia.
- Orchestrator membaca hasil `cek` bersama Owner sebelum menjalankan `isi`. Bila hasilnya `dibatalkan` atau tarif kosong, Owner perlu memutuskan perubahan cakupan lebih dulu. Setelah isi, urutan uji Owner tetap Rekap dan Draf, Bonus P55, TF1, TF2 dengan Wallet tiruan, lalu payslip. Desember tetap terbuka.
