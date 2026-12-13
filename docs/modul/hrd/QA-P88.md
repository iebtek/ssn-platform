# QA-P88 · Revisi uji Alur 3

## Hasil per BUG

Judul commit per butir tercatat di [DEV-P88](DEV-P88.md).

| BUG | Status | Bukti |
|---|---|---|
| BUG-38 | Lulus lokal pada cakupan uji | P48 menguji Owner dan HRD lewat RPC, Manager/Crew ditolak, perubahan bukti, periode terkunci, alasan, pengiriman ulang, serta jejak akun asli dan peran pelaku. `p88-foto.spec.ts` menguji putusan tunggal dan massal Owner, Batal, alasan kosong, klik ganda, baris terkunci, serta label Owner di rincian. |
| BUG-39 | Lulus lokal pada cakupan uji | Owner memilih 1 A dan 2 A. P48/P52 memeriksa payload aktif dan nilai lama. P54/P55 serta unit domain menguji nilai atribut nonnol dan enam kejadian, kombinasi denda Telat, TF 1 beku, Banding TF 2 satu kali dan arsip tertutup. P58 menguji versi dan lonceng lokal untuk perubahan atribut saja dan perubahan sah bersamaan. Uji peningkatan membandingkan data yang tersimpan sebelum dan sesudah migrasi. |
| BUG-40 | Lulus lokal | `p88-status-foto.spec.ts` membandingkan ikon dan warna filter dengan baris untuk Menunggu HRD, Selesai · OK, Ditolak dan Perlu dicek. |
| BUG-41 | Sebagian | P56 lulus 99 pemeriksaan SQL. UI Owner menjalankan Konfirmasi alpa dan Batalkan alpa dengan alasan wajib. Manager dan Finance tidak melihat koreksi alpa dan ditolak server. P56 juga memeriksa status, periode aktif, batas pembayaran dan jejak pelaku. Putusan hari Rekap, putusan dan isi pulang Freelance, serta simpan Tunjangan/Penyesuaian masih memakai akses lama. |
| BUG-42 | Lulus lokal pada cakupan uji | `p88-ringkasan-absen.spec.ts` memeriksa Hadir 2, tepat waktu 1, Telat 1 kali dan 10 menit, Alpa/Izin/Sakit masing-masing 1, Total jam 15 j 50 m, dan Libur di tabel. Angka bulan tetap setelah pindah tab. Kasus 30 hari Libur pada BUG-44 memeriksa tampilan saat Hadir nol. |
| BUG-43 | Lulus lokal | `p88-bulan-rekap.spec.ts` memeriksa Januari 2024, 12 tombol 3×4, bulan masa depan nonaktif, pergantian Desember 2026 ke Januari 2027 WIB, URL YYYY-MM-01 lama dan navigasi kembali. Regresi P48 membuka rincian bulan terpilih dan kembali ke daftar. |
| BUG-44 | Lulus untuk kasus terukur, cakupan parsial | 27 pengujian pada tiga profil mencakup daftar panjang, kedua tab Rekap, rincian bulan penuh, tujuh daftar CK dan Finance. Cakupan lain mengikuti inventaris di DEV. |

## Paket uji lokal

- `pnpm typecheck`, `pnpm lint`, `pnpm test` dan `pnpm build` lulus. Build browser lokal dengan webpack juga lulus. Unit dan skrip tes paket lulus 831 pemeriksaan dengan dua skip. Lint mencatat tiga peringatan lama tanpa error.
- Instalasi bersih Supabase tanpa seed lulus. Uji peningkatan dari 20261221008601 menerapkan tiga migrasi P88 dan membandingkan empat data sintetis lama. Jejak atribut, TF 1 beku, isi slip, dan arsip tertutup tetap identik pada kolom asal.
- Tes SQL gabungan dari database bersih lulus 3.424 pemeriksaan dalam 89 berkas. Eksekusi sebelumnya pada basis data yang sudah dipakai browser gagal di empat berkas P15 yang mengharapkan kondisi awal.
- Paket browser gabungan terakhir lulus 139 tes. Dua tes khusus Chromium dilewati di WebKit. Profil mencakup Chromium 360, Chromium 1280, WebKit 360, serta regresi P47, P48, P52, P56, P58, P84, P86 dan keseragaman daftar CK. Putaran pertama gagal sekali pada pengukuran posisi kontrol Jadwal P86 di Chromium laptop. Tes itu lulus dua kali saat diulang terpisah dan lulus pada paket terakhir.

## Regresi BUG-43 · Januari lintas tahun

Jam browser dikunci di Desember 2026 WIB. Sebelum perbaikan, dua tes Chromium 360 gagal. Pilihan Januari 2025 sudah menulis `?bulan=2025-01`, tetapi label tetap Desember 2026. Membuka `?bulan=2024-01` langsung juga menampilkan Desember 2026. Tes Januari 2027 lulus saat Januari 2027 merupakan bulan berjalan.

Sesudah perbaikan, pemilih menerima Januari 2024 dan Januari 2025. Navigasi mundur, maju, dan tautan **Kembali ke Rekap absen** memulihkan bulan yang tepat. Browser membuka kedua format URL untuk masing-masing Januari, mengirim tanggal pertama melalui RPC lokal, dan menerima status HTTP 200. Desember 2023, hari selain 01 pada format panjang, serta bulan mendatang kembali ke bulan berjalan. Pemilih menonaktifkan tombol ke tahun sebelum 2024.

