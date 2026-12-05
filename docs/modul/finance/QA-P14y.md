# QA P14y — Penyebab hasil baca nota

| Cek | Bukti lokal |
|---|---|
| Klasifikasi dan log | 10 tes Edge dengan fetch tiruan lulus. Cakupan meliputi kunci kosong, foto 404, HTTP 400/401/429/529, max_tokens, refusal, JSON rusak, nol baris, yakin 0,3, dan sukses. Tes memastikan kunci, base64, serta data tambahan di usage tidak ikut log. |
| SQL dan akses | 1.418 cek dalam 35 berkas lulus di port jalur 1. Penyebab tersimpan dan terbaca lewat RPC. Hasil kurang yakin dengan angka sama tetap Perlu cek harga dan dapat dibaca ulang. Tes akses P14b tetap lulus. |
| Angka kurang yakin | Tes domain mempertahankan jumlah dan harga dari hasil lengkap atau sebagian. Baris yang gagal dicocokkan tetap Tidak terbaca. |
| Foto | Jalur unggah yang ada membatasi JPEG ke 1.280 px dan 2 MiB per lembar. Tolok ukur Node untuk konversi lima foto sintetis 2 MiB menghasilkan sekitar 13,34 MiB base64 dalam 1,9 ms CPU. Pengukuran ini mencakup encoding lokal saja. |
| Cek harga | Pesan tiap penyebab, Baca ulang, tanda Cek manual dan status Perlu cek harga diperiksa di Chromium 360/1280 serta WebKit 360. P14y dan regresi P14b lulus 18 skenario dengan satu worker. Skenario lama tanpa penyedia dilewati pada tiga proyek karena runner memakai mode Contoh. Penyebab kunci kosong diuji lewat unit dan respons halaman tiruan. Tangkapan terang menampilkan [berhasil, kurang yakin, dan AI terpotong](qa-screenshot/p14y/) di kedua lebar. |
| Cek kode | Typecheck, lint, dan unit lulus. Build ekspor Webpack lulus setelah Turbopack gagal membuka port internal di lingkungan ini. |

Penyebab nota telur di Staging, respons Claude asli, batas CPU Edge di Staging, dan layar pada iPhone fisik belum terverifikasi.
