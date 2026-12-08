# DEV P21g — Stabilkan tes Safari

## Audit run

| Run CI | Temuan Playwright |
| --- | --- |
| 47907338960 percobaan 1 | WebKit P7k gagal dua kali pada pemilih Kategori. |
| 47907338960 percobaan 2 | WebKit BUG-1 gagal pada tombol WA. BUG-6, P13e, P14b, dan P14c-1 lulus saat retry, begitu juga pemeriksaan keseragaman Stok Opname pada Chromium HP. |
| 47907338960 percobaan 3 | Suite utama lulus tanpa tes flaky. |
| 47899266960 | Dua proyek Chromium gagal konsisten pada penjaga bilah Data diri. Fixture sudah diperbaiki di commit `39ec26e`. P8b WebKit lulus pada retry. |
| 47930562470 | P9i WebKit lulus pada retry. |
| 47860115313 | P5 WebKit hosted lulus pada retry. |
| 47903447859, 47896968156, 47894139619 | Log tidak memuat eksekusi Playwright. |
| 47858017813, 47836473924, 47828393038, 47808896491 | Log Playwright tidak mencatat tes flaky. |

Audit memakai `gh run view --log-failed` dan log lengkap untuk run sukses, karena kegagalan yang pulih saat retry muncul di log lengkap.

## Titik gagal dan perubahan tes

Log CI menunjukkan titik gagal. Penjelasan waktu muat di bawah berasal dari urutan kode tes dan respons yang ditunggunya. Baseline WebKit lokal lulus, sehingga penyebab tingkat browser untuk kejadian CI tersebut belum terisolasi.

| Tes | Bukti dari log dan celah tes | Perubahan |
| --- | --- | --- |
| P7k | Pemilih Kategori belum terlihat saat membuka ulang edit. Segera setelah klik Simpan, tes lama berpindah ke pencarian daftar. | Tunggu pesan simpan dan penyegaran tabel sebelum membuka lagi. Kategori dan cek aksesibilitas tetap diperiksa. |
| BUG-1 | Tombol WA belum terlihat saat detail PO dimuat. | Tunggu respons baris untuk PO yang dibuat tes. Uji dialog dan posisi bilah tetap berjalan. |
| BUG-6 | Area status Faktur belum terlihat setelah reload. Regresi Chromium juga menemukan layar masih memuat saat membuka detail pertama. | Tunggu respons baris dari Faktur yang sama saat membuka detail dan reload, lalu periksa status bayar. Skenario daftar tertinggal tetap diuji. |
| P13e | Nomor PO sudah ada di URL ketika isian Purchase Order belum terlihat. Regresi Chromium juga menemukan isian Diterima belum tampil setelah memilih Lanjutkan. | Tunggu baris PO terkait saat membuat Faktur dan baris draf terkait saat melanjutkannya. |
| P14b | Lengkuas belum terlihat setelah membuka draf yang baru disimpan. Regresi Chromium menemukan layar masih memuat setelah reload PO. | Tunggu pembacaan baris PO dan draf terkait, lalu periksa baris aktif, ketiadaan baris nonaktif, dan tombol Final. |
| P14c-1 | Jumlah aksi terlihat nol saat berpindah Faktur, termasuk ketika respons baris sudah diterima tetapi detail masih memuat. Ulangan lokal juga mencapai batas total 120 detik karena lima peran membuka 15 detail dalam satu tes. | Tunggu baris detail Faktur dan akhir pemuatan. Pisahkan tes per peran, tetap uji semua 15 kombinasi serta jumlah dan urutan aksi. Batas waktu per tes tetap 120 detik. |
| Keseragaman daftar | Selisih posisi Y sekitar 113 px di Stok Opname, lalu lulus saat retry. Tes membaca posisi dari beberapa panggilan browser. | Ambil semua posisi pada satu snapshot DOM. Ambang 2 px tetap dipakai. |
| P8b | Baris rencana masih terlihat sesudah pengisian pencarian. Log belum menunjukkan apakah nilai sempat diproses. | Gunakan pengetikan dan periksa nilai input, lalu buktikan pencarian menghilangkan baris. |
| P9i | Tautan Stok Terbuang tidak muncul setelah konfirmasi packing. Log belum membedakan kegagalan simpan dan pemuatan detail. | Periksa respons simpan packing dan tunggu dialog selesai sebelum menelusuri tautannya. |
| P5 | Baris inventori masih menampilkan angka periode lain. Status Menipis sama pada kedua periode sehingga tidak membuktikan filter sudah diterapkan. Pada ulangan awal lokal, angka Oktober sudah benar tetapi opsi Status belum muncul setelah dialog tanggal ditutup. | Tunggu respons rekap Oktober, penutupan dialog tanggal, dan angka saldo awal Oktober sebelum membuka filter Status. |

## Beban runner

Ketiga percobaan 47907338960 memakai dua worker pada suite utama. Run main lain dengan tiga worker juga pernah lulus bersih. Run 47930562470 memakai dua worker dan masih mencatat satu retry. Sampel lokal pada 8 CPU logis menunjukkan rata-rata beban satu menit sekitar 4–6 saat awal pekerjaan, 13,86 saat ulangan dua worker, dan 47,26 saat regresi berikutnya. Proses browser, mesin virtual, dan Node aktif bersamaan. Angka beban mencakup pekerjaan seluruh laptop, sehingga kontribusi masing-masing proses belum terukur.

Pertahankan dua worker sebagai batas awal saat mengulang diagnosis di laptop yang dipakai bersama. Satu worker dapat dipakai sebagai pembanding jika tes masih goyah. Pengaturan CI dan retry tetap seperti semula karena risiko waktu suite penuh dari penurunan worker belum terukur.
