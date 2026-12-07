# DEV P21e — ONGOING TASK di panel layar penuh

Kotak ONGOING TASK berada di bawah antrean agent dan CI. Tahap dan giliran memakai `status_tugas`. Kartu memerlukan bukti mulai dari sesi agent, commit gabungan, atau cabang remote dengan commit di luar main. Daftar cabang dibaca sekaligus dan disimpan 30 detik. Tugas OK Owner dan Done dikeluarkan. Tugas tanpa agent tetap muncul jika bukti Git masih tersedia.

Urutan baris adalah giliran Owner, berjalan, lalu gagal. Kotak menampilkan maksimal delapan tugas beserta jumlah sisanya. Judul yang memiliki brief memakai tautan dan garis bawah. Baris menunggu uji Staging memakai tautan pratinjau cabang. Chip modul membaca metadata agent atau papan, lalu rujukan brief. Modul tidak diketahui tampil sebagai tanda pisah. Lama dihitung dari awal sesi bila tersedia, lalu waktu commit cabang atau gabungan sebagai perkiraan.

Kotak PAPAN memakai satu baris. Tautan yang sebelumnya ada di GILIRAN KAMU pindah ke ONGOING TASK. Jarak kosong di kotak agent dipadatkan agar render ramai menyisakan satu baris terminal. Skrip lama dicadangkan ke `pantau-codex.py.bak-p21e`, lalu skrip baru dipasang sekali setelah tes salinan lulus.
