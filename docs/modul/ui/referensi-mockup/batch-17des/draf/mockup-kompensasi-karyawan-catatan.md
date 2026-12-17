# Pengajuan Kompensasi

Draf untuk review Owner, 17 Des 2026. Dasar desain adalah layar `#komp`, `#menuPeng`, dan `#ajuansaya` di `docs/modul/hrd/referensi-mockup/mockup-hrd-v3-m0-m3.html`, serta gambar `p37/ajuansaya.png`. Kolom dan status dicocokkan dengan `outlet/pengajuan-saya/formulir.tsx`, `bersama.tsx`, `data.ts`, `DEV-P37` dan `DEV-P57` dari `origin/main`.

- Draf menampilkan Kompensasi di grup Pengajuan dan di menu Buat pengajuan untuk Crew outlet maupun Crew CK, termasuk Staff. Formulir lama khusus SPV/Wakil SPV dipakai sebagai arahan tata letak.
- Formulir mengikuti kolom aktif. Tanggal, Yang tidak masuk, Penerima yang terisi sebagai pengaju, dan Alasan. Keputusan Owner: nominal tidak ditampilkan pada formulir Crew. Di `origin/main`, `apps/web/app/outlet/pengajuan-saya/formulir.tsx:183` masih menampilkan `nominal_kompensasi` pada ringkasan `BilahAksi`; menghapusnya di formulir adalah perubahan UI, bukan perubahan nominal atau tampilan HRD/Finance. Kompensasi tidak meminta lampiran di formulir aktif.
- Pengajuan saya menampilkan `Menunggu HRD`, `Disetujui`, `Ditolak`, dan `Ditransfer`. Pengajuan contoh yang dikirim dari formulir masuk ke daftar selama simulasi. Kontrol Contoh kosong menunjukkan cara daftar tampil sebelum ada pengajuan.
- Perubahan akses pengaju tidak mengubah alur persetujuan HRD/Owner dan pembayaran oleh Finance. Pada versi acuan, Manager juga bisa memutuskan di Verifikasi pengajuan, dan Owner bisa mengunggah bukti di Pembayaran karyawan menurut alur DEV-P57. Draf ini tidak mengubah kewenangan yang sudah ada.

## Hub dan perbedaan

Pola Isian, PilihTanggal, Pilihan, BilahAksi, Status, TabelCK, BilahFilter dan IsiTabelKosong mengikuti Hub. BilahAksi berlatar kartu menempel di dasar area kerja. Laptop meratakan kedua tombol ke kanan; HP menampilkan Batal dan Kirim kompensasi sebaris. Kolom Nomor beku, Status kedua dan Aksi menempel di kanan di HP. Daftar contoh belum melebihi ukuran halaman sehingga pagination tidak tampil.

Tab pemilih layar dan tombol Crew outlet/CK adalah kontrol review. **Usulan untuk Hub** · opsi peran terpilih memakai token teks tema sebagai latar, dengan teks putih di tema terang. Tema gelap membalik warna. Tab bergaris memakai gaya Hub. Keputusan menerapkan warna toggle ke layar lain ada pada Owner. Pemilih tanggal, bulan, dan orang memakai data lokal yang dibatasi pada contoh.

## Bukti

PNG `bukti/e-kompensasi-karyawan-*` memuat daftar, keadaan kosong, formulir sebelum dan sesudah terisi pada laptop 1280×720 serta emulasi HP 360×800 dalam tema terang dan gelap. Bukti tambahan memperlihatkan laci Pengajuan HP. Dicek juga warna toggle Crew outlet dan CK di kedua tema, navigasi keyboard, fokus kembali dari pemilih tanggal, tanggal masa depan nonaktif, alasan berisi spasi, pengiriman simulasi, hasil pencarian kosong, tabel digeser, dan teks panjang dibuka utuh dari tabel. Pengiriman, persetujuan, pembayaran dan hak akses server belum diuji karena draf mandiri. Belum diuji di HP fisik.

Bilah terukur pada y=719 untuk viewport 1280×720 (satu piksel bingkai ruang kerja) dan y=800 untuk 360×800, dalam tema terang dan gelap saat formulir kosong maupun terisi.
