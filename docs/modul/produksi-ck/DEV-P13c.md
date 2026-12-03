# DEV P13c — Produksi hari ini

- Kartu Log memakai `KartuRingkasHariIni` dari P13b. Tombol Layar penuh hanya tampil mulai breakpoint laptop kartu (`lg`). Di HP, monitor bisa dibuka lewat alamat langsung. Lencana dan form Log memakai komponen yang sudah ada. Tombol packing membuka kejadian packing baru pada Log yang dipilih dan menggulir langsung ke isian. Penyimpanan tetap lewat alur Log yang sama.
- Data dibaca untuk tanggal WIB melalui RPC Rencana dan Log yang sudah ada. Target hari ini mencakup Rencana Aktif dan Selesai agar progres tetap tampil setelah seluruh batch selesai, mengikuti Beranda. Rencana Draf dan Void dikecualikan. Batch Void dikurangi dari target dan Log Void tidak dihitung. Segmen menghitung batch per status Log yang terkait Rencana, sedangkan kartu menampilkan status yang paling belum selesai per baris. Log di luar rencana ditandai dan dikeluarkan dari hitungan target. Daftar serta angka sisa memakai hasil `ck_beranda` yang sama dengan Beranda. P13c tidak menambah migrasi.
- Kartu dan monitor menyegarkan data saat dibuka, setiap 15 menit, serta melalui tombol segarkan pada kartu. Cache ikut dibatalkan setelah simpan Log. Jam monitor memakai WIB dan waktu muat terakhir dicatat terpisah.
- Monitor di `/central-kitchen/log-produksi/layar/` khusus baca dan memakai pengaman peran CK. Pengguliran otomatis berhenti sementara setelah masukan pengguna, berhenti ketika tab tersembunyi, dan menghormati preferensi pengurangan gerakan. Pengguliran otomatis tidak memperpanjang sesi. Setelah sesi 24 jam habis, data disembunyikan dan alur masuk mengembalikan pengguna ke alamat monitor yang sama.

Tindak lanjut Staging. Saat tidak ada Rencana, kartu dan monitor menampilkan “Belum ada Rencana Produksi hari ini” tanpa tautan ajakan. Log di luar rencana dan sisa belum dikemas tetap tersedia.

## Sisa untuk PM

- Login Google sungguhan dan tampilan di LCD dapur masih perlu diperiksa di pratinjau. Lihat hasil peramban dan tangkapan berdampingan di [QA P13c](QA-P13c.md).
