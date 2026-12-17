# Data Diri Sensitif

Draf untuk review Owner, 17 Des 2026. Acuan utama `Data diri (Crew)` di mockup HRD lama dan kode `origin/main`.

- **Fakta baseline aplikasi:** `outlet/data-diri/page.tsx` menggabungkan `data.rahasia`, sedangkan RPC `hrd_data_diri` mengembalikan `hrd.rahasia_ringkas` yang memakai `hrd.masker`. Jadi NIK dan nomor rekening Crew sekarang tersamar tanpa tombol buka. Email login belum ditampilkan di layar Crew.
- **Keputusan Owner 18 B:** Data diri Crew menambah tombol mata untuk membaca nilai lengkap milik sendiri. Ini perubahan hak data milik sendiri dan membutuhkan fungsi DB baru; bukan perubahan yang sudah berjalan. Email akun login ikut ditampilkan pada panel data sensitif.
- **Keputusan Owner #538:** Owner dan HRD dapat membuka data tersamar karyawan di detail Data Karyawan. Setiap pembukaan menulis satu entri Riwayat dan memperbarui `Terakhir dilihat oleh` dengan peran pelaku dan waktu WIB. Manager hanya melihat Data kerja dan Akun & akses, tanpa panel sensitif.
- **Crew:** Saat masuk NIK, rekening, dan email login tersamar. Tombol menampilkan atau menyamarkan ketiganya bersama, tanpa menambah jejak atau menampilkan Riwayat.
- Untuk Owner, HRD, dan Crew, pergantian peran, tab tersembunyi, meninggalkan halaman, atau batas dua menit menyamarkan kembali nilainya. Semua data contoh sintetis; versi publik memakai label contoh untuk nilai sensitif.

## Hub dan perbedaan

Kartu informasi, tombol outline 36 px dengan ikon mata 14 px, label status, dan pola isian mengikuti Hub. **Usulan untuk Hub** · panel Data sensitif Crew dengan satu tombol untuk tiga nilai dan penyamaran otomatis. Karena keputusan 18 B mengubah hak data milik sendiri, fungsi server perlu dirancang pada kartu requirement terpisah dan hanya boleh membaca data milik akun Crew tersebut. Pembukaan milik sendiri tidak membuat entri jejak. Tampilan edit, foto KTP, dan rekening e-wallet berada di luar cuplikan.

## Bukti

PNG `bukti/e-data-diri-sensitif-*` yang baru dirender memuat layar Owner, HRD, dan Crew tersamar dan terbuka serta layar Manager tanpa panel pada Chrome headless 1280×720 serta emulasi HP 360×800, terang dan gelap. Uji browser memeriksa tombol mata, pencatatan peran Owner/HRD, pembukaan Crew tanpa jejak, kedaluwarsa dua menit, tab tersembunyi, dan `pagehide`. Fungsi DB baru dan uji HP fisik belum dilakukan.

BilahAksi Crew menempel di dasar area kerja: ringkasan perubahan rekening/NIK di kiri dan Ajukan perubahan di kanan pada laptop; ringkasan di atas tombol pada HP. Owner/HRD memakai tombol mata di panel, tanpa BilahAksi sejenis. Posisi terukur y=719 pada 1280×720 (satu piksel bingkai) dan y=800 pada 360×800, baik tersamar, terbuka, maupun setelah digulir.
