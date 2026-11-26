# QA P6a — cadangan dan uji pulih

Uji ulang lokal pada 26 November 2026 memakai Supabase CLI lokal, folder sebagai pengganti bucket, kunci age sementara, serta container PostgreSQL 17 kosong. ID salinan uji terakhir adalah `20261126T014908Z-d8f86cc191c8`.

| Kriteria brief | Hasil dan bukti |
|---|---|
| Salin sampai pulih di laptop dan runner | Lolos. Skrip yang sama menyalin, mengenkripsi, mengunggah, mengunduh, membuka dan memulihkan arsip. Daftar serta jumlah baris 28 tabel cocok. [Bukti workflow C#3](https://github.com/iebtek/ssn-platform/actions/runs/45736196542) |
| Tiga kegagalan disengaja | Lolos. Kunci salah gagal saat dekripsi. Perubahan satu byte gagal saat pemeriksaan checksum. Penghapusan satu baris gagal saat pencocokan. Penguji mensyaratkan kode keluar gagal dan pesan yang sesuai untuk masing-masing kasus. |
| Data login dan kendali akses | Lolos. Satu pengguna dan satu identitas Auth pulih. Tabel bisnis berisi dua baris. Kebijakan keamanan baris aktif dan peran pembaca memperoleh izin baca. |
| Retensi dan pengaturan Owner | Lolos dalam simulasi. Satu objek lebih tua dari 31 hari membuat perintah gagal. Nama secret, pemegang kunci, pengaturan token dan aturan hapus 30 hari tercantum di [panduan pengaturan](DEV-cadangan.md). |
| Kesimpulan proyek tertidur | Lolos untuk kajian. Sumber Supabase, pemeriksaan baca harian dan batas kesimpulannya ada di [DEV-cadangan](DEV-cadangan.md). |
| Batas berkas | Lolos. Selisih cabang terhadap main hanya memuat dua workflow baru, skrip di scripts/cadangan dan tiga dokumen platform yang diizinkan. |
| Panduan pemulihan | [Panduan Owner dan PM](PULIH.md) mencakup pemilihan arsip, kunci, penyiapan project baru, impor dan cek login. Simulasi impor menolak tujuan terisi dan berhasil mencocokkan 28 tabel pada tujuan yang sudah disiapkan. Keterbacaan oleh Owner menunggu percobaan langsung. |
| CI dan perubahan layar | Pemeriksaan tipe, lint, tes dan build lulus lokal. Build ulang terakhir memakai cache hasil build bersih. [CI proyek](https://github.com/iebtek/ssn-platform/actions/runs/45736196681) juga menguji aplikasi. Lingkup P6a tidak mengubah layar sehingga tidak memerlukan pratinjau atau tangkapan layar baru. |

**Temuan yang diperbaiki.** Pemulihan awal terbentur skema public bawaan. Skrip kini melepas skema kosong pada database uji sebelum memulihkan. Di GitHub, klien Postgres 17 memerlukan repositori resmi dan uji pesan gagal perlu bebas peringatan Python. Bukti terbaru untuk setiap push tersedia di [riwayat cadangan cabang](https://github.com/iebtek/ssn-platform/actions/workflows/cadangan.yml?query=branch%3Acodex%2Fp6a) dan [riwayat CI cabang](https://github.com/iebtek/ssn-platform/actions/workflows/ci.yml?query=branch%3Acodex%2Fp6a).

**Belum terbukti di layanan asli.** Koneksi Session pooler Staging, izin token S3, unggah/unduh R2, penghapusan otomatis setelah 30 hari, eksekusi sesuai jadwal, penerimaan notifikasi kegagalan, dan status aktif proyek setelah sepekan. Pemulihan ke project Supabase terkelola baru serta login Google sesudahnya juga menunggu uji Owner dan PM. Setelah merge dan pengisian secret, jalankan cadangan manual lalu uji pulih manual dan periksa kedua ringkasannya sebelum memasukkan data asli.

**Revisi sakelar dan pemicu.** Uji di titik masuk skrip membuat proses cadangan gagal dengan enam nama secret yang kosong dan proses pulih gagal dengan lima nama. Pemeriksaan ini juga berjalan dalam job bukti pada push dan pull request yang menyentuh skrip atau salah satu workflow cadangan. Job operasional memerlukan sakelar aktif, cabang utama, serta pemicu manual atau jadwal. Saat sakelar belum aktif, job peringatan menampilkan pesan di GitHub Actions. Pengujian cloud setelah aktivasi tetap menjadi bagian uji Staging.

## P6b — pemilihan sumber Staging

| Pemeriksaan | Bukti |
|---|---|
| Prioritas dan spasi | Lolos lokal. Data contoh menguji Staging saja, kedua secret valid dengan alamat khusus terpilih, serta alamat khusus dengan spasi dan baris baru. |
| Format rusak | Lolos lokal. Enam kasus menguji skema, host, port, path, user, dan kata sandi kosong. Tiap kasus memeriksa alasan peringatan, saran untuk Owner, serta pemilihan Staging. |
| Koneksi gagal setelah format lolos | Lolos lokal. Simulasi kueri gagal menghentikan cadangan setelah satu percobaan. |
| Kerahasiaan | Tes membuat kata sandi sementara dan mencocokkan seluruh keluaran pemilihan sumber dengan pesan yang hanya memuat nama secret dan petunjuk format. |
| Lingkup dan CI | Perubahan terbatas pada workflow cadangan, skrip cadangan, dan dokumen platform terkait. Uji salin sampai pulih memakai data contoh dalam [CI cabang P6b](https://github.com/iebtek/ssn-platform/actions/workflows/ci.yml?query=branch%3Acodex%2Fp6b). |

Pemeriksaan tipe, lint, tes, dan build bersih lulus lokal.

Cadangan dan uji pulih dengan secret Staging asli menunggu PM setelah penggabungan. P6b tidak mengubah layar.

## P6b Tambahan 1 — diagnosis galat R2

| Pemeriksaan | Hasil dan bukti |
|---|---|
| Galat aman | Lolos lokal. Simulasi proses gagal memeriksa empat kode AWS, HTTP 403 dengan dan tanpa kode layanan, galat tak dikenal, serta galat psql, pg_dump dan age. Tes mencocokkan seluruh pesan dengan hasil yang diizinkan. Nilai sementara dari delapan variabel dan token yang menyerupai kode galat tidak terbit di pesan. |
| Konfigurasi runner | Kedua workflow mengatur checksum AWS ke `when_required`. Skrip pemasangan bersama mencatat versi CLI sebelum langkah yang menggunakan secret. Dasar pemilihan tercatat di [panduan cadangan](DEV-cadangan.md). |
| Alur salin dan pulih | Job bukti menjalankan pengujian diagnosis dan perjalanan cadangan terenkripsi dengan data contoh. [CI cabang Tambahan 1](https://github.com/iebtek/ssn-platform/actions/workflows/ci.yml?query=branch%3Acodex%2Fp6b-1) |

Unggah dan unduh lewat akun R2 Staging serta penyebab kegagalan sebelumnya menunggu uji manual PM setelah penggabungan. Perubahan hanya menyentuh proses cadangan dan pemulihan di belakang layar.
