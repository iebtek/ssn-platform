# DEV P14c-6 — Cek harga Faktur

Layar membandingkan harga per baris dengan PO atau harga awal Faktur. Baris yang tidak lengkap diberi tanda **Perlu cek manual** hingga ada selisih rupiah yang bisa ditampilkan. Jumlah barang hilang, tidak terbaca, dan di luar Faktur ditampilkan terpisah. Total bayar dibandingkan dengan total nota di tabel laptop dan daftar HP. Warna hijau **sesuai nota** hanya muncul saat total sama dan barang lengkap untuk dibandingkan.

Domain menghitung selisih total dan kewajiban Alasan. Layar menghitung total untuk tindakan yang dipilih. Database menghitung kembali dari jumlah diterima dan harga keputusan yang sah, lalu mencatat alasan bersama keputusan. Pembacaan yang hanya berbeda pada total juga masuk **Perlu cek harga**. Data lama tanpa total nota eksplisit memakai penjumlahan baris yang dapat dibandingkan. Aturan **Tanpa nota** dan ketentuan alasan sebelumnya tetap berlaku.

Tata letak mengikuti layar Cek harga yang sudah ada di P14z2 dan acuan Owner v4. Tabel, isian harga, serta bilah aksi HP memakai komponen yang sama.

Keputusan final Owner menegaskan bahwa total nota yang berbeda tetap membuat Faktur masuk **Perlu cek harga**, termasuk saat semua barang cocok. Tes SQL memeriksa status ini dan kewajiban mengisi Alasan saat keputusan harga disimpan.

Run CI 47787773053 gagal karena tes P14z masih mengharapkan sel Total hanya berisi selisih PO **+Rp25.000**. Pada data tes, total bayar dan total nota sama-sama **Rp309.000**, jadi sel itu juga menampilkan label hijau **sesuai nota**. Tes kini memeriksa keduanya dan memastikan label berubah menjadi peringatan setelah harga diedit sehingga total berbeda.

## Sisa untuk PM

Brief meminta perubahan PRD Finance bagian 5.1–5.2, sementara AGENTS.md melarang Codex mengubah PRD. Peninjau otomatis menolak upaya yang mencakup edit PRD itu. Berikut usulan perubahan untuk PM.

- Cek harga juga dipicu bila total nota berbeda dari total Faktur, walau harga dan jumlah per baris sudah sama.
- Selisih nol disebut **sama dengan PO** atau **sama dengan Faktur**. Tampilkan **Perlu cek manual** bila barang hilang atau tidak terbaca dan selisih rupiahnya nol atau belum diketahui. Pada total, tampilkan selisih dari nota atau **sesuai nota** saat semua barang dapat dibandingkan dan total sama.
- **Pakai Harga PO/Faktur**, **Pakai Penyesuaian Harga**, dan **Simpan perubahan** memerlukan Alasan jika ada barang yang tidak bisa dicocokkan atau total bayar dari tindakan itu berbeda dari total nota. Server menegakkan syarat ini, bersama syarat alasan sebelumnya. Faktur **Tanpa nota** mengikuti aturan yang sudah berlaku.
