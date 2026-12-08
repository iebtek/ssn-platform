# DEV P27 — Audit tes Safari HP yang goyah

## Lima run yang diminta

Ringkasan diambil dengan `ringkas-ci.sh`, lalu diperiksa silang dengan log lengkap dan waktu langkah/job dari GitHub. **G** berarti tetap gagal setelah retry. **U** berarti lulus saat retry. Waktu browser mencakup seluruh proyek pada runner laptop.

| Run, percobaan | Runner dan worker | Browser / job check | WebKit 360 |
| --- | --- | --- | --- |
| `48041575558` P21k, 4 | Laptop 2, 3 worker | 18:28 / 21:38, 1.252 kasus lintas proyek | 0 G + 1 U. P9z juga merah di Chromium laptop. |
| `48129783144` main, 1 | Laptop 1, 2 worker | 34:56 / 39:31, 1.270 kasus | 6 G + 4 U. Semua kasus yang tercatat gagal atau goyah di suite ini adalah WebKit HP. |
| `48129918901` BUG-11, 1 | GitHub hosted, 2 worker per shard WebKit | Shard WebKit 6:31, 7:32, 11:31. Job check Chromium HP 20:09. | 0 G + 0 U. 355 lulus dan 73 dilewati oleh konfigurasi yang ada. Run merah karena empat kasus Chromium. |
| `48138587934` BUG-11, 1 | Laptop 1, 3 worker | 24:57 / 27:35, 1.312 kasus | 8 G + 4 U. |
| `48145683528` BUG-11, 1 | Laptop 2, 2 worker | 32:45 / 36:31, 1.312 kasus | 2 G + 1 U. Ada satu U Chromium. Percobaan 2 masih berjalan saat audit. |

## Semua kejadian WebKit dari log

Enam skenario berulang pada dua run. Skenario P11l Owner berbeda dari P11o Inventory walau berkasnya sama.

| Skenario | Run (akhiran) | Gejala pertama |
| --- | --- | --- |
| P12h aksi PO/Faktur/Opname/Terbuang | `783144` G, `587934` G | Dialog WA belum menampilkan PDF siap, batas 5 dtk. Snapshot log main masih menampilkan “Menyiapkan PDF…”. |
| P14z2 peraga Batal | `783144` G, `587934` G | Form Bahan Baku belum punya isian yang bisa diedit, 5 dtk. |
| P6k bahan baru di pemilih PO | `783144` U, `587934` G | Opsi belum muncul setelah respons bahan dilepas, 5 dtk. |
| P8g3 WhatsApp PO | `587934` G, `683528` G | Tombol Ubah pada draf PO belum terlihat, 5 dtk. |
| P9z database tanpa kolom baru | `587934` G, `683528` G | Nama bahan belum aktif, 5 dtk. |
| P3 satuan Bahan Baku | `587934` G, `683528` U | Isian satuan dasar belum ditemukan dalam kondisi terkunci, 5 dtk. Pada retry `587934`, SKU belum terbaca saat buka ulang. |
| P14a Inventory Faktur, P14c-1 Owner dan Finance, P14c-3 Wallet | `783144`, masing-masing G | Kepala/detail, aksi Cek harga, status bayar dan Wallet belum sesuai saat diperiksa, 5 dtk. |
| P11c impor, P11o Inventory, P3 data induk | `783144`, masing-masing U | Baris impor belum tampil 5 dtk, Simpan Draf masih nonaktif 20 dtk, dan fill gagal 10 dtk. |
| P12h ikon data induk, P4 pembelian | `587934`, masing-masing G | Bilah aksi belum ditemukan pada hitungan/visibilitas, 5 dtk. |
| P14t bilah PO/Faktur, P14z2 Lihat Faktur, P9j pilihan PO, P9z centang tersimpan | `587934`, masing-masing U | Ubah, nomor Faktur, tombol Buat, dan akhir spinner belum siap, 5 dtk. |
| P11l Owner packing | `575558` U | Pesan 5 dtk karena packing tersimpan tanpa “Tidak layak”. P21l sudah menambah pemeriksaan nilai dan payload. |

Total 26 kejadian pada 20 skenario. Sebanyak 24 dari 26 percobaan pertama berhenti pada asersi 5 dtk. Salah satu kasusnya adalah P11l, di mana pesan memang berbeda karena kuantitas yang tersimpan berbeda.

## Kapasitas dan batas kesimpulan

