# DEV BUG-91–93 · Bilah galat dan foto Faktur Outlet

Koreksi review dibanding `a0b878ed` memakai temuan 4–6 yang disetujui. PM mengonfirmasi label **Kamera** saat foto kosong sesuai tabel perubahan pada acuan. Design Hub mencatat pola khusus Faktur Outlet.

- **BUG-91.** Form Faktur Outlet memakai `PesanInduk` di dalam `BilahAksi` seperti Purchase Order Outlet memakai bilah bersama untuk total dan tindakan. Baris galat sekarang mengisi lebar bilah di atas total dan tombol. Validasi outlet kosong memakai pesan bilah serta tetap menyorot dan memfokuskan pemilih outlet. Simpan ulang dengan isian yang sama memakai ID permintaan yang sama.
- **BUG-92.** Foto kosong menampilkan **Kamera** dan **Pilih foto** sejajar sama lebar. Pembatalan pemilih tidak mengubah foto. Bila unggah beberapa berkas gagal di tengah, berkas yang berhasil dipertahankan di isian. **Coba lagi** meneruskan berkas yang tersisa.
- **BUG-93.** Pratinjau memakai `GaleriNota` seperti detail Faktur Outlet. Saat ada satu foto, **Ganti**, **Kamera**, dan **Galeri** tampil sejajar di bawah pratinjau dan hapus. Aturan sebelumnya tetap berlaku: **Ganti** tersedia untuk satu foto, tambah sampai lima. Gagal ganti mempertahankan foto lama sampai unggahan pengganti berhasil. Memilih outlet atau jenis nota lain membuang percobaan yang masih tertunda. Menghapus foto di form membuang percobaan yang tertunda.

Perubahan aplikasi hanya di `formulir.tsx` dan `nota.tsx` Faktur Outlet. Komponen bersama Faktur CK, aturan simpan, hak, dan penyimpanan tetap memakai implementasi yang sudah ada.

## Sisa untuk PM

Bukti lokal memakai kamera dan layanan foto tiruan. Batas QA serta skenario yang belum terbukti dicatat di [QA-BUG-91-93.md](QA-BUG-91-93.md).
