# DEV P171-A · Produk Outlet

Cabang `codex/p171-a`. C#2 memakai jalur Supabase lokal 2. Merge `origin/main` di `276383a2` mempertahankan contoh Deskripsi dari P169-B dan kedua bagian Design Hub. Pesan pemilih kosong P170 diterapkan pada popup baru agar tetap tampil ketika cabang P170 menyusul. Lima butir awal yang sempat berada dalam satu commit dipisahkan sebelum push pertama. Pohon berkas hasil pengujian tetap identik.

| Audit | Penerapan dan acuan |
| --- | --- |
| 10, 14–15, 20–21, 42, 44 | Penyunting resep bersama mengikuti pemilih centang pada Isi Paket. Pencarian nama/SKU, seleksi lama, dan takaran tetap tersedia. Master Resep nonaktif terlihat dengan statusnya. Tabel resep tetap ada saat kosong, dengan kolom bahan lengket di HP. |
| 12, 18, 23, 33 | Dialog Hapus memakai pola penolakan bersama dan memeriksa pemakai versi berlaku, draf, dan terjadwal. Form Ekstra memakai konfirmasi Buang perubahan sebelum menyalin versi tersimpan. |
| 13, 16–17, 22, 27–30 | Kelompok baru kosong dan panel pilihan bisa dilipat. Tombol Lanjut mengarahkan fokus ke isian yang perlu dilengkapi. Ekstra opsional dan resep kosong bisa dilewati sesuai alur. Langkah outlet menampilkan alasan per outlet dan mengulangnya dalam popup penayangan. |
| 24–26, 48–50 | Form Paket memakai penanda, ringkasan, dan bilah aksi bersama Produk Utama. Lima langkah, Deskripsi, validasi jumlah, harga satuan, hemat, margin, dan modal per outlet. |
| 43, 45–47, 49, 51 | Modal lama dan baru dihitung dari resep masing-masing pemakai di outlet jualnya. Tinggi Harga Kasir dan Harga saluran 36 px sesuai keputusan Owner. Penanda langkah menyebut judul dan keadaan lewat nama aksesibel. |
| 53–54, 57–58, 70–76 | Daftar tetap memakai TabelCK. Galat dan pesan outlet kosong memakai keadaan kosong tabel bersama agar pesan serta Coba lagi muat di HP. Aksi HP memakai AksiBaris yang sama untuk Ubah/Hapus. Popup Atur Kategori memakai deskripsi jenis produk. |

Status terbit Ekstra tetap mengatur kelayakan pemasangan dan jadwal. Label dan saringan daftar memakai versi berlaku Produk Utama, status tampil, dan irisan outlet jual kedua versi. Tombol Terbitkan menjelaskan bahwa kelompok siap dipasang. Penerbitan dan penjadwalan memakai fungsi server yang ada, sehingga perubahan ini tidak memerlukan migrasi. Validasi database yang sudah ada tetap menjadi acuan. Peringatan bahan Paket bersifat informasi sesuai cakupan validasi Paket di database.

Popup jadwal memakai status berlaku dan riwayat terbit yang sudah dikirim server. Cabang sudah pernah berlaku menampilkan perubahan versi. Cabang rilis baru menampilkan keterangan sebelum versi mulai berlaku. Design Hub memuat polanya.

## Asersi lama yang disesuaikan

- Aksi Ubah Produk Utama di HP berpindah dari dua ikon langsung ke menu **Aksi …** dengan item **Ubah**. Laptop tetap memakai ikon langsung. Asersi akses per peran dan harga modal tetap sama.
- Langkah opsional pada alur simpan draf menerima **Lewati** di tempat **Lanjut**. Asersi pembuangan outlet yang sudah tidak layak dan simpan draf setelah jadwal gagal tetap sama.
- Tes baru memeriksa pemilih banyak bahan, penolakan hapus, konfirmasi salin, status dan saringan Ekstra, nama langkah, jumlah paket kosong, tinggi harga, galat dalam tabel, serta dua keadaan riwayat jadwal.
- P14z membuka form lewat **Buat produk ekstra**, pengganti **Buat kelompok ekstra**. Data uji P169 memasang kelompok Ekstra aktif pada Produk Utama yang tampil di outlet yang sama, sehingga tes tetap membandingkan warna lencana tabel dan saringan untuk ketiga status.
