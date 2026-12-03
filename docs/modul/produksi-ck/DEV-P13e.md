# DEV P13e — PO belum difakturkan

- `ck_po_belum_difaktur()` membaca hari Jakarta serta 9 hari sebelumnya. PO berkategori Menunggu/Diproses sebelum periode dihitung terpisah. Urutan tanggal lalu nomor, terlama dahulu. Hak akses CK diperiksa sebelum membaca data.
- Satu baris barang PO dihitung diterima bila akumulasi jumlah dasar dari Faktur Diterima memenuhi jumlah dasar pesanan. Pola ini mengikuti `ck.status_po`. Draf Faktur dipilih dari waktu pembuatan terbaru, lalu nomor Faktur sebagai pemutus seri.
- Segmen saling eksklusif dalam urutan Lama, Ada Draf faktur, Diterima sebagian, Menunggu. Kartu memakai pola Opname hari ini: judul dan panah untuk melipat, pilihan tersimpan per perangkat, daftar bergulir dalam kartu, tabel dengan latar netral. Daftar HP mengikuti tiga baris pada mockup, dengan batas empat baris utuh sesuai PRD 210.
- Buat faktur mengikuti alamat dari PO yang sudah dipakai Purchase Order. Lanjutkan memakai aksi Ubah dari daftar Faktur. Tautan Lihat memasang filter status Menunggu dan Diproses dengan parameter `status` berulang. Reset memakai aksi filter yang tersedia.
- Kartu memuat lagi setelah peristiwa mutasi CK yang sudah dipancarkan oleh simpan, Void, dan hapus Faktur. Pembacaan ulang menjaga kartu sebelumnya sampai respons baru selesai.
- Sesuai persetujuan PM, `KartuRingkasHariIni` menerima angka tanpa pembagi bila `total` tidak diisi dan tampilan kosong khusus bila `kosong` diisi elemen. Opname dan Produksi tetap mengirim pembagi dan pesan kosong teks. `pembelian.tsx` meneruskan satu prop untuk menggabungkan galat pembacaan daftar dan kartu. Tombol Coba lagi memicu kedua pembacaan.

## Sisa untuk PM

- Peninjauan pratinjau dan uji di Safari pada iPhone fisik.
