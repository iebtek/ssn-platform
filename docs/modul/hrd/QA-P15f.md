# QA P15f — Impor master karyawan

| Uji | Hasil |
| --- | --- |
| Workbook tiruan dengan semua judul A–AX dari PM, keterangan dalam kurung dan baris baru | Lulus. Pemetaan memisahkan ID, nama, serta tanggal dan jenis resign HO. Tgl masuk menjadi tanggal bergabung. Tgl tercatat di web menjadi cadangan bila Tgl masuk kosong. |
| Judul wajib dihilangkan dari workbook tiruan | Lulus. CLI keluar dengan kode 1, menyebut ID, Nama, dan Email, serta tidak membuat SQL atau mencetak isi workbook. |
| Tautan foto dan No. KK | Lulus. URL teks, hyperlink Excel, dan rumus dengan URL literal terbaca. No. KK tidak ikut dalam muatan. Ringkasan tidak mencetak tautan atau nilai sel. |
| Alur CLI ke database jalur 3 | Lulus. SQL hasil workbook tiruan dijalankan dalam transaksi yang dibatalkan setelah tanggal bergabung dan dua tautan terbukti tersimpan. |
| Seluruh pgTAP | 1.445 pemeriksaan lulus. Sepuluh cek P15f mencakup isi penampung, hak akses, impor ulang, dan rollback ketika tautan ditolak. Migrasi lokal selesai. Seed tambahan CK berhenti pada pemeriksaan izin peran pembelian lama. |

Typecheck, lint, unit, dan build lulus. Cakupan fungsional berupa unit domain, tiga tes CLI, dan database. Playwright tidak diperlukan karena layar aplikasi tidak berubah. Master asli, pemindahan foto via Drive, dan Staging belum diuji.
