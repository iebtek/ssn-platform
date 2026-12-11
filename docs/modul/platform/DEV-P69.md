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

## Sisa untuk PM

- P47 pada d78bfdbe memakai 20261213004700–20261213004702. P50 pada 1bc6720a memakai 20261212005000 dan 20261212005001. Nomor P50 sesudah P69 tetapi di bawah batas cek 20261213000000. Jika P47 masuk lebih dulu, P50 perlu dinomori ulang mengikuti migrasi terakhir di main.
- Tipe public yang dibentuk ulang dari database bersih sebelum dan sesudah P69 identik. Keduanya berbeda dari tipe yang tersimpan di repo, misalnya pada profil dan Faktur. Selisih ini sudah ada pada commit awal P69.
- CI cabang dijalankan PM lewat Run workflow. Setelah gabung, cek CI main dan migrasi Staging.