[Tangkapan 360 px](qa-screenshot/p88/rekap-januari-360-terang.png) · [Tangkapan 1280 px](qa-screenshot/p88/rekap-januari-1280-terang.png)

## Bukti ukur BUG-44

Playwright mengukur tombol pertama, sebelumnya, selanjutnya, terakhir dan pemilih jumlah baris terhadap viewport serta setiap wadah yang bisa memotong. Pada versi sebelum perbaikan, lima kontrol Rekap dengan 26 baris berada sepenuhnya di bawah viewport 1280×720, dengan selisih 59 px sebelum klik. Setelah perbaikan, masing-masing dari 117 pengukuran di bawah menghasilkan lima kontrol utuh, potongan 0 px, dan jarak bawah 16 px. Ketiga profil memakai 360×800 atau 1280×720.

| Layar | Peran sintetis | Isi dan tahap yang diukur |
|---|---|---|
| Rekap per orang | Manager | 25 tanpa pagination. 26 dan 117 saat buka dan sesudah gulir. Pada 117 baris juga ukuran 50, halaman 3 dan kembali ke halaman 1. |
| Rekap Perlu dicek | Manager | 25 tanpa pagination. 26 dan 117 saat tab dibuka. |
| Rincian Rekap harian | Manager | 30 tanggal sah pada November. Ukur sebelum dan sesudah gulir. Halaman akhir berisi 5 baris, halaman awal kembali 25 baris. |
| Supplier | Inventory | 26 saat buka, ujung gulir, dan halaman terakhir. Kembali ke halaman 1. |
| Inventori Stok | Inventory | 26 saat buka, ujung gulir, dan halaman terakhir. Kembali ke halaman 1. |
| Purchase Order | Inventory | 26 saat buka, ujung gulir, dan halaman terakhir. Kembali ke halaman 1. |
| Acuan Packing | Inventory | 26 saat buka, ujung gulir, dan halaman terakhir. Kembali ke halaman 1. |
| Acuan Produksi | Inventory | 26 saat buka, ujung gulir, dan halaman terakhir. Kembali ke halaman 1. |
| Rencana Produksi | Inventory | 26 saat buka, ujung gulir, dan halaman terakhir. Kembali ke halaman 1. |
| Log Produksi | Inventory | Fixture 26 baris tambahan saat buka, ujung gulir, dan halaman terakhir. Kembali ke halaman 1. |
| Pembayaran Supplier | Finance | 25 tanpa pagination. 26 dan 117 saat buka dan ujung gulir. Pada 117 baris juga ukuran 50, halaman 3 dan kembali ke halaman 1. Kolom pertama lengket dan pilihan per supplier berfungsi. |

Tes keseragaman daftar CK memeriksa posisi judul, cari, tabel, dan kaki pagination terhadap Supplier. Sebelum penyesuaian wadah daftar, Acuan Packing dan Log Produksi meleset 16 px dalam tes tersebut. Kedua profil Chromium lulus setelah perbaikan.

| Ukuran | Rekap terang/gelap | Rincian terang/gelap |
|---|---|---|
| 1280×720 | [Terang](qa-screenshot/p88/rekap-panjang-1280-terang.png) · [Gelap](qa-screenshot/p88/rekap-panjang-1280-gelap.png) | [Terang](qa-screenshot/p88/rincian-bulan-penuh-1280-terang.png) · [Gelap](qa-screenshot/p88/rincian-bulan-penuh-1280-gelap.png) |
| 360×800 | [Terang](qa-screenshot/p88/rekap-panjang-360-terang.png) · [Gelap](qa-screenshot/p88/rekap-panjang-360-gelap.png) | [Terang](qa-screenshot/p88/rincian-bulan-penuh-360-terang.png) · [Gelap](qa-screenshot/p88/rincian-bulan-penuh-360-gelap.png) |

## Belum terbukti

- Pemeriksa izin otomatis menolak perubahan tiga jalur akses Owner pada BUG-41. Uji tombol dan server untuk akses baru menunggu persetujuan eksplisit.
- Pengukuran batas tiap kontrol belum mencakup semua pemakai pada inventaris DEV, data ambang 25/26/117 di setiap layar, semua peran, serta seluruh dialog dan kartu terbuka. Pengukuran membutuhkan fixture lokal tiap kontrak data, termasuk Finance selain Pembayaran Supplier, tab historis, tabel sempit, pemilih karyawan, dan pratinjau bagi tunjangan. Cek keseragaman daftar CK menambah cakupan, dengan kriteria ukur yang berbeda.
- Jalur penjadwal, baca, simpan dan tutup slip ditelusuri di kode. Dampak versi dan lonceng diuji melalui fungsi database dan hitungan domain. Edge Function penjadwal lengkap belum dijalankan.
- Belum ada uji kamera, GPS, iPhone, Google atau akun nyata. Tes lokal memakai data sintetis. Pratinjau cabang dan CI berada di luar putaran uji lokal.