Laptop saat audit melaporkan 8 CPU logis. Aturan yang ada memilih 2 worker jika load rata-rata semenit mencapai jumlah CPU saat proses dimulai, atau 3 worker jika di bawahnya. Jika konfigurasi mesin saat run sama, jumlah worker menunjukkan kategori beban awal, tanpa mengukur beban saat tiap kegagalan. Run main dengan 2 worker memakan 34:56 untuk browser, sekitar 40% lebih lama dari 24:57 di BUG-11 dengan 3 worker dan jumlah kasus yang berdekatan. Perbandingan dua run BUG-11 sama-sama 1.312 kasus memberi 32:45 vs 24:57, sekitar 31% lebih lama. Keduanya berbeda commit dan kondisi mesin.

- Run main `48129783144` bersamaan dengan lima job hosted `48129918901`. Job hosted memakai mesin GitHub. Audit tidak menemukan overlap job laptop lain yang bisa dibuktikan untuk jendela browser itu.
- Run `48138587934` bertumpang tindih sekitar 39 detik dengan check ringan P26 di laptop 2.
- Run `48145683528` bertumpang tindih sekitar 9 menit 33 detik dengan job P24 `48150753068` di runner laptop 1. Run P24 sebelumnya di jendela itu memakai hosted.
- Jumlah agent aktif dan metrik CPU/memori per menit pada jam CI tidak tersedia. Angka durasi menunjukkan tekanan waktu, tetapi tidak membuktikan mesin sebagai sebab dominan. Kegagalan berulang muncul baik dengan 2 maupun 3 worker.
- Pembanding hosted menemukan empat kegagalan Chromium, termasuk tinggi kartu BUG-11 berubah 18,56 px pada dua skenario dan retry. Itu gejala tata letak yang terukur, terpisah dari klaster tunggu WebKit. Audit ini tidak membuktikan satu skenario WebKit gagal di semua lingkungan.

## Perbaikan yang diterapkan

- P12h memastikan dialog terbuka, lalu menunggu PDF siap dengan batas khusus 25 dtk. Teks **A4 · 1 halaman** tetap diperiksa.
- P14z2, P9z, dan tes satuan menunggu respons saldo untuk form Bahan Baku serta keberadaan isian nama. Nilai centang, akses edit, kunci satuan, dan SKU tetap diperiksa.
- P6k mengetik dan memverifikasi kata pencarian, membuktikan pilihan belum ada sebelum respons dilepas, lalu menunggu respons penyegaran berhasil. Pemeriksaan pilihan muncul tanpa reload tetap ada.
- P8g3 menunggu respons baris draf PO yang sama dan akhir indikator muat, lalu memeriksa tombol Ubah dan alur WA/PDF seperti sebelumnya.

Worker, shard, retry, dan timeout global tidak diubah. Untuk keputusan mesin tambahan, usulan pengukuran berikutnya adalah membandingkan commit yang sama di runner laptop dengan 2 vs 3 worker, sambil mencatat load awal dan berkala, jumlah job/agent aktif, puncak memori, serta durasi dan jumlah retry WebKit. Penghematan menit belum dapat dihitung dari snapshot ini.

## Reproduksi pada laptop

Ulangan eksplorasi dua worker menghasilkan 16 lulus dan 5 gagal. P12h dan P8g3 masing-masing gagal dua kali, P6k sekali. Sampel laptop selama jendela uji mencapai load satu menit 65,9 pada 8 CPU logis. Nilai itu mencakup seluruh proses laptop, termasuk pekerjaan lain.

Jejak lokal menunjukkan baris PO pada P8g3 sudah mendapat HTTP 200 dalam 22 ms. Dua halaman satuan setelahnya memakan 2,24 dtk dan 1,80 dtk, dan halaman ketiga belum selesai saat tangkapan kegagalan. Pada P6k, kolom Cari berisi nama yang benar tetapi tabel masih kosong saat permintaan halaman satuan berikutnya berjalan. Pada P12h, daftar sudah menampilkan PO yang tepat, sementara tombol aksi baris masih nonaktif selama data dialog dimuat. Bukti ini menjelaskan kenapa menunggu respons awal saja belum cukup. Versi akhir menunggu kesiapan detail PO final dan draf, respons satuan yang memuat bahan baru, serta pembukaan dialog dan PDF siap.

Putaran kedua P12h juga menunjukkan indikator muat sempat tidak tampak sesaat setelah navigasi, padahal bilah aksi belum terpasang. Tes kini menunggu bilah tampil, lalu tetap memeriksa jumlah, susunan, ikon, dan posisi tombol.
