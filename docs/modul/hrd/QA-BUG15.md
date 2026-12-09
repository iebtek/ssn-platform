# QA BUG-15 · Sinkron gambar Google Docs

13 tes unit Google lulus dengan respons tiruan dan ikut dijalankan oleh `pnpm test`. Kasusnya mencakup tiga pengalihan Google, penolakan host luar dan port eksplisit, batas pengalihan, otorisasi sekali setelah 401/403, pesan tanpa URL/query, respons bukan gambar, waktu habis, dan konversi dokumen lain setelah unduhan gagal.

Akun robot dan Google nyata belum diuji. PM dapat mengulang Sinkron sekarang untuk SOP Outlet setelah fungsi terpasang lewat main. Riwayat versi dokumen gagal dan status baris kategori dapat diperiksa pada uji tersebut.

Empat cek pgTAP lokal lulus. Dokumen dengan gambar gagal mempertahankan versi lama, dokumen sukses tetap tampil, file yang sudah hilang tetap ditandai, dan status gagal tersimpan pada kategori yang tepat.
