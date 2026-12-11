# DEV P64 · Pemantau gabungan

Setelah cabang digabung, PM memasang `pantau_agent.py` dan `tunggu-tugas.sh`
dari `docs/brief/referensi-papan-tugas/` ke `alat-pm/`. Dari repo utama, jalankan
`bash ../alat-pm/tunggu-tugas.sh C#n` lewat `run_in_background`, dengan `C#n`
diganti agent yang dipantau. Jika beberapa agent diberikan, pemantau mengikuti
agent pertama yang mencapai status akhir, sesuai urutan pemeriksaan
`tunggu-agent`.

Untuk status SELESAI, pemantau mencocokkan commit lokal dengan ujung cabang di
origin dan memastikan ada push sejak patokan giliran. Run CI yang sudah ada
dipakai kembali. Jika CI merah, aturan penerusan yang sama berlaku, maksimal
dua kali untuk cabang itu. Saat perbaikan dipush, ringkasan memakai commit dan
laporan terbaru. Jika agent bertanya saat perbaikan, ringkasan menyertakan
pertanyaannya dan hasil CI merah.

Satu keluaran setelah CI berisi status agent, 1.500 karakter terakhir laporan,
dan hasil CI. Kode keluar `0` berarti CI sukses. Kode `2` mencakup CI merah,
galat, batas waktu, atau keadaan yang perlu ditangani PM. Untuk status akhir
sebelum CI, pemantau mencetak keluaran seperti `tunggu-agent` dan selesai.
Khusus LIMIT, pemantau mengikuti penantian kuota Magpie yang lama, hingga 6 jam
jika tersedia.

Fase agent dibatasi 90 menit. Fase CI dibatasi 120 menit sejak pemeriksaan
push, termasuk menunggu perbaikan dan CI berikutnya. Saat batas tercapai,
pemantau melaporkan keadaan terakhir. Galat dari pemicu CI langsung dilaporkan.

Pakai `tunggu-ci.sh` bila nomor run sudah diketahui dan hanya CI yang perlu
dipantau, misalnya CI `main` setelah gabung. Pakai `tunggu-agent.sh` bila hanya
status agent yang diperlukan.
