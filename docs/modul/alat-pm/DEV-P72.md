# DEV P72 · Panel Runner CI

Tampilan mengikuti mockup v4 untuk kepala halaman, kartu agent, antrean, dan tabel Tugas. Teks panduan antre memakai “angka pertama” dan “angka kedua” sesuai konfirmasi PM. Panel berjalan di `127.0.0.1` dan tetap baca saja. Tidak ada paket tambahan.

- Web memakai waktu ubah `/tmp/ssn-pantau/pm-cek.txt` untuk jam dan umur checkpoint dalam WIB. Terminal mempertahankan sumber jam dan ambang warna yang sudah dipakai.
- Web memakai perhitungan tahap terminal untuk Agent sampai Produksi. Bukti tes CI cabang dicocokkan dengan commit cabang. Bukti uji browser untuk Main diperiksa pada percobaan run yang sesuai. Model dan tingkat berpikir berasal dari `agents.json`, dengan High sebagai nilai bawaan sesi lama.
- Web dan terminal memakai waktu mulai giliran sebagai batas umur berkas progres. Web menampilkan “Menunggu progres baru” pada agent yang sedang bekerja sampai ada pembaruan. Penanda hasil pertanyaan mendukung uraian di baris yang sama.
- Modul diambil dari item `papan.json`. Epic mengikuti pemetaan daftar anggota pada bagian `epic`. Nomor antre diambil dari urutan prioritas, lalu waktu mulai antre, dan dipakai oleh kartu Antrean maupun tab Tugas.

## Pemasangan oleh PM setelah gabung

Dari akar repo utama setelah `main` memuat P72, salin skrip dan aset berikut bersama-sama.

```sh
sumber=docs/brief/referensi-papan-tugas
cp "$sumber"/{pantau_agent.py,pantau-codex.py,web-runner-ci.py} ../alat-pm/
cp "$sumber"/runner-ci/{panel.html,panel.js,contoh.json} ../alat-pm/runner-ci/
```

Buka ulang panel terminal. Untuk panel web, jalankan `bash ../alat-pm/web-runner-ci.sh berhenti` lalu `bash ../alat-pm/web-runner-ci.sh mulai`. Buka alamat yang tercetak. Untuk memeriksa tampilan dengan data fiktif, jalankan `python3 docs/brief/referensi-papan-tugas/web-runner-ci.py serve --contoh --port 6872`.

## Sisa untuk PM

Pasang ketiga skrip dan ketiga aset setelah gabung, lalu cek panel lokal dengan data yang dipakai Orchestrator.
