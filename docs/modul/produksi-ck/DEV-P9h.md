# DEV P9h · Mengulang pengukuran menu CK

Dari akar repo, pakai Node dan pnpm sesuai versi proyek, Docker, dan Chromium Playwright. Jalankan sendiri di **jalur 3**, tanpa tes lain pada saat yang sama. Skrip `siapkan` mereset **seluruh database lokal jalur 3**, menerapkan migrasi, menyalakan Storage untuk foto Stok Terbuang, dan menjalankan build statis. Ekspor URL aplikasi lama sesuai konfigurasi build lokal bila diperlukan.

```sh
export SSN_JALUR=3
node scripts/ukur/jalur-p9h.mjs siapkan
node scripts/ukur/jalur-p9h.mjs ukur --seed > /tmp/p9h-hasil.jsonl
pnpm exec supabase stop --project-id ssn-ck-jalur-3
```

`--seed` memakai fixture fiktif P6k dan memeriksa jumlahnya sebelum pengukuran. Pengukuran simpan menambah data, jadi reset dan isi ulang sebelum mengulang putaran lengkap. Untuk diagnosis di database uji yang sudah diisi, pilih `--layar-saja`, `--simpan-saja`, atau `--menu=<slug>` seperti `--menu=stok-terbuang`. Skrip menutup browser dan server statis port 4231 saat selesai atau saat ada kegagalan.

Output terdiri dari satu objek JSON per baris, dengan jumlah isi fixture, median per menu, dan tiga sampel mentah tiap tindakan. Jejak tiap sampel memuat waktu mulai dan selesai permintaan lokal relatif terhadap tindakan, serta nama dan ukuran gzip chunk JS yang diminta sampai isi tampil. Penanda isi chunk membantu mengenali paket atau layar dari hasil build. Satu chunk dapat berisi beberapa modul. URL permintaan dicatat tanpa query, dan header serta isi permintaan tidak ditulis.

Daftar menu dibaca dari definisi sidebar aplikasi. Pengukuran mengadaptasi [skrip P6k](../../../scripts/ck/ukur-kecepatan.mjs), memakai langkah simpan final yang sama untuk empat transaksi, dan menambah simpan master melalui form. Benchmark tersedia sebagai skrip terpisah dari tes aplikasi.
