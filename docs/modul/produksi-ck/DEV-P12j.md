# DEV P12j — Stabilitas tes Acuan di WebKit 360

## Temuan

- Pada [CI 46866097355](https://github.com/iebtek/ssn-platform/actions/runs/46866097355) percobaan workflow pertama, tes gabungan mencapai batas 120 detik saat locator masih menunggu tombol Ubah. Percobaan Playwright pertama berhenti di Packing, retry di Produksi. Log tidak menyatakan tombol sudah ditemukan atau sempat diklik. API artefak untuk run tersebut mengembalikan daftar kosong.
- Pada [CI P12f](https://github.com/iebtek/ssn-platform/actions/runs/46834840146), tes Owner berhenti saat menunggu isian Takaran bahan setelah membuka draf. Tes akses berhenti saat menunggu modal yang dihitung dari bahan. Detail mengambil resep tersimpan dan memakai katalog untuk menampilkan nama bahan serta modalnya.
- Di WebKit lokal, menahan respons rincian Packing membuktikan bahwa Cari sudah bisa diisi ketika tabel masih `aria-busy` dan tombol Ubah belum ada. Pada database uji saat itu, daftar memulai 241 permintaan rincian sebelum baris muncul. Begitu respons dilepas, baris dan tombol tampil. Dua baseline lokal lulus, sehingga timeout CI belum berhasil direproduksi dan pemicu spesifik di runner belum terkonfirmasi.

## Perubahan

- Alur Owner dan akses per peran menunggu tabel siap sebelum mencari. Pencarian memakai peristiwa tombol untuk input terkontrol, memeriksa nilainya, lalu menunggu baris sasaran dan tombol di dalam baris itu sebelum klik. Setelah membuka resep untuk diedit, tes menunggu baris bahan dengan nama yang benar sebelum memeriksa takaran atau modal.
- Manager dan Inventory sekarang masing-masing punya satu skenario browser dengan fixture sendiri. Penolakan RPC untuk akun luar CK tetap diperiksa terpisah. Cek hak Simpan, Aktifkan, Hapus, modal, dan alur Owner tetap sama.
- Kode aplikasi, batas waktu, dan konfigurasi retry tetap sama. Uji diagnostik menggunakan respons nyata yang ditahan sementara dan berkas bantu sudah dibuang.

## Bukti lokal

Durasi skenario dalam detik, dari reporter Playwright. Supabase jalur 1, WebKit 360, satu worker, tanpa pengulangan otomatis saat gagal. Dua putaran baseline lulus 6/6. Versi akhir lulus **5 putaran berturut-turut, 25/25 skenario**.

| Skenario | Sebelum | Sesudah, putaran 1–5 |
| --- | --- | --- |
| Owner, simpan dan buka kembali Acuan | 8,87 / 7,96 | 9,63 / 8,79 / 9,17 / 8,42 / 10,14 |
| Impor Excel | 2,26 / 2,31 | 2,30 / 3,19 / 2,83 / 2,66 / 3,28 |
| Akses gabungan | 5,25 / 5,22 | Dipisah di bawah |
| Manager | — | 2,97 / 3,06 / 3,03 / 3,61 / 2,97 |
| Inventory | — | 2,95 / 3,79 / 3,07 / 3,23 / 2,96 |
| Akun luar CK | — | 0,15 / 0,18 / 0,13 / 0,18 / 0,16 |

Skenario akses terpanjang setelah dipisah 3,79 detik. Total durasi seluruh cek akses bertambah karena Manager dan Inventory membuat fixture masing-masing. Waktu jalankan suite dari reporter, termasuk overhead browser, 35,5 detik untuk dua putaran baseline dan 97,4 detik untuk lima putaran akhir.

Typecheck, lint, unit, dan build lulus. Regresi Chromium 360 untuk spec yang sama lulus 5/5.
