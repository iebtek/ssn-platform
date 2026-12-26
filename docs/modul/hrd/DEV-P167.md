# DEV P167 · Absen pulang saat outlet tutup

Cabang `codex/p167`. Brief `docs/brief/P167-absen-pulang-outlet-tutup.md`.

- Saat outlet Tutup, pencatatan baru hanya menerima Pulang untuk subjek dengan shift terbuka di outlet yang sama. Pada Absenkan teman, shift pelaku juga harus masih terbuka saat kiriman dibuat.
- Pemeriksaan memakai tanggal WIB dari jam yang dipakai P46 untuk pencatatan. Untuk kiriman offline, server memakai jam HP yang dibatasi jam server dan jendela 72 jam. Pengumuman wajib tetap dapat menahan pengiriman. Dalam outlet Tutup, ID pulang yang sudah tercatat hanya mengembalikan hasil lama kepada akun pengirim dengan subjek, jenis, serta outlet yang sama.
- Pengecekan shift berjalan setelah kunci periode dan ID kiriman. Pelaku dan subjek dikunci menurut urutan tetap, lalu baris outlet dikunci untuk memeriksa statusnya. Hak eksekusi helper shift dicabut dari `PUBLIC`, `anon`, dan `authenticated`.
- Daftar Absenkan teman hanya menampilkan teman dengan shift terbuka di outlet Tutup. Kartu Jam kerja hari ini memakai pola `KartuJamKerja` dan `PesanInduk` yang sudah ada. Hasil pulang sendiri dipakai saat Crew memilih Kembali, walau server sudah menolak muat ulang Absen.
- Cabang layar tanpa data tetap merender antrean kiriman, termasuk tautan pengumuman wajib, saat RPC pemuatan Absen mengembalikan 403. Kiriman ulang ID lama mengembalikan hasil yang sudah tercatat bila akun, subjek, jenis, dan outlet cocok, termasuk jenis masuk setelah outlet Tutup. ID dengan salah satu identitas itu berbeda tetap ditolak dan tidak membuat baris baru.
- Sesuai keputusan Owner, implementasi kartu Tim hari ini, menu Freelance, dan shift freelance berada di luar perubahan ini.

Bukti dan batas pengujian dicatat di [QA-P167.md](QA-P167.md).
