# DEV P108 · Tes lokal di jalur standar

Dasar aplikasi `bbb6c211`. `pnpm test` di root tetap menjalankan tiga paket lewat Turbo, lalu menjalankan sembilan berkas secara eksplisit dengan `node --test`. Operator `&&` meneruskan kegagalan Turbo ke pemanggil. Jika Turbo lulus, kode keluar Node menjadi hasil perintah. Tahap Node berjalan setiap kali dipanggil, sehingga perubahan sumber dari paket lain tetap diperiksa walaupun hasil Turbo diambil dari cache.

Pemeriksaan mencakup skrip root, web, db, penemuan tes Vitest dan impor suite coverage domain, perintah khusus CI, serta pemilih tes Playwright. Kesembilan berkas hanya mendaftarkan kasus saat dipanggil oleh Node. Tidak ada pemanggilan langsung atau impor tidak langsung yang menjalankan berkas kandidat tersebut pada jalur lama. Pemakaian fungsi yang sama dalam pengujian lain tidak berarti kasus di berkas kandidat ikut dijalankan. Contohnya, tes database penjadwal memakai fungsi pemilih port dan persiapan image. Tes unit keduanya memakai data dan panggilan tiruan. Coverage domain mencakup sejumlah fungsi produksi yang juga dipakai P8b, tetapi tidak mengimpor fixture atau tes P8b.

Di contoh Beranda CK `/gaya/b/`, satu impor default React dihapus dari `area-graph.tsx`. Web memakai `react-jsx`. Perbandingan JavaScript hasil kompilasi menunjukkan satu baris impor sebagai satu-satunya selisih. Struktur grafik, data, dan opsi grafik sama. QA membandingkan grafik pada 360 px dan 1280 px.

Aturan CI dan Playwright tidak diedit. Pemilih CI yang sudah ada memperlakukan perubahan `package.json` root sebagai perubahan bersama, sehingga pemeriksaan database dan browser di CI tetap mengikuti aturan semula. Bukti uji lokal dirinci di [QA P108](QA-P108.md).

## Sisa untuk PM

Jalankan CI cabang dan tinjauan independen untuk perubahan di `apps/web`. Dua kasus stok yang sudah dilewati tetap berada di luar P108.
