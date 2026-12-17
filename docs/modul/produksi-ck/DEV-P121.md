# DEV P121 · Pengambilan barang dan Surat Jalan

## Pengambilan barang

PO dan Faktur memakai kartu rincian dan kontrol jadwal yang sama. Jadwalkan ulang memakai blok tanggal yang sama dengan formulir. Mode Otomatis menampilkan tanggal lengkap dan sumber rute atau panel peringatan. Mode Manual tetap memvalidasi tanggal lewat aturan yang berjalan. Kartu baca memberi label pada tanggal, mode, tujuan, dan catatan serta menyatukan status dan tautan dalam satu baris bersekat.

Dialog Sudah diambil dan Barang di Checkpoint menampilkan tiga kolom yang membungkus dan bergulir di area isi. Kepala dan footer mengikuti pola dialog Periksa Foto dan pola pratinjau di Hub. Batal atau Tutup menerima fokus awal sesuai jenis dialog. Fokus dikembalikan ke pemicu baris ketika masih tersedia. BuktiLogistik tetap menangani pilihan foto, kompresi, pratinjau, dan galat. Lokasi, konfirmasi luar jadwal, dan kewenangan tetap memakai jalur lama. Pola segmen tetap mengikuti warna tema aplikasi sesuai batas P123.

## Surat Jalan

Cetak browser, cadangan cetak browser di HP, PDF Bagikan, dan PDF WA memakai posisi dan pembungkusan dari `tataSuratJalan`. Kertas putih 80 mm berisi 78 mm. Logo asli 720 × 268 dipakai selebar 22 mm. Tinggi dihitung sampai garis potong. Browser menerima aturan halaman bernama dengan dua ukuran dan tambahan 1 mm untuk pembulatan. PDF Bagikan dan WA memakai ukuran dari tata letak langsung. Nama barang serta satuan bersumber dari nota tersimpan. Pencocokan katalog untuk memisahkan varian mengikuti perilaku yang sudah ada.

Dialog Cetak memakai pola AlertDialog dan pilihan awal Nota Penjualan A4. WA memakai LampiranWhatsApp dengan pilihan awal Nota A4. Ukuran tombol WA diatur pada pemanggil Penjualan melalui penanda halaman. Kertas cetak monokrom mengikuti acuan thermal pada kedua tema.

[Hub Design System](../../panduan/design-system/index.html) · [Panduan uji CK](PANDUAN-UJI-TIM-CK.md) · [QA dan bukti](QA-P121.md)

## Sisa untuk PM

- Tes lama `tests/p98-jadwal-po.spec.ts` baris 81 dan 130 diselaraskan dengan tampilan tanggal lengkap. Label, tanggal lengkap dengan hari, dan teks sumber rute kini diperiksa terpisah. Cakupan tidak berkurang. Izin Orchestrator.

- Selaraskan keputusan 204 di PRD CK baris 1569 dan catatan printer di STATUS baris 31. LOCK P121 menetapkan XP-D4601B, kertas menerus 80 mm, isi 78 mm, logo asli 22 mm, satu halaman dinamis, dan format sama untuk PDF WA. Aset PDF P12f 100 × 150 mm adalah arsip. [PRD CK](PRD.md) · [STATUS](../../STATUS.md)
- Periksa hasil CI pada SHA cabang yang dilaporkan. Alur Majoo dan uji perangkat fisik dicatat di QA.
