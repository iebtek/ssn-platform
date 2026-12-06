# DEV P14z2 — Cek harga revisi 6 Des

- Format Cek harga mengikuti istilah dan tindakan mockup v3. Isian harga memakai InputAngka, kotak Alasan tiga baris mengikuti DialogVoid, dan bilah mengikuti BilahAksi. Pilihan Nota supplier memakai radio dengan panel isian. Ringkasan bulanan Tanpa nota sebelumnya dihitung dari daftar di klien dan dihapus. Label dan filter tetap memakai data Faktur yang sama.
- Progres baca memakai awal baca yang dicatat server dan rata-rata durasi per foto dari 20 hasil berhasil terakhir. Pengambilan status berulang per tiga detik hanya saat masih menunggu dan tab aktif. Pembacaan yang lewat dua kali perkiraan dapat diulang oleh pengisi Faktur dari CK. Hasil upaya lama tidak mengganti upaya yang lebih baru.
- Hasil AI mempertahankan angka, teks satuan, dan total cetak. Satuan berbeda tidak dibandingkan sebagai rupiah per satuan PO. Tanda per baris membedakan tidak ditemukan dari gagal dibaca. Baris sejenis digabung dan harga dibobot menurut jumlah. Jumlah yang dibayar mengikuti penerimaan Inventory.
- AI menerima daftar ID, nama, satuan, dan kuantitas Faktur sebagai acuan pencocokan. Edge mengabaikan ID asing dan RPC menolak penyimpanan ID dari Faktur lain. Pencocokan nama dan satuan tetap tersedia untuk pembacaan lama dan mode Contoh. Pesan untuk hasil terbaca dengan baris yang belum cocok mengarahkan pemeriksaan manual.
- Barang luar PO memakai catatan terpisah untuk menyimpan sumber baris nota, alasan, peran, dan waktu. Harga bayar dan stok baru bertambah saat barang dikonfirmasi. Penolakan terlihat di Cek harga. SQL mengunci Faktur selama perubahan dan menolak bahan dari PO terbuka lain milik supplier yang sama. Saat masih ada konfirmasi, status Perlu cek harga menahan keputusan harga yang disimpan.
- Batal memakai ikon X di komponen bersama dan dialog konfirmasi untuk empat layar yang disebut brief, yaitu Cek harga, Acuan Produksi, Acuan Packing, dan Data Karyawan. Contoh bilah dan peta ikon ada di /gaya. Layar Acuan mengembalikan versi tersimpan ketika editor ditutup.

## Keputusan akhir PM

- Aturan Batal ditambahkan di AGENTS.md tepat setelah aturan Bilah aksi P14t dengan pengecualian khusus dari PM.
- Total bayar layar 3 tetap Rp436.000 sampai Jahe dikonfirmasi. Bilah menyebut barang yang masih menunggu konfirmasi Inventory.

## Regresi CI 47557452365

- Bilah detail Faktur memakai `sedang_baca_nota` dari view. Cetak dan Void tersedia ketika nota mengantre. Keduanya terkunci saat upaya baca terkini aktif. Penyegaran status juga mengambil penanda upaya meskipun status bayar masih Menunggu baca.
- Tautan **Cek harga** pada detail memakai campuran token primer dan warna teks, mengikuti pola kontras tombol aksi destruktif. Pemeriksaan axe tetap menjalankan aturan kontras.
- Dua skenario di `p8a-acuan.spec.ts` memastikan Batal kembali ke detail baca saja. Untuk melanjutkan cek penambahan Packing dan nama satuan di daftar, tes memakai tautan Kembali. Uji angka besar mengembalikan nilai semula sebelum membatalkan.
- `p8h1-filter-cetak.spec.ts` memeriksa bilah detail langsung setelah Batal, sesuai alur P14z2. Cek urutan tombol, Hapus, dan Cetak tetap dijalankan.

## Revisi setelah simpan

- Cek harga memakai `BilahAksi` dan `AngkaBilah` dari layar yang sama. Saat Faktur siap dibayar, tabel dan Total bayar tetap tampil. Tombol **Lihat Faktur** membuka detail dengan ID Faktur dari halaman Cek harga.
- Setelah keputusan tersimpan, status pesan mengikuti hasil pembacaan ulang Faktur dari server. Barang yang menunggu konfirmasi Inventory tetap berada di alur **Perlu cek harga** dan baru masuk Total bayar setelah dikonfirmasi. Pesan penambahan barang diganti oleh pesan hasil simpan.
- Perubahan harga atau Alasan menghilangkan pesan lama. Batal pada **Siap dibayar** memakai dialog **Buang perubahan?** yang sudah ada. Setelah dikonfirmasi, harga dan Alasan dari simpan terakhir pada layar dipulihkan. Bila dari awal masih **Perlu cek harga**, Batal tetap menuju detail sesuai alur awal. RPC rincian hanya mengembalikan alasan status Faktur. Alasan pemeriksaan yang baru disimpan menjadi patokan selama layar Cek harga tetap terbuka.
- Acuan revisi dari PM ada di [mockup setelah simpan](referensi-mockup/mockup-cek-harga-setelah-simpan.html). Bukti HP dan laptop ada di [QA-P14z2](QA-P14z2.md).
