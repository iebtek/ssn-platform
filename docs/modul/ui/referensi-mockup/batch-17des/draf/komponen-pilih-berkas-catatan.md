# Pilih berkas · usulan untuk Hub

Draf untuk review Owner. Acuan awal gambar 547, `design-system/index.html` dan `design-system/tombol-aksi.html` dari salinan bersih `origin/main` pada brief 17 Desember 2026.

## Rancangan

- Tombol **Pilih berkas** berikon klip mengikuti peta tombol sekunder Hub, dengan tinggi 36 px, radius 8 px, teks 13 px, ikon 14 px dan bayangan `shadow-xs`. Kontrol membuka pemilih berkas perangkat melalui isian tersembunyi.
- Keadaan awal menampilkan **Belum ada berkas**. Setelah terpilih, nama berkas tampil satu baris dan bisa diketuk untuk melihat nama lengkap. Tombol **Hapus berkas** mengosongkan pilihan dan mengembalikan fokus ke **Pilih berkas**.
- Keadaan galat memberi alasan dan cara memperbaiki pilihan. Keadaan nonaktif meredupkan kontrol dan menguncinya. Contoh dialog Bayar memakai JPG, PNG, WebP atau PDF, maksimal 4 MB. Draf memeriksa ukuran sebelum berkas diproses. Aplikasi asal dapat mengecilkan foto sebelum memeriksa batas ukuran hasilnya.

## Hub

- Kontrol lengkap pemilih berkas, termasuk ikon klip untuk **Pilih berkas**, teks keadaan dan galat di bawahnya, merupakan **usulan untuk Hub**. Tombol garis sekunder dan ikon Hapus mengikuti komponen Hub yang sudah tersedia.

## Bukti dan batas uji

- Bukti terang dan gelap untuk laptop 1280×720 dan HP emulasi 360×800 ada di `bukti/d-pilih-berkas-*.png`. Pemakaian di dialog Bayar ada di `bukti/d-pembayaran-dialog-*.png`.
- Browser diuji dengan berkas contoh PDF, format yang tidak didukung dan ukuran di atas 4 MB. Bukti PNG menampilkan isi halaman. Jendela pemilih berkas sistem operasi dan HP fisik berada di luar cakupan tangkapan.
