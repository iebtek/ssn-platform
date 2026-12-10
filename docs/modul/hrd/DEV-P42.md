# DEV P42 · Asal antrean CheckPoint

Saat dicatat, item menyimpan nilai Offline dari status koneksi saat itu. Jika koneksi putus selama penulisan IndexedDB sebelum sempat dikirim, item juga disimpan sebagai Offline. Setelah percobaan kirim, penolakan aturan, penyuntingan keterangan, muat ulang halaman, atau putus-sambung berikutnya mempertahankan asal dan jam HP yang sama. Item IndexedDB lama yang belum memiliki penanda tetap diperlakukan Offline. Antrean yang memuat catatan online berjudul Antrean CheckPoint. Laporan memakai nilai Offline dari server, sehingga selisih jam pada catatan online tetap dapat diperiksa tanpa label Offline.

Untuk percobaan ulang online yang diterima dengan selisih hingga lima menit, waktu kejadian ialah jam server pada **pengiriman yang berhasil**. Percobaan yang ditolak tidak menyimpan jam server yang bisa dijadikan bukti kejadian. Server tidak memakai jam perangkat yang lebih awal untuk menentukan Tepat dalam kondisi ini. Bila selisih melewati lima menit, status tetap Perlu dicek. Jam HP tetap menjadi perkiraan yang dapat dilihat pemeriksa sesuai P38. Logistik tidak berwenang menyetujuinya. Keputusan pemeriksa mengikuti aturan P38.

Perubahan memakai kontrak RPC yang sudah ada. Radius, batas urutan tiba, batas usia 72 jam, penanganan UUID yang sama, dan status Tidak dihitung pada hari Tidak jalan tetap mengikuti aturan sebelumnya.
