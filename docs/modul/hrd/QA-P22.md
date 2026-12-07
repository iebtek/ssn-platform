# QA P22 — Onboarding dan Komunikasi

## Tahap 1 — Database

| Kriteria | Hasil |
| --- | --- |
| Instalasi dari database kosong | Proyek lokal baru pada port jalur 1 menerapkan semua migrasi, termasuk P21a, P21b, lalu P22 `20261209000100`, `20261209000110`, dan `20261209000120`. |
| Centang dan batal | Owner, Manager, HRD lulus. Crew biasa, SPV, Wakil SPV, dan Inventory ditolak. Audit mencatat pelaku. Setelah 7/7, pembatalan membuka kembali onboarding dan mengosongkan waktu selesai. |
| Pengganti | Tanggal mulai, tanggal hari ini, +30/+31 hari, outlet yang sama, hilang setelah digantikan atau ditandai, dan penolakan akses Crew teruji. Persetujuan wajib memilih bila ada kandidat dan menolak ID yang sudah dipilih atau dari outlet lain. Pilihan Bukan pengganti disimpan sebagai null. |
| Dokumen dan onboarding | Ketiga kelompok hanya melihat Semua dan kelompoknya. Langkah 2/3 mengikuti target dan tetap menunggu bila bacaan kosong. SOP HO bisa disinkronkan lewat RPC lokal. Pemetaan empat contoh target lama diuji terpisah dalam transaksi yang dibatalkan. |
| Ringkasan dan pengingat | Prioritas lewat lima hari, menunggu HRD, peringatan tanpa SOP, status panduan nonwajib yang belum dikonfirmasi, dan hilangnya pengingat setelah konfirmasi atau SPK tersimpan teruji. |

Seluruh 1.814 asersi SQL di 46 berkas lulus. Typecheck, lint, tes unit, dan build Webpack lulus. Dua ekspektasi P15b diselaraskan dengan P22: SPV ditolak ketika mencentang dan persetujuan contoh menyatakan Bukan pengganti.

## Tahap 2 — Layar

- Dari proyek Supabase lokal baru pada port jalur 1, seluruh migrasi diterapkan kembali. Seluruh 1.814 asersi SQL di 46 berkas kembali lulus.
- Skenario P22 memakai data respons fiktif agar kondisi tiap panel dapat dipilih. P15b dan P21a menguji pengingat, penandatanganan, serta alur lama pada database lokal. Akses melalui login uji lokal.
- Typecheck, lint, unit dan build Webpack lulus. Regresi Chromium 360/1280 menghasilkan 70 lulus. Dua cek Absen sempat membaca build dengan alamat saat mengharapkan alamat kosong. Ulangan dengan konfigurasi yang cocok lulus di ketiga proyek. Putaran akhir alur inti P22, P15b, P21a dan Absen beralamat lulus 15/15 di Chromium 360, Chromium 1280, dan WebKit 360.
- Bukti perbandingan dibuat untuk 20 keadaan **Berubah**. Tampilan aplikasi memakai kerangka, warna tema dan komponen aplikasi yang ada. Tinjauan ulang mencakup isi yang terpotong, letak tombol, status, dan keadaan yang ditunjukkan pada setiap tangkapan.

### Tangkapan banding

