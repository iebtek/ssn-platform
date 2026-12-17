# DEV P124 · Beranda Head Office

- Isi `/head-office/` mengikuti kepala halaman Beranda Central Kitchen dan pola kartu angka serta lencana Beranda CK. Kisi mengikuti mockup final. Laptop memakai empat kolom kartu dan tiga kolom pintasan. HP memakai dua kolom untuk keduanya.
- Kartu memakai komponen Card dan Badge, token gradasi `gradasiKartuRingkas` dan bayangan `shadow-md`. Tombol outline mengikuti komponen Button. Kartu dan pintasan terkunci menampilkan gembok serta alasan akses. Tombol nonaktif tetap punya nama dan deskripsi aksesibel. Hub mencatat pola ini di bagian Kartu divisi dengan satu pintasan.
- Izin memakai path dari `menuItems(areaPeran(peran, teamOutlet, bolehKompensasi))` seperti PintuSesi. Tautan aktif membawa kueri layar tujuan. Purchasing masih memakai Laporan Pembayaran di sidebar pada baseline ini. Pintasan Pembayaran Supplier mengikuti path yang diizinkan dan membawa tab Laporan untuk Purchasing ketika P120 membuka path itu.
- Verifikasi menghitung Menunggu HRD. Maintenance menghitung Perlu validasi. Logistik menghitung outlet terjadwal yang punya catatan Tiba, dengan tanggal WIB dari Checkpoint hari itu. Finance menghitung tagihan Kompensasi dengan `dibayar_pada` kosong untuk bulan WIB berjalan, termasuk tunggakan yang dipilih fungsi baca. Finance memakai satu panggilan Kompensasi khusus.
- Permintaan memakai sesi yang sama saat izin diperiksa. Supabase menerapkan izin server yang sudah ada. Beranda menyimpan angka agregat dan waktu keberhasilan terakhir selama halaman dibuka. Pergantian sesi membersihkan hasil dan membatalkan permintaan lama. Kartu yang gagal dapat tetap membuka layar tujuan.
- Layar yang berubah hanya Beranda Head Office. Navigasi memakai label Dashboard Head Office.

## Sisa untuk PM

- Tinjau bukti browser dan uji Owner di Staging. Regresi dan batas uji lokal tercatat di [QA P124](QA-P124.md).
