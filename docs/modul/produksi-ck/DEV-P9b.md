# DEV P9b — Sesi berakhir setelah 24 jam

- Pintu sesi bersama mencatat ketukan, ketikan, gulir, serta pembukaan atau kemunculan kembali layar. Waktu terakhir dibagi antartab melalui penyimpanan lokal browser. Penulisan rutin dibatasi sekali per menit. Saat tab ditinggal, waktu aktivitas yang belum tercatat ikut disimpan.
- Catatan memakai ID sesi Supabase. Login baru memulai hitungan baru, sementara perpanjangan token otomatis tetap memakai hitungan sesi yang sama. Pemeriksaan berkala memakai interval satu menit yang sudah dipakai untuk pemeriksaan akses.
- Setelah 24 jam, Pintu menutup tampilan aktif dan memanggil logout Supabase dengan cakupan lokal. Supabase menyebarkan logout ke tab lain dengan sesi yang sama. Bila penyimpanan catatan aktivitas ditolak, aplikasi melewati pembatasan 24 jam untuk tab itu.
- Pesan sesi berakhir mengikuti kotak peringatan yang sudah dipakai halaman Masuk untuk status “belum diundang” dan “akses dicabut”. Tidak ada perubahan pengaturan Supabase. Pemeriksaan izin tetap memakai alur `peran_saya` yang sudah ada.
