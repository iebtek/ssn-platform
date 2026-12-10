# DEV P42 · Asal antrean CheckPoint

Percobaan langsung yang dimulai online dikirim sebagai online. Salinan di IndexedDB dianggap Offline selama belum ada jawaban, sehingga kiriman yang terputus atau mengalami timeout bisa diperiksa setelah dikirim ulang. Hanya penolakan aturan `P0001` dari RPC CheckPoint yang menyimpan percobaan online di antrean sebagai online. Bila pengiriman berikutnya gagal pada unggah foto, RPC, atau jaringan, salinan itu kembali ditandai Offline. Penyuntingan keterangan dan kirim ulang tetap memakai UUID dan jam HP asli.

Item lama yang belum memiliki penanda tetap diperlakukan Offline. Antrean yang memuat catatan online berjudul Antrean CheckPoint. Laporan memakai nilai Offline dari server, sehingga selisih jam pada catatan online tetap dapat diperiksa tanpa label Offline.

Untuk percobaan ulang online yang diterima dengan selisih hingga lima menit, waktu kejadian ialah jam server pada **pengiriman yang berhasil**. Percobaan yang ditolak tidak menyimpan jam server yang bisa dijadikan bukti kejadian. Server tidak memakai jam perangkat yang lebih awal untuk menentukan Tepat dalam kondisi ini. Bila selisih melewati lima menit, status tetap Perlu dicek. Jam HP tetap menjadi perkiraan yang dapat dilihat pemeriksa sesuai P38. Logistik tidak berwenang menyetujuinya. Keputusan pemeriksa mengikuti aturan P38.

Bukti bahwa jam HP yang dimundurkan tidak langsung menghasilkan Tepat berasal dari pgTAP di `supabase/tests/p38_checkpoint.test.sql`, yang memanggil RPC sebenarnya. Playwright memakai respons tiruan untuk memeriksa payload, antrean, dan penanda di Laporan.

Perubahan memakai kontrak RPC yang sudah ada. Radius, batas urutan tiba, batas usia 72 jam, penanganan UUID yang sama, dan status Tidak dihitung pada hari Tidak jalan tetap mengikuti aturan sebelumnya.
