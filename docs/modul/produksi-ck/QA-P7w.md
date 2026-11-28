# P7w · Stabilitas alur Detail Stok di WebKit

## Temuan

- Pada percobaan pertama CI, WebKit 360 gagal saat mencari tautan Opname di tabel **Stok Setelah** setelah kembali dari Faktur. Pemeriksaan atribut tautan berakhir setelah 5 detik. Log tidak mencatat durasi permintaan atau keadaan layar saat gagal. [GitHub Actions, percobaan pertama](https://github.com/iebtek/ssn-platform/actions/runs/46089328267/attempts/1)
- Saat kembali, Detail Stok meminta ulang kartu stok barang dan membaca data dokumen untuk membuat tautan. Daftar dan katalog boleh memakai cache P6k. Permintaan rincian Detail Stok sendiri tidak memakai kunci cache. Tabel **Pergerakan Stok** baru dirender setelah data itu siap.
- Tiga pengulangan lokal dengan tes lama lulus. Pada percobaan terkontrol, menahan satu respons kartu stok setelah kembali dari Faktur selama 5,5 detik menghasilkan kegagalan yang sama. Saat gagal, layar sudah di **Detail Stok** dan masih menampilkan **Memuat dokumen…**. Tes baru lulus dengan penundaan yang sama. Tabel siap sekitar 5,8 detik pada percobaan terkontrol itu. Tanpa penundaan pada dua navigasi berikutnya di percobaan yang sama, tabel siap dalam 356 ms dari Opname dan 314 ms dari Terbuang.

## Perubahan tes

Sebelum menekan **Kembali ke Detail Stok**, tes mulai menunggu respons kartu stok khusus barang uji. Setelah respons berhasil, tes memastikan alamat tujuan dan judul **Pergerakan Stok** sudah muncul. Pemeriksaan tautan dan alur Faktur, Opname, serta Terbuang tetap dijalankan. Penundaan buatan hanya dipakai untuk diagnosis. Batas waktu global dan konfigurasi retries tetap.

## Verifikasi lokal

- Typecheck, lint, tes unit, dan build lulus.
- Chromium 360 lulus lewat `pnpm test:e2e:cepat tests/alur-stok.spec.ts --retries=0`.
- WebKit 360 lulus 5 dari 5 lewat `SSN_JALUR=3 pnpm jalur test tests/alur-stok.spec.ts --project=webkit-360 --repeat-each=5 --retries=0`.

Log CI tidak cukup untuk menetapkan penyebab lambatnya pemuatan pada percobaan tersebut. Kondisi tabel kosong atau basi yang bertahan lama belum terulang di jalur 3 tanpa penundaan buatan. WebKit diuji lewat Playwright pada laptop. Safari di iPhone dan CI setelah perubahan belum diuji dalam tugas ini.
