# DEV P68 · Panel web Runner CI

Panel baca saja untuk GitHub, tiga agent, dan papan tugas. Tampilan memakai HTML, CSS, dan pola interaksi dari [mockup Runner CI yang disetujui](../../brief/referensi-papan-tugas/runner-ci/mockup-disetujui.html).

## Jalankan panel

Dari akar repo, jalankan perintah ini lalu buka alamat yang dicetak di browser laptop.

```sh
bash docs/brief/referensi-papan-tugas/web-runner-ci.sh mulai
bash docs/brief/referensi-papan-tugas/web-runner-ci.sh status
bash docs/brief/referensi-papan-tugas/web-runner-ci.sh berhenti
```

Alamat bawaan `http://127.0.0.1:6868` berada di luar port jalur lokal. Tambahkan `--port 6869` pada perintah mulai bila port bawaan sedang dipakai. Tambahkan `--contoh` untuk menguji data mockup. Untuk mengganti mode saat panel sudah berjalan, hentikan lalu mulai lagi. Papan terminal menampilkan satu baris alamat selama server bisa dihubungi. Lebar 360 px adalah tata letak untuk layar sempit pada alamat lokal yang sama.

## Data dan pembaruan

- Server memakai Python standar. Mode normal membaca remote Git dan menggunakan `gh run list` serta API job. Slot diisi sesuai urutan mulai ke lajur kosong pertama. Riwayat menghitung percobaan ulang dan memotong garis waktu ke jendela 24 jam. Antrean memakai waktu pembuatan job jika tersedia. Waktu pembuatan run menjadi perkiraan bila GitHub hanya menyediakan waktu mulai job. [Panduan GitHub CLI](https://cli.github.com/manual/gh_run_list) · [API job GitHub](https://docs.github.com/en/rest/actions/workflow-jobs)
- Hasil GitHub dibagi dalam cache 45 detik. Saat mengisi cache, server membaca hingga empat daftar job secara paralel dan memakai ulang daftar dari run yang sudah selesai. Browser meminta satu JSON tiap 30 detik saat tab terlihat. Galat login atau batas API memakai pesan tetap dan mempertahankan data GitHub terakhir beserta jam pembaruannya.
- Daftar tugas dibaca dari `papan.json`. Panel membaca peran, kode tugas, serta status persetujuan dan bukti Git/CI untuk Menunggu Owner. Status dan progres agent berasal dari `agents.json`, proses dengan sesi terdaftar, progres, dan indikator bertanya dari laporan terbaru. Jam WIB tampil saat pembaruan agent diketuk. Progres berumur lebih dari 30 menit bertanda Basi saat agent berhenti bekerja.
- JSON hanya menyertakan kolom untuk layar. Isi laporan, identitas aktor, dan nama runner dilepas saat membaca data. Teks yang diteruskan melewati penyamaran pola kontak dan kredensial. Teks bebas di sumber PM tetap mengikuti aturan repo soal data pribadi.

## Pengukuran di laptop

Chrome membuka mode normal pada 360 dan 1280 px dengan 132 job. Muat awal mengambil 13,8 detik. Pembacaan berikutnya dari cache mengambil 0,16 detik. Dari 70 sampel `ps` selang 200 ms saat memuat, proses Python mencapai 10,8% CPU dan 28,5 MiB RAM. Setelah muat, tiga pengukuran masing-masing menunjukkan 0,0% CPU dan 26,8 MiB RAM pada mode normal, serta 0,0% CPU dan 19,9 MiB pada mode contoh. Angka ini mengukur proses Python panel.

## Sisa untuk PM

Sesudah gabung, salin `web-runner-ci.py`, `web-runner-ci.sh`, dan `papan-tugas.py` ke `../alat-pm/`. Salin `runner-ci/panel.html`, `runner-ci/panel.js`, dan `runner-ci/contoh.json` dengan struktur folder yang sama. Jalankan `bash ../alat-pm/web-runner-ci.sh mulai` lalu cek alamat di papan terminal.
