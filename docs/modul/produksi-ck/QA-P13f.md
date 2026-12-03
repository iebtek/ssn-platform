# QA P13f — Kartu ringkas

Pengujian memakai Supabase lokal jalur 2. Tidak ada perubahan SQL.

Putaran akhir `p13f-kartu-tanpa-geser`, `p13b-opname`, `memuat-ck`, dan `p8b-produksi` di Chromium 360, Chromium 1280, dan WebKit 360 menghasilkan **70 lulus, 5 dilewati sesuai konfigurasi, 0 gagal**. P8b terang dan gelap di WebKit lulus pada putaran ini.

| Kriteria | Hasil |
| --- | --- |
| Ketiga kartu terbuka dan tertutup | Respons kartu ditahan ketika tabel sudah terlihat. Setelah enam baris datang, posisi atas tabel bergeser maksimal 2 px. |
| Judul dan kerangka dapat dikenali | Judul tampil, `aria-busy` aktif selama respons ditahan, dan status lipat mengikuti pilihan perangkat. Untuk Stok Opname, tes juga menahan respons daftar dokumen dan memeriksa kerangka sebelum melepasnya. |
| Isi lama tampil selama pembaruan | Lolos pada tiga proyek. Saat respons kedua ditahan, ringkasan Log tetap terlihat setelah menekan Segarkan atau kembali dari formulir. |
| Kontras warna | Axe lulus pada ketiga kartu tertutup setelah data tiba di tiga proyek. |
| Galat dan pemulihan | P13b dan memuat-ck memeriksa bahwa galat daftar Stok Opname menghasilkan satu kotak, Coba lagi memulihkan daftar dan jadwal, dan kartu tidak tampil di Stok Terbuang. |
| Typecheck, lint, tes unit, build | Lolos. |
| Regresi awal P13a–e, P8b, dan memuat-ck | Sebelum perubahan guard Stok Opname, 85 lulus, 16 dilewati sesuai konfigurasi, dan 1 gagal. P8b gelap WebKit gagal pada filter daftar Rencana Produksi (baris 716). Snapshot masih menunjukkan nilai pencarian sebelumnya setelah langkah pengisian. Kasus tersebut lulus saat diulang sendiri dan pada putaran akhir. |

Tangkapan ketiga kartu tertutup saat menunggu dan sesudah data tiba tersedia di [qa-screenshot/p13f](qa-screenshot/p13f/). Tangkapan diambil di Chromium 360 dan 1280 dengan tema terang.

Pengukuran pergeseran memakai enam baris tanpa bagian tambahan di luar area gulir. Variasi jumlah baris, keterangan lama, dan isi bersyarat lain belum diukur. Perangkat iPhone fisik dan pratinjau Cloudflare belum diuji.

## Regresi perbaikan CI gabungan

P13b, P13f, dan P8g1 di Chromium 360, Chromium 1280, dan WebKit 360 menghasilkan 54 lulus dan 3 tes tangkapan opsional dilewati. Typecheck, lint, unit, dan build lulus. Dua alur jadwal Opname dan cek ikon Log dilanjutkan dengan lima putaran WebKit 360. Kelima belas tes lulus.

Log CI `47054895934` menunjukkan P8g1 gagal menemukan baris uji berstatus Selesai di tabel Log pada baris 85. Pencarian sudah dibatasi ke nomor dokumen uji di dalam tabel. Kegagalan belum terulang dan kaitannya dengan kerangka belum terbukti. P8g1 tetap memakai asersi semula.
