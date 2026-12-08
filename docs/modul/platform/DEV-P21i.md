# DEV P21i — Status tugas otomatis

## Suntingan PM hari ini

| Berkas | Suntingan PM | Dasar tampilan P21i |
| --- | --- | --- |
| `agents.json`, `judul` dan `chat` | Tandai judul saat ambil agent dan kosongkan kepemilikan chat saat lepas. | Tampilan bisa menyatakan Siaga dari Git, CI main, dan proses agent. Kunci milik chat tetap dilepas lewat alat P21h. |
| `tugas-ok.json` | Catat persetujuan uji Owner. Alat juga dulu dicatat supaya tidak menunggu uji Staging. | Persetujuan Owner tetap manual. Alat yang sudah lulus CI main bisa langsung Done di tampilan. |
| `papan.json`, `prod` | Catat versi, tanggal, hasil uji Prod. Alat dulu dicatat sebagai versi `alat`. | Rilis dan hasil uji Prod aplikasi tetap manual. Done untuk tugas tanpa perubahan `apps/` bisa dihitung. |
| `papan.json`, `todo` | Tambah tugas yang disetujui, beri urutan atau chat, lalu keluarkan dari antrean saat dimulai. | Commit cabang memindahkan kartu dari To Do ke WIP. Prioritas dan tugas yang baru masuk antrean tetap tercatat di berkas. |

## Cara status dihitung

- **Siaga** muncul saat Git membuktikan ujung cabang tugas sudah tercakup oleh CI main hijau dan proses resume sesinya sudah berhenti. Bila chat masih memegang kunci, panel menampilkan peringatan kecil. PM tetap memakai `lepas-agent.sh` supaya kedua chat melihat kepemilikan yang sama.
- **Done alat** memakai commit gabungan `Gabung <kode>` di jalur utama dan hasil CI main terkini yang mencakupnya. Pembandingan terhadap main sebelum gabung harus menemukan perubahan dan tanpa berkas di `apps/`. Hasil masuk kolom Prod/Done dan riwayat papan dengan label **Done otomatis**. Catatan lama tetap terbaca. CI merah, belum ada hasil, atau bukti Git belum lengkap menahan status otomatis.
- **To Do → WIP** memakai commit pada cabang lokal atau remote. Jika penugasan mencatat patokan awal P21h, commit mulai dihitung sesudah patokan itu. Penugasan lama tanpa patokan tetap bisa tampil seperti sebelumnya. Tugas yang sudah digabung dan masih menunggu CI tetap muncul sebagai tugas berjalan. Kartu yang masih tercatat di antrean mendapat tanda kecil; tidak ada penulisan ulang catatan PM.
- Papan membaca hasil CI main dari panel. Saat panel tertutup, tombol `r` mengisi cache GitHub yang sama seperti sebelumnya, kini termasuk riwayat CI main. Papan tetap dapat dibuka dari cache lama.

## Langkah CI

Panel semula mengambil baris pertama berstatus `in_progress` dari daftar job umum dan menghitung posisi dari jumlah langkah `completed`. Jika snapshot tertinggal atau berisi status langkah yang bertumpang tindih, langkah lama bisa terpilih dan posisi dapat meleset, terutama dengan langkah yang dilewati. Panel kini meminta job dari nomor percobaan run yang aktif, memakai nomor langkah API, dan memilih langkah terbaru yang punya bukti berjalan. Waktu selesai mengalahkan label `in_progress` yang tertinggal. Ketika langkah sebelumnya selesai dan langkah berikutnya belum dimulai, panel menampilkan **menunggu langkah berikutnya**. Kotak CI dan rincian tahap tugas memakai hasil pembacaan yang sama.

Pada sampel CI main `48021500925`, typecheck tercatat selesai di langkah 19 dan browser berjalan di langkah 24. Respons historis yang memicu laporan PM belum tersedia. Tes regresi menyimulasikan tumpang tindih status tersebut.

Versi lama kedua skrip lokal dicadangkan dengan akhiran `.bak-p21i`. Panel memuat ulang saat skrip diganti. Untuk papan yang telanjur terbuka, buka ulang tab papan agar proses Python memuat versi baru.
