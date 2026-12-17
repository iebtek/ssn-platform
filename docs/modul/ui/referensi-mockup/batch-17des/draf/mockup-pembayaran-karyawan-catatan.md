# Pembayaran karyawan · catatan draf

Draf untuk review Owner. Acuan awal gambar 544–549 dan salinan bersih `origin/main` dari brief 17 Desember 2026. Data contoh memakai 17 Desember 2026.

## Perubahan desain

- Menu Finance berurutan **Pembayaran Supplier**, **Pembayaran karyawan**, lalu **Pengaturan Wallet**. Riwayat pembayaran masuk ke Pembayaran Supplier.
- Nama **Pembayaran karyawan** muncul di menu Finance, breadcrumb, judul dan tautan dari Periode gaji. Rute aplikasi tetap `/head-office/transfer-karyawan/`, dengan parameter bulan dan tahap yang sama untuk tautan dari Periode gaji. Di draf, tautan berpindah di dalam HTML.
- Kelima tab dibuka pada bulan berjalan. Contoh Desember punya dua tagihan gaji November belum dibayar. **Lihat November** membuka periode sebelumnya dengan filter Belum dibayar pada tab gaji yang memiliki tagihan. Contoh tanpa banner tetap membuka bulan berjalan. Kompensasi memperlihatkan keadaan **Belum ada tagihan** dengan nama tab dan periode.
- **Bayar** membuka formulir berisi penerima, nominal, tanggal TF, biaya admin dan berkas bukti. Bayar aktif setelah berkas valid dipilih. **Ganti bukti** tetap tersedia untuk pembayaran tercatat. Baris Freelance Rp0 menampilkan alasan **Nominal Rp0** langsung di kolom Aksi.

## Hub

- Pola yang dipakai meliputi `TabelCK`, `IsiTabelKosong`, `TeksSel`, `ProductFilter`, `PilihBulan`, `PilihTanggal`, `Status`, `AksiBaris` dan pola formulir dialog. Tabel HP mempertahankan Nama beku, Status bayar di kolom kedua dan Aksi di kanan. Jumlah contoh tiap tab di bawah ambang pagination.
- Perbedaan yang perlu dicatat di Hub ialah nama halaman, **Bayar** yang menggantikan **Unggah bukti**, tombol Bayar nonaktif yang tetap terlihat pada baris Rp0, dan banner informasi gaji bulan lalu. Pemilih berkas dipakai dari draf [Pilih berkas](komponen-pilih-berkas.html).
- Cuplikan Periode gaji hanya memperlihatkan konteks tautan. Kartu memakai gradasi merah 7% dan bayangan kartu ringkasan.

## Bukti dan batas uji

- Bukti laptop 1280×720 dan HP emulasi 360×800 ada di `bukti/d-pembayaran-*.png` serta `bukti/d-periode-gaji-*.png`, terang dan gelap. Dialog juga dirender pada 360×520.
- Uji memakai data sintetis. Bukti render mencakup pratinjau browser simulasi, termasuk tanggal, validasi berkas, fokus kembali, status kosong dan gulir tabel. Pengujian HP fisik dan catatan pembayaran di aplikasi berada di luar draf ini.
