# DEV P24 — Sumber Dokumen per kategori

## Kontrak dan penyimpanan

- Migrasi `20261209001600_hrd_sumber_dokumen.sql` memindahkan kategori teks ke FK. Enam kategori awal mempertahankan ID dokumen, setelan terbit, versi, dan konfirmasi. Nama lama hanya dipakai oleh sinkron kompatibilitas. Dokumen lama yang belum terbit tetap bisa diterbitkan lewat Atur.
- `hrd_sumber_dokumen({})` membaca daftar kategori berurutan. Edge memeriksa peran dan link sebelum memanggil `hrd_simpan_sumber_dokumen`; RPC tulis khusus server memeriksa pelaku sekali lagi. Simpan memeriksa bahwa daftar link yang divalidasi masih berlaku. Riwayat menyimpan perubahan kategori, pelaku, dan waktu. Nonaktif memutus link, menjaga versi dan riwayat, serta melepas dokumen dari Panduan dan hitungan onboarding.
- `dokumen-sinkron` menangani Uji link, simpan kategori, serta sinkron per kategori. Uji link membaca metadata dan daftar saja. Sinkron membaca sampai empat lapis, maksimal 200 Google Docs. Isi kategori disimpan dalam satu transaksi setelah daftar dan isi lengkap. Dokumen hilang ditandai setelah sinkron lengkap. Folder lama tetap dicari dengan nama awal pada kategori tanpa link, kecuali Template SPK. Pengaturan lama dapat dipensiunkan setelah semua link yang dipakai diisi dan diuji.
- Bawaan kategori langsung berlaku bagi dokumen baru. Pengecualian manual bertahan saat bawaan berubah. Perpindahan Drive memakai bawaan baru dan mempertahankan referensi konfirmasi. Menyalakan Wajib membuat konfirmasi saat ini menunggu apabila versi lama sudah pernah dikonfirmasi, sambil mempertahankan catatannya.
- `hrd_daftar_dokumen` hanya mengirim metadata. `hrd_lihat_dokumen({id})` mengirim isi yang tampil, tanggal, dan untuk dokumen wajib jumlah konfirmasi dari karyawan aktif yang cocok. Untuk Template, pratinjau admin membaca versi terbaru dengan data rekaan. Versi dengan kolom tak dikenal ditandai dan versi sah sebelumnya tetap tersedia.
- Izin Manager diterapkan pada grup Komunikasi, penjaga halaman Dokumen/Sumber dokumen, Edge, RPC daftar/atur/pratinjau, dan penyajian gambar privat. Peran lain tetap ditolak di batas server.
- Onboarding membaca kategori aktif sesuai kelompok dan nomor langkah. Langkah kosong tetap menunggu. Peringatan mencakup langkah 2 dan 3 serta memakai nama kategori.

## SPK

Pengisi template menerima sepuluh kolom. NIK dibaca di dalam jalur server yang sudah dibatasi. NIK, tempat dan tanggal lahir, serta alamat harus ada untuk menyusun SPK. Tanggal isi ditulis dalam bahasa Indonesia. Tanggal surat dihitung saat tanda tangan dalam WIB, sementara tanggal mulai pada tajuk tetap ISO. Tanda tangan membandingkan ID versi dan menyusun isi dari data server, sehingga isian klien diabaikan. Template dengan rangkaian 16 digit ditolak sebelum penyimpanan. Isi SPK yang sudah ditandatangani tetap memakai salinan beku.

## Acuan tampilan

- Daftar memakai pola Supplier melalui `TabelCK`, `BilahFilter`, filter kolom, dan pagination bersama. Pada HP mengikuti kartu `DaftarHRD` yang sudah dipakai Dokumen.
- Filter sasaran dialog meniru Dokumen. Pratinjau memakai `IsiDokumen` dari Panduan. Sorotan kolom contoh hanya dipakai di pratinjau Template admin dan dicatat di design system.
- Tes lama diselaraskan pada perubahan yang diminta brief. Manager bisa membuka Dokumen, dokumen langsung terbit dari bawaan, tautan folder hilang, hasil sinkron muncul per kategori, dan server menyusun SPK dari versi template. Fixture SPK melengkapi data diri sebelum tanda tangan. Cek penerbitan, konfirmasi ulang, tanda tangan, salinan, cetak, dan akses tetap diuji.

## Sisa untuk PM

- Tampilan KTP, pencatatan pembukaan salinan, dan cetak SPK Head Office tetap pada kontrak lama sesuai batas yang PM berikan untuk putaran ini. Keputusan tampilan yang menyusul di main perlu diterapkan bersama pencatatan akses sebelum template berisi `{{no_ktp}}` diaktifkan untuk data nyata.
- Uji akun robot dengan sumber Drive nyata, terutama berbagi subfolder dan file Template tunggal. Lokal memakai respons tiruan dan contoh.

## Cara menyiapkan Template SPK

1. Di **Sumber dokumen**, buka kategori bertanda Sumber Template SPK. Tempel link satu Google Docs yang sudah dibagikan ke akun robot sebagai Pelihat, lalu pilih **Uji link** dan **Simpan**.
2. Pakai tabel dua kolom untuk label dan isian. Letakkan `{{no_ktp}}` pada sel nomor KTP. Teks, judul, daftar, tabel dan gambar ikut terbawa. Tebal, miring, perataan, header/footer, tab dan jarak tidak ikut terbawa.
3. Pilih **Sinkron sekarang**, lalu buka ikon mata di **Dokumen**. Periksa sorotan data contoh dan perbaiki kolom tak dikenal di Google Docs sebelum uji tanda tangan.
