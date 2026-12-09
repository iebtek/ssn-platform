# DEV P37 · Pengajuan M2

- Aturan domain mencakup hari kalender, kuota sakit, H+1, H-3, jam masuk/pulang, tenggat banding, serta batas pengaju kompensasi.
- Migrasi 20261210001000 menambah tabel pengajuan M2, bukti, kompensasi, riwayat dan pengaturan. Data Karyawan tetap memakai tabelnya sendiri. RPC memakai identitas sesi dan waktu server. Kunci transaksi menjaga kuota per karyawan dan menolak kompensasi ganda per orang/tanggal. Nomor memakai penghitung terpisah per jenis dan tanggal WIB.
- Bukti kesehatan memakai bucket privat. Pengaju, HRD, dan Owner dapat membuka tautan bertanda waktu. Manager dapat memverifikasi berdasarkan data teks. Bukti transfer dapat dibaca Finance, HRD, Owner, dan pengaju.
- M4/M5 dapat membaca hasil dari tabel pengajuan dan kompensasi setelah kontrak konsumennya disepakati. Retensi tiga bulan dihitung setelah M5 menyediakan penutupan periode.

## Perlu keputusan Owner

- PRD §3 dan T1 mengizinkan Manager memverifikasi, sedangkan §9 menyebut baca saja. Implementasi mengikuti keputusan T1, membatasi akses foto kesehatan pada peran yang disebut §2.
- Nominal awal Rp40.000 mengikuti nilai cadangan sistem lama. Nilai Sheet saat peralihan belum diimpor. Tenggat Banding menunggu jadwal periode, jadi kosong sebagai nilai awal.
- Selama data hadir M4 belum tersedia, pengaju menjadi penerima default. Owner/HRD bisa memilih pengganti dari outlet yang sama sebelum setuju.
