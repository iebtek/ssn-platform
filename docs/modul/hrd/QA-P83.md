# QA P83 · Data contoh Staging

| Butir | Hasil uji | Bukti |
| --- | --- | --- |
| 1 | Lulus lokal | Penjaga menolak ref lain dan alamat lain sebelum memanggil database. Tes API tiruan juga membuktikan ref lain ditolak sebelum klien HTTP dibuat. |
| 2 | Lulus lokal | Supabase lokal mengisi 12 karyawan dan lebih dari 700 kejadian absen. Pengisian kedua memberi jumlah yang sama. Untuk Outlet uji, versi contoh berhenti 19 November dan versi lama tetap berlaku 20 November. Jadwal orang di luar daftar tetap NULL dan alasan pemeriksaan absen tetap kosong. Gambar dibaca sebagai JPEG 312 × 72. |
| 3 | Lulus lokal | Setelah `hapus`, jumlah kembali ke awal dan sidik data karyawan lama sama. Supabase Storage lokal membersihkan berkas contoh yang tak dirujuk. Penghapusan data yang sudah memiliki slip resmi atau transfer belum diuji langsung. |
| 4 | Lulus lokal | `cek` memperkirakan satu karyawan terdampak. `isi` tanpa izin membatalkan semua baris. Dengan izin, jumlah dampaknya cocok. Saat dampak nol, isi berjalan tanpa izin. |
| 5 | Lulus baca konfigurasi | Workflow hanya dari main, memakai antrean migrasi dan runner Wallet Staging. Tes API tiruan memeriksa pemilihan kunci server, pemasangan masker sebelum pembuatan klien Storage, serta aksi cek yang melewati Management API. Jalur Staging belum dijalankan. |
| 6 | Lulus lokal | Lima tes Python lokal mencakup penjaga koneksi, klien Management API tiruan, dan uji integrasi Supabase. Fungsi rekap aplikasi dengan tarif uji menghasilkan TF 1, lembur CK, lembur Outlet dan telat berulang. |

`pnpm typecheck`, `pnpm lint`, `pnpm test`, dan `pnpm build` lulus. Lint memberi tiga peringatan di referensi desain yang sudah ada. Alur browser Staging, Wallet, WhatsApp, Google login, dan iPhone asli belum diuji.

Registri dan shift Freelance serta pembeda satu karyawan tanpa rekening ditunda oleh PM. Aturan data repo membatasi penulisan nilai kontak dan rekening sehingga skenario itu dikeluarkan dari uji P83.

Jika ada karyawan lama terdampak, jangan pilih **Tutup periode** untuk November atau Desember saat data contoh masih ada. Penutupan bisa menyembunyikan karyawan itu dari web. Hapus data contoh dulu.
