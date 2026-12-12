# DEV P69 · Urutan migrasi P46 dan cakupan tes HRD

Staging sudah menerapkan P52 dan P59 saat P46 masuk ke main. Nomor awal P46 lebih kecil dari migrasi terakhir P59. Cakupan baris paket domain setelah penggabungan juga turun ke 89,24%, di bawah ambang 90%.

## Migrasi

| Sebelum | Sesudah |
| --- | --- |
| 20261211004600_hrd_absensi.sql | 20261211010000_hrd_absensi.sql |
| 20261211004601_hrd_hasil_absen_wakil.sql | 20261211010001_hrd_hasil_absen_wakil.sql |

Nomor baru berada setelah 20261211005902 dan di luar rentang paket P60. Git mencatat kedua penggantian nama sebagai R100, tanpa perubahan isi SQL. Migrasi hasil absen wakil tetap berjalan setelah migrasi absensi.

Pencarian menurut nama dan nomor lama tidak menemukan rujukan aktif di pgTAP, DEV/QA P46, peta migrasi, atau tipe DB. Nomor lama tercatat sebagai rentang awal di aturan bersama, contoh historis di DEV-P67, dan masukan diff simulasi di tes pemilih CI. Nomor pada catatan dan simulasi tersebut sesuai dengan riwayatnya.

## Tes domain

Tiga tes baru dijalankan oleh pengukur cakupan Node. Asersi memeriksa syarat absen masuk dan pulang, batas waktu absen offline dan pulang cepat, serta tarif pribadi nol dan pembulatan lembur CK. Cakupan baris paket menjadi 91,42% dengan ambang tetap 90%.

## Revisi tes WebKit Linux

Laporan WebKit Linux dari [P69](https://github.com/iebtek/ssn-platform/actions/runs/48861780754), [P47](https://github.com/iebtek/ssn-platform/actions/runs/48861788745), dan [P50](https://github.com/iebtek/ssn-platform/actions/runs/48861796016) menunjukkan pola yang sama pada percobaan awal dan retry. Arsip memuat rincian langkah dan snapshot saat gagal. Trace jaringan tidak direkam pada ketiga run.

- P9t dan P9x mencari tombol **Aksi** di baris Opname yang sudah tampil dengan tombol langsung **Void**. Kode daftar memakai menu saat ada draf yang memerlukan lebih dari dua aksi. Kedua tes kini memakai aksi Void yang tersedia pada dokumen uji. Pemeriksaan dialog, posisi gulir P9t, dan ukuran dialog P9x tetap berlaku.
- P36 kehabisan waktu pada kedua penantian, yaitu respons simpan dan respons daftar. Foto uji awal punya checksum IDAT yang salah (tersimpan ef97d826, hasil perhitungan efa2a75b). Penggantinya punya checksum valid dan dipakai oleh tes CheckPoint yang lulus di run Linux yang sama. Tes P36 tetap memeriksa respons simpan yang berhasil, respons pemuatan ulang, dan baris laporan yang muncul.

## Sisa untuk PM

- P47 pada d78bfdbe memakai 20261213004700–20261213004702. P50 pada 1bc6720a memakai 20261212005000 dan 20261212005001. Nomor P50 sesudah P69 tetapi di bawah batas cek 20261213000000. Jika P47 masuk lebih dulu, P50 perlu dinomori ulang mengikuti migrasi terakhir di main.
- Tipe public yang dibentuk ulang dari database bersih sebelum dan sesudah P69 identik. Keduanya berbeda dari tipe yang tersimpan di repo, misalnya pada profil dan Faktur. Selisih ini sudah ada pada commit awal P69.
- CI cabang dijalankan PM lewat Run workflow. Setelah gabung, cek CI main dan migrasi Staging.
