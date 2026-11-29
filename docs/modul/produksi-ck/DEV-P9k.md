# DEV P9k · Hak Acuan Packing

| Tindakan | Owner dan Manager | Inventory |
| --- | --- | --- |
| Buat dan ubah Acuan Packing | Ya | Ya |
| Atur satuan kemasan | Ya | Ya |
| Hapus Acuan Packing | Ya, bila belum dipakai | Tidak |
| Cetak dari detail tersimpan | Ya | Ya |

Akses buat/ubah dipisah dari hapus. Pembatasan hapus diperiksa saat menampilkan tombol, membuka dialog, dan menjalankan aksi. Status packing mengikuti aturan P9f. Nonaktifkan dibatasi ke Owner dan Manager, sedangkan penyuntingan packing nonaktif dapat mempertahankan atau mengaktifkan statusnya. Penghapusan bahan dalam komposisi mengikuti hak ubah Acuan. Penghapusan satuan mengikuti aturan satuan yang belum dipakai.

Bilah Inventory memakai `BilahAcuan` yang sudah dipakai Owner dan Manager di layar yang sama. Di mode Lihat, urutannya Cetak lalu Ubah. Di mode Ubah, urutannya Batal lalu Simpan. Form dan dialog satuan memakai komponen yang sudah dipakai di Acuan Packing.

Cek silang P9f (`d31ac77`) memakai peran Inventory di Supabase lokal. `ck_simpan_acuan_packing` menerima tambah dan ubah. `ck_atur_satuan_kemasan` menerima tambah, ubah, dan hapus satuan yang belum dipakai. `ck_hapus_acuan_packing` menolak dengan `42501 AKSES_DITOLAK`. Transaksi uji dibatalkan. Cabang P9f tidak memerlukan koreksi.
