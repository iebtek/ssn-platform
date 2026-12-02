# DEV P12b · Format cetak CK

- `LembarCetak`, `InfoCetak`, dan `TotalCetak` memakai susunan contoh Nota dan PO di mockup owner. Lembar A4 memakai warna tetap untuk kertas, teks, kepala tabel, garis, dan label. PO dan Nota memakai tinggi baris dari mockup. Tabel Rencana dan Log memakai jarak vertikal yang lebih rapat untuk dokumen dengan beberapa tabel.
- Nota dari daftar dan detail menyiapkan lembar dari komponen yang sama. Pada cetak dari daftar, sumber cetak tetap terpasang hingga browser mengirim `afterprint`. Faktur memakai alur cetak PO. Stok Opname membuka cetak dari detail tersimpan dan mengambil seluruh baris dokumen.
- PDF WhatsApp menyalin lembar yang sama, memakai ukuran A4, mengulang kepala tabel bila tabel bersambung, dan memberi nomor pada setiap halaman. Cetak browser memakai penghitung halaman dari CSS.
- Format Rupiah bersama memakai nol desimal untuk harga dan nominal biasa, serta maksimal dua desimal untuk modal satuan dasar. Skala HPP per 100 g/ml di Acuan dan Log mengikuti PRD 171. Nilai input dan database tetap memakai angka asal.
- Pesan kosong Atur Produk memakai baris kosong dialog pemilih yang sudah ada. Tautannya membuka daftar Acuan Produksi.

## Sisa untuk PM

- Periksa saat menggabungkan P12a dan P12c. P12b menyentuh baris presentasi modal di `log-produksi/form-log.tsx` dan pemanggilan cetak di `stok-opname/isian-stok.tsx`. Jika bentuk data baris Opname berubah, teruskan data hasil hitung baru ke `stok-opname/cetak.tsx`.
- PO/Faktur menampilkan "Central Kitchen" pada Dibuat oleh, sesuai data yang tersedia untuk cetak saat ini. Nama/peran pembuat lintas pengguna memerlukan data tambahan.
