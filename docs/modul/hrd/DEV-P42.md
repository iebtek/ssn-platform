# DEV P42 · Asal antrean CheckPoint

Percobaan langsung yang dimulai online dikirim sebagai online. Salinan di IndexedDB dianggap Offline selama belum ada jawaban, sehingga kiriman yang terputus atau mengalami timeout bisa diperiksa setelah dikirim ulang. Hanya penolakan aturan `P0001` dari RPC CheckPoint yang menyimpan percobaan online di antrean sebagai online. Bila pengiriman berikutnya gagal pada unggah foto, RPC, atau jaringan, salinan itu kembali ditandai Offline. Penyuntingan keterangan dan kirim ulang tetap memakai UUID dan jam HP asli.

Item lama yang belum memiliki penanda tetap diperlakukan Offline. Sesuai keputusan Owner 10 Des (11), judulnya “Antrian data masuk ke sistem (Online)” jika ada item ditolak saat online. Bila seluruh item offline, judulnya “Antrean offline”. Laporan memakai nilai Offline dari server, sehingga selisih jam pada catatan online tetap dapat diperiksa tanpa label Offline.

## Keputusan Owner 10 Des (10 B)

Hanya penolakan online karena **alasan lokasi wajib** atau **penyebab telat wajib** yang mencatat jam. RPC mengembalikan `penolakan` sebagai hasil agar cap jam tersimpan. Server lebih dulu memeriksa panjang isian, koordinat, foto, dan duplikat. Cap terikat pada akun, UUID, jenis, outlet, dan koordinat bukti. Penolakan berulang mempertahankan cap pertama yang ditulis oleh server.

Mengisi alasan lokasi tidak mengubah hasil pemeriksaan radius. Bila posisi tetap di luar radius atau GPS masih bermasalah, hasilnya tetap **Perlu dicek**. CheckPoint tetap tercatat online dengan jam server yang benar.

Kirim ulang yang cocok dalam lima menit, termasuk tepat lima menit, memakai cap pertama sebagai waktu kejadian dan jam rujukan server. Pemeriksaan selisih memakai jam HP dari percobaan pertama. Setelah lewat lima menit, atau bila tidak ada cap yang cocok, kirim ulang online memakai jam penerimaan server dan memakai jam HP kiriman terbaru untuk memeriksa selisih. Jam HP awal tetap diperiksa terhadap batas usia 72 jam. Jalur offline dan klien lama tetap memakai kontrak galat semula. Catatan penolakan dihapus saat berhasil dan catatan berumur lebih dari satu hari dibersihkan ketika ada penolakan online baru.

Bukti bahwa jam HP yang dimundurkan tidak langsung menghasilkan Tepat berasal dari pgTAP di `supabase/tests/p38_checkpoint.test.sql`, yang memanggil RPC sebenarnya. Playwright memakai respons tiruan untuk memeriksa payload, antrean, dan penanda di Laporan.

Migrasi `20261210004700_hrd_checkpoint_jam_percobaan.sql` menutup baca/tulis langsung ke tabel cap dan tetap memakai RPC CheckPoint yang sama. Radius, batas urutan tiba, batas usia 72 jam, pencegahan duplikat UUID, dan status Tidak dihitung pada hari Tidak jalan mengikuti aturan sebelumnya.
