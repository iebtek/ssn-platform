# DEV P132 · Persetujuan Stok Terbuang CK

P132 memisahkan pengajuan dari pengurangan stok. Inventory, Purchasing, Manager, dan Owner dapat mengajukan atau memperbaiki. Purchasing, Manager, dan Owner dapat memutuskan dokumen yang mereka ajukan sendiri maupun pengajuan orang lain. Finance tetap bisa membaca.

## Koreksi 1

Migrasi P132 dinaikkan ke `20261224013400` agar berada di atas migrasi P133. Keputusan Setujui/Tolak membawa `diubah_pada` dari dokumen yang dibaca. RPC membandingkan versi itu setelah mengunci baris dokumen, sehingga keputusan dari rincian lama ditolak.

Dokumen yang memiliki riwayat Ditolak diberi penanda baca `pernah_ditolak`. Penanda itu menyembunyikan Hapus di daftar, detail, dan formulir. Server juga melindungi dokumen Draf hasil Perbaiki dari Hapus. Kartu dan tabel HP menempatkan Status setelah Nomor. Popup Ajukan menampilkan Info Telat Input yang sama dengan popup Setujui.

Keputusan Owner 186 A: draf yang pernah ditolak tetap tidak bisa dihapus.

Kegagalan CI WebKit P46, P88, dan P90 tidak berasal dari diff P132. P46 terkait kamera WebKit dan lulus saat diulang. P88 adalah timeout RPC Rekap Absen dan sudah tertangani di P133 pada main. P90 adalah benturan kunci `public.undangan` pada fixture data contoh. Ketiganya lulus saat diulang terpisah di jalur lokal.

## Koreksi 2

CI #51407039436 menunjukkan saldo 100 pada dua tes alur utama. Uji langsung `ck.buku` di jalur 5 membuktikan bahwa satu Opname menghasilkan saldo 85, sedangkan Opname kemarin dan hari dokumen menghasilkan hitungan `counted`, Terbuang −15 dan Telat Input +15, sehingga saldo tetap 100. Fixture utama memakai satu Opname. Tes Info Telat Input membuat Opname kemarin dan hari dokumen. Aturan stok dan ekspektasi 85 tetap berlaku.

`detail()` mengambil `diubah_pada` dari relasi `ck_stok_terbuang` yang diambil bersama baris melalui PostgREST. Setiap halaman membawa versi pada pembacaan yang sama. Versi hanya dipakai bila semua baris membawa nilai yang sama. Popup menangkap versi tersebut saat dibuka dan server memeriksanya lagi ketika keputusan dikirim.

Bila versi daftar dan rincian berbeda, daftar dimuat ulang satu kali untuk rincian yang sedang dibuka. Bila masih berbeda sesudah penyegaran, pesan “Status dokumen berubah. Muat ulang.” tampil dan kedua tombol tetap terkunci. Layar menunggu katalog sebelum membuka formulir, rincian barang, atau lembar cetak. Rincian keputusan menampilkan kerangka atau galat dan aksi yang terkunci selama data yang dibutuhkan belum tersedia.

Main diambil dan digabung sebelum pengujian. Migrasi P132 `20261224013400` tetap yang tertinggi.

## Database