| Layar mockup | HP 360 | Laptop 1280 |
| --- | --- | --- |
| a-kartu | [HP](qa-screenshot/p22/banding-a-kartu-360.png) | [Laptop](qa-screenshot/p22/banding-a-kartu-1280.png) |
| a-kartu-onb | [HP](qa-screenshot/p22/banding-a-kartu-onb-360.png) | [Laptop](qa-screenshot/p22/banding-a-kartu-onb-1280.png) |
| a-kartu-ganti | [HP](qa-screenshot/p22/banding-a-kartu-ganti-360.png) | [Laptop](qa-screenshot/p22/banding-a-kartu-ganti-1280.png) |
| a-kartu-ganti-nol | [HP](qa-screenshot/p22/banding-a-kartu-ganti-nol-360.png) | [Laptop](qa-screenshot/p22/banding-a-kartu-ganti-nol-1280.png) |
| a-setuju | [HP](qa-screenshot/p22/banding-a-setuju-360.png) | [Laptop](qa-screenshot/p22/banding-a-setuju-1280.png) |
| a-tidakperlu | [HP](qa-screenshot/p22/banding-a-tidakperlu-360.png) | [Laptop](qa-screenshot/p22/banding-a-tidakperlu-1280.png) |
| a-detail | [HP](qa-screenshot/p22/banding-a-detail-360.png) | [Laptop](qa-screenshot/p22/banding-a-detail-1280.png) |
| a-detail-sop | [HP](qa-screenshot/p22/banding-a-detail-sop-360.png) | [Laptop](qa-screenshot/p22/banding-a-detail-sop-1280.png) |
| a-centang | [HP](qa-screenshot/p22/banding-a-centang-360.png) | [Laptop](qa-screenshot/p22/banding-a-centang-1280.png) |
| a-selesai | [HP](qa-screenshot/p22/banding-a-selesai-360.png) | [Laptop](qa-screenshot/p22/banding-a-selesai-1280.png) |
| a-selesai-buka | [HP](qa-screenshot/p22/banding-a-selesai-buka-360.png) | [Laptop](qa-screenshot/p22/banding-a-selesai-buka-1280.png) |
| a-batal | [HP](qa-screenshot/p22/banding-a-batal-360.png) | [Laptop](qa-screenshot/p22/banding-a-batal-1280.png) |
| b-beranda | [HP](qa-screenshot/p22/banding-b-beranda-360.png) | [Laptop](qa-screenshot/p22/banding-b-beranda-1280.png) |
| b-spk | [HP](qa-screenshot/p22/banding-b-spk-360.png) | [Laptop](qa-screenshot/p22/banding-b-spk-1280.png) |
| b-selesai | [HP](qa-screenshot/p22/banding-b-selesai-360.png) | [Laptop](qa-screenshot/p22/banding-b-selesai-1280.png) |
| c-bcbuat | [HP](qa-screenshot/p22/banding-c-bcbuat-360.png) | [Laptop](qa-screenshot/p22/banding-c-bcbuat-1280.png) |
| c-dok | [HP](qa-screenshot/p22/banding-c-dok-360.png) | [Laptop](qa-screenshot/p22/banding-c-dok-1280.png) |
| c-atur | [HP](qa-screenshot/p22/banding-c-atur-360.png) | [Laptop](qa-screenshot/p22/banding-c-atur-1280.png) |
| c-atur-berubah | [HP](qa-screenshot/p22/banding-c-atur-berubah-360.png) | [Laptop](qa-screenshot/p22/banding-c-atur-berubah-1280.png) |
| d-panduan | [HP](qa-screenshot/p22/banding-d-panduan-360.png) | [Laptop](qa-screenshot/p22/banding-d-panduan-1280.png) |

Mode gelap detail selesai terbuka [HP](qa-screenshot/p22/banding-a-selesai-buka-360-gelap.png) dan [laptop](qa-screenshot/p22/banding-a-selesai-buka-1280-gelap.png).

Google Drive sungguhan, login Google sungguhan, iPhone fisik, dan Staging belum diperiksa.


## Revisi setelah tinjauan PM

- **Drive** — SQL membuktikan sinkron belum berjalan dan mode contoh menghasilkan null, URL folder mengikuti catatan sinkron sungguhan, filter tetap membawa URL, dan RPC hanya bisa ditulis layanan server. Browser memeriksa tombol tersembunyi tanpa URL dan tujuan tombol dengan tautan fixture. Uji Edge dengan jaringan tiruan membuktikan mode contoh mengirim folder null setelah semua dokumen.
- **SPK Head Office** — SQL membandingkan respons Owner, Manager, dan HRD dengan salinan yang dibaca karyawan. Crew, SPV, Wakil SPV, Inventory, Finance, Purchasing, Logistik, akun baru, dan anonim ditolak. Browser membuka pratinjau dari langkah 4.
- **Progres** — SQL memeriksa 7/7 untuk ketiga peran pengelola, null untuk karyawan tanpa langkah, dan 6/7 setelah batal. Browser memeriksa status 7/7 dalam daftar dan kartu selesai tanpa bilah progres.
- **Dialog dan tangkapan** — Teks bantuan memakai daftar kandidat dari outlet yang sama. Tangkapan Beranda selesai menunggu judul siap. Tangkapan kartu selesai menggulir ke kartu paling bawah. Mockup meringkas bagian Data diri dan Rekening, sedangkan aplikasi mempertahankan form dan data yang tersedia di detail.
- **Hasil lokal** — Reset jalur 1 menerapkan migrasi sampai `20261209001300`. Seluruh 1.841 asersi SQL di 46 berkas, typecheck, lint, unit, dan build Webpack lulus. Regresi HRD dan akses awal mencatat 95 lulus, 12 dilewati sesuai proyek atau setelan, dan 4 kegagalan dari nama ganda di dialog serta nama aksesibel tab. Sesudah perbaikan, putaran akhir yang mencakup semua kasus gagal dan layar P22 lulus 15/15 di tiga proyek. Tangkapan di tabel diperbarui pada hasil build revisi.
