# DEV P9e — Stabilitas Supplier dan cakupan domain

## Supplier

Percobaan pertama CI gagal di WebKit 360 pada cek baris Supplier setelah klik Simpan. Tes lama langsung mengisi Cari dan mulai menghitung batas lima detik untuk baris target. Saat simpan berhasil, layar kembali ke daftar dan memuat ulang data secara terpisah. Kolom Cari sudah tersedia selama tabel masih memuat. Log CI menunjukkan baris belum ditemukan, tanpa snapshot input atau durasi respons yang bisa memastikan pemicu spesifiknya. [Log CI percobaan pertama](https://github.com/iebtek/ssn-platform/actions/runs/46269520156/attempts/1)

Perbaikannya mengikuti pola P7u/P7w untuk menunggu data sesudah mutasi dan P8h3 untuk pencarian WebKit. Tes memasang penunggu respons sebelum klik Simpan, memeriksa bahwa respons daftar Supplier memuat nama uji dan kota terbaru saat ubah, lalu menunggu konfirmasi simpan dan tabel selesai memuat. Pencarian berikutnya mengetik lewat peristiwa tombol dan memastikan nilai isian serta baris yang tepat muncul. Pemeriksaan validasi, hapus, dan aksesibilitas tetap dijalankan.

Uji terkontrol mengikuti cara P7x mengisolasi respons lewat Playwright. Saat respons daftar pertama yang berisi Supplier baru ditahan 6,5 detik, tes lama gagal pada cek baris yang sama seperti CI dan tes revisi lulus. Ini menunjukkan pemuatan lambat cukup untuk memicu kegagalan. Durasi respons pada kejadian CI tersebut belum diketahui. Penundaan buatan hanya dipakai untuk diagnosis lokal.

## Cakupan domain

Gerbang Node memakai `src/**/*.ts` dengan ambang 90% baris. Berkas tes dan pembantu atau fixture `.mjs` berada di luar angka cakupan. Runner gabungan memanggil fixture stok, pembelian, Acuan, Log, Rencana, Penjualan, dan impor yang sudah ada. Runner juga memuat setiap modul sumber agar modul yang belum dipanggil tes tetap masuk perhitungan.