- Migrasi `20261224013400_ck_persetujuan_terbuang.sql` menambah tiga status tanpa mengubah dokumen lama. Penomoran tetap memakai `ck.nomor('ST', …)`.
- Ajukan memakai validasi `ck.buku` yang dipakai buku stok. Validasi mencakup tanggal dokumen dan saldo sesudahnya. Seluruh baris diperiksa tanpa menulis ke peristiwa, kartu stok, atau saldo. Foto tiap barang tetap diperiksa di Storage.
- Setujui mengambil kunci pada dokumen dan mengunci stok per barang dalam urutan tetap. `ck.catat_pergerakan` memakai tanggal dokumen serta jumlah, satuan, dan faktor konversi yang sudah tersimpan. Bila satu atau lebih barang gagal, seluruh transaksi dibatalkan. Galat stok tetap memakai `STOK_MINUS` dengan rincian per barang. Aturan Telat Input berasal dari buku stok yang sama.
- Tolak mewajibkan alasan yang bukan spasi kosong dan mencatatnya di riwayat. Perbaiki mengirim penanda eksplisit dan menyimpan sebagai Draf. ID baris dan foto dipertahankan untuk barang yang sama. Pengajuan berikutnya memakai tombol Ajukan dari Draf.
- Void manual menerima Tersimpan lama dan Disetujui. RPC menolak dokumen otomatis dengan pesan sesuai asal Log Produksi atau penyesuaian Void Faktur. Void Log dan pembuatan penyesuaian internal tetap memakai jalur asal. Penanda otomatis berasal dari server.
- RPC keputusan dapat dipanggil oleh akun terautentikasi, lalu server memeriksa peran dan status. Permintaan yang tiba setelah keputusan mendapat pesan “Status dokumen berubah. Muat ulang.”

## Audit pembaca status

| Pembaca | Penanganan |
| --- | --- |
| `ck.ck_beranda`, rincian Telat Input | Menambahkan Disetujui ke filter rujukan dokumen Terbuang. Posisi pembungkus Opname dan pemeriksaan akses baca Finance tetap sama. |
| `ck.ck_beranda`, nilai Terbuang bulan ini | Menjumlahkan Tersimpan dan Disetujui. Menunggu dan Ditolak belum memakai stok. |
| `ck_rekap_stok`, kolom Terbuang Inventori, dan kartu stok | Membaca mutasi `ck.kartu_stok`. Mutasi baru tersedia setelah Setujui atau dari jalur otomatis. |
| `inventori-stok/data.ts`, judul dan tautan kartu stok | Mengambil nomor dan tanggal dari view dokumen tanpa menyaring status. Baris yang dirujuk berasal dari kartu stok. |
| `ck_log_produksi`, rujukan Tidak layak masak dan packing | Filter Tersimpan tetap sesuai karena rujukannya dibuat oleh Log Produksi sebagai dokumen otomatis. Saat Log berstatus Void, rujukan historis tetap mengikuti alur Log. |
| `ck.qc_dokumen_produksi` dan `ck.tandai_terbuang_otomatis` | Tersimpan tetap dipakai sebagai status jalur otomatis. Keduanya bukan pembaca transaksi manual Disetujui. |
| Kebijakan foto Stok Terbuang | Unggah atau ganti hanya saat Draf, termasuk setelah Perbaiki. Foto dokumen terkunci tetap bisa dibaca sesuai hak CK. |
| Daftar, detail, filter dan riwayat Stok Terbuang | Membaca status baru. Aksi mengikuti status serta penanda otomatis. |
| Migrasi Beranda dan pembaca Log yang sudah digantikan | Definisi aktif diperbarui melalui migrasi P132. File historis dipertahankan untuk instalasi ulang. |

## Pola layar

Kartu mengambil pengajuan dari daftar lengkap, sebelum saringan. Kepala mengikuti kartu **Opname hari ini** dan rincian memakai `TabelKartuRingkas` seperti **Faktur Pembelian**. Opsi kolom HP pada komponen kartu dipakai Stok Terbuang untuk menyembunyikan Total barang. Hub Label status memuat tiga status persetujuan.

Detail memakai bilah bawah Stok Terbuang yang sudah ada. Popup Ajukan memakai pola konfirmasi singkat dari Opname. Popup Tolak dan Setujui memakai susunan kepala, isi bergulir, dan kaki dari Hub Popup keputusan. Batal saat Perbaiki memakai dialog “Buang perubahan?” yang juga dipakai Faktur cek harga. Hapus dan Void tetap memakai dialog bersama.

Angka stok, daftar, kartu, dan detail menyegarkan diri lewat jalur `ssn:mutasi-ck`. Gangguan jaringan saat keputusan meninggalkan dialog terbuka dengan pesan dan tombol untuk mencoba lagi. Jika keputusan sudah diproses di tab lain, detail dimuat ulang dengan status terbaru.
