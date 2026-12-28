# DEV-P179 · Data contoh gaji

## Hasil

- Menambahkan `scripts/data-contoh/p179.py` dengan aksi `cek`, `isi`, dan `hapus`.
- `cek` memakai transaksi baca saja dan hanya mengeluarkan angka serta status agregat.
- `isi` memakai transaksi serializable, menolak periode tertutup, Outlet 01 tidak aktif, tarif atau denda kosong, benturan penanda, dan dampak pada karyawan lama.
- Data contoh berisi satu karyawan fiktif, jadwal yang menyalin anggota lama, enam pasangan absen pada 1–5 dan 7 Desember 2026, putusan absen sah, Bonus bercatatan, serta tujuan transfer sintetis.
- Tarif umum tidak pernah ditulis oleh skrip.
- `isi` aman dijalankan ulang karena keadaan lengkap dikembalikan tanpa menambah baris.
- `hapus` hanya menghapus baris bertanda P179 ketika periode dan data pembayaran belum terkunci. Data yang sudah terkait pembayaran, slip, riwayat penyesuaian, atau periode tutup ditahan.
- Workflow manual `.github/workflows/p179-data-contoh-staging.yml` hanya menerima `workflow_dispatch` dari `main`, memakai koneksi database Staging yang sudah ada, dan tidak memakai Storage atau secret baru.

## Pola yang ditiru

- Penjaga ref, TLS, percobaan workflow, transaksi, keluaran agregat, dan error ringkas mengikuti `scripts/data-contoh/p90.py`.
- Penyalinan jadwal yang mempertahankan anggota lama mengikuti `scripts/data-contoh/isi.sql` P83.
- Identitas deterministik dan pembersihan terbatas mengikuti pola P87/P90.

## Tes

- `scripts/data-contoh/test_p179.py` menguji penjaga workflow, URL/TLS, validasi keluaran agregat, rollback tengah transaksi, pengisian ulang idempoten, pembersihan, dan tarif kosong.
- Tes integrasi memakai fixture tarif domain P53 dan `SSN_JALUR=2`. Tes tidak memanggil Staging dan tidak menjalankan workflow manual.

## Batas

- Bukti pembayaran dan penerbitan payslip tetap dilakukan Owner atau Finance lewat layar dan Wallet tiruan Staging sesuai urutan Owner di brief. Skrip ini hanya menyiapkan sumber gaji dan tujuan transfer sintetis.
- WhatsApp tidak diuji karena data contoh tidak memuat nomor HP.
