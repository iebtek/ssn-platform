# DEV BUG-15 · Sinkron gambar Google Docs

Kode lama menolak seluruh pengalihan dan tidak meminta ulang gambar dengan otorisasi. Dua perilaku itu dapat menyebabkan pesan lama yang hanya menyebut server. Penyebab respons asli SOP Outlet belum diketahui karena Staging hanya memberikan pesan ringkas lama.

Unduhan mencoba tanpa otorisasi lebih dulu. Setiap alamat dicek sebelum fetch. HTTPS saja, tiga pengalihan maksimal, host Google yang terdaftar, tanpa port atau kredensial. Respons 401/403 boleh dicoba sekali memakai token robot yang sudah didapat untuk sinkron. Header otorisasi hanya dikirim ke host Google yang meminta otorisasi. Pesan unduhan menyebut penyebab singkat dan dapat menyertakan hostname atau kode HTTP, tanpa URL atau query.

Jika konversi satu dokumen gagal, Edge Function menyimpan dokumen yang berhasil dan melaporkan dokumen gagal dengan nama dan pesan. Versi lama dokumen gagal dipertahankan. Setelah menulis dokumen yang berhasil, RPC rekonsiliasi menerima semua ID dari hasil baca Drive yang lengkap, termasuk dokumen yang gagal dikonversi. Dokumen yang sudah hilang dari Drive ditandai, sementara versi lama dokumen yang masih ada dipertahankan. Edge mengembalikan daftar lengkap dokumen gagal. Status kategori menyimpan pesan pertama dan jumlah gagal lain sesuai batas 240 karakter yang sudah berlaku. Pada putaran awal ini masih berupa beberapa RPC.

Revisi P32 menyimpan ketiga perubahan dalam satu transaksi kategori. Bila transaksi batal, versi, rekonsiliasi, dan status sama-sama kembali ke kondisi semula. Unggah lampiran privat mendahului transaksi database karena Storage terpisah. Berkas tanpa rujukan akibat transaksi batal tidak diterbitkan. Rincian per dokumen disimpan dan dapat dibuka di Kelola kategori.
