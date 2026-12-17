# Pengaturan Wallet · catatan draf

Draf untuk review Owner. Acuan awal gambar 550 dan `apps/web/app/_finance/pengaturan-wallet.tsx` dari salinan bersih `origin/main` yang diberikan brief.

## Perubahan desain

- Menu Finance berurutan **Pembayaran Supplier**, **Pembayaran karyawan**, lalu **Pengaturan Wallet**. Petunjuk pengecekan pembayaran tertunda mengarah ke Pembayaran Supplier.
- **Sambungan**, **Akun** dan **Kategori** tampil dalam satu kartu bertab. Banner **Sambungan Wallet terputus** tetap di atas semua tab ketika status Terputus.
- Sambungan menampilkan status yang sedang berlaku, judul teks **Cara menyambungkan**, dua langkah singkat, isian token dan bilah aksi. **Simpan** menjadi tombol utama di kanan; **Putuskan** menjadi garis merah destruktif di kiri dan hanya muncul saat Tersambung. Tiga kartu contoh di samping diganti perubahan keadaan di bagian **Keadaan contoh**.
- Akun dibuka dengan keadaan **Pilih jenis pembayaran dulu**. Setelah memilih **Pembayaran Supplier**, Owner bisa mengubah akun yang diizinkan untuk dialog Bayar supplier. Setelah memilih **Pembayaran Karyawan**, Owner bisa memilih akun Wallet per outlet. Pilihan ini memakai tab garis bawah tingkat kedua di bawah tab Akun.
- Kategori memakai tab garis bawah tingkat kedua **Supplier** dan **Karyawan**, dengan pencarian dan filter Kategori. Untuk Karyawan, baris Biaya admin tetap mengikuti kategori transaksinya.

## Hub

- Ikon colokan pada **Putuskan** adalah usulan penambahan ke peta `ikonAksi` Hub; draf ini tidak mengklaim ikon tersebut sudah menjadi komponen Hub. Label status menggunakan satu ikon di dalam label. Tab Sambungan tidak memakai ikon bantuan.

- Pola yang dipakai meliputi tab bergaris bawah, `WalletTerputus`, `Status`, `TabelCK`, `Pilihan`, `ProductFilter`, saklar akun dan dialog konfirmasi. Tab tingkat kedua mengikuti pola Hub “Tabel di halaman bertab”, dibuat lebih kecil dan tetap terlihat bertingkat di bawah tab utama.
- Perbedaan yang perlu dicatat di Hub ialah Sambungan pindah menjadi tab, lalu Akun dan Kategori memiliki tab garis bawah tingkat kedua. Gaya segmen hitam dihapus dari draf ini. Aturan Akun supplier masih berupa izin akun bersama. Pemetaan akun per outlet berlaku untuk Pembayaran Karyawan.

## Bukti dan batas uji

- Bukti terang dan gelap untuk laptop 1280×720 dan HP emulasi 360×800 ada di `bukti/d-wallet-*.png`. Mencakup tiga keadaan sambungan, Akun sebelum dan sesudah memilih jenis, dua kategori dan contoh akses Finance yang ditolak.
- Uji akses dan perubahan akun, kategori serta sambungan berjalan sebagai simulasi lokal. Token contoh dipakai selama interaksi draf. Pengujian autentikasi aplikasi dan HP fisik berada di luar draf ini.
