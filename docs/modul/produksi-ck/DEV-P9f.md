# DEV P9f · Database Acuan

Cabang ditahan sampai prototipe fase 2 disetujui Owner dan skema audit final. Dua migrasi memisahkan perubahan tabel dari fungsi. Layar tetap memakai prototipe.

## Pemetaan produk lama

| Data lama | Hasil migrasi |
| --- | --- |
| Produksi | Produk, dengan ID dan saldo yang sama. |
| Produksi bertanda `disimpan_sebagai_stok` tanpa anak kemasan lama | Sub Produk. Impor resep P9c memberi klasifikasi sumber final untuk produk yang belum terpakai. |
| Kemasan_Ulang | Varian. Induk, ID dan saldo dipertahankan. `acuan_packing_id` mula-mula kosong. Aktivasi mengaitkan varian lama bila satu nama lengkap dan induknya cocok. Nama bentrok ditolak. |
| Dagang atau jenis kosong | Produk nonaktif. `bahan.bisa_dijual` mulai `false`. Pemadanan item yang boleh dijual perlu data yang sudah disetujui. |
| Satuan gram atau gr | g. Kolom satuan lain dan kolom impor lama tetap tersedia untuk kompatibilitas fase 1. |

RPC impor fase 1 tetap menerima label lama. Setelah master punya Acuan atau tautan Acuan Packing, impor lama menolak penimpaan. View fase 1 menyaring produk yang dihapus lunak.

## Contoh RPC

Semua RPC menerima objek JSON. ID berikut ditulis sebagai keterangan tempat isi UUID yang sudah diperoleh dari langkah sebelumnya.

| RPC | Contoh data dan hasil |
| --- | --- |
| `ck_atur_satuan_kemasan` | `{"aksi":"tambah","nama":"botol"}`. Untuk `ubah` sertakan `id` dan `nama`. Untuk `hapus` sertakan `id`. Hasil UUID satuan. |
| `ck_daftar_satuan_kemasan` | `{}` mengembalikan satuan dan jumlah acuan pemakai. |
| `ck_simpan_acuan_packing` | `{"nama":"Botol Uji","satuan_kemasan_id":"UUID satuan","bahan":[{"bahan_id":"UUID bahan","jumlah":1}]}`. Edit memakai `id`. Hasil UUID packing. |
| `ck_hapus_acuan_packing` | `{"id":"UUID packing"}`. Hapus lunak jika tidak ada resep pemakai. |
| `ck_acuan_baru` | `{"nama":"Saus Uji","jenis":"Produk","satuan_hasil":"g"}`. Hasil `produk_id` dan `versi_id` Draf 1. |
| `ck_simpan_draf_resep` | `{"produk_id":"UUID produk","hasil_standar":1000,"biaya_tambahan_pct":5,"baris":[{"jenis_item":"bahan","item_id":"UUID bahan","takaran":900}],"kemasan":[{"acuan_packing_id":"UUID packing","isi":150}]}`. `versi_id` opsional untuk menyunting Draf tertentu. Tanpa ID, RPC mengambil atau membuat satu Draf. |
| `ck_buang_draf_resep` | `{"versi_id":"UUID Draf"}`. Menghapus baris Draf saja dan mencatat status. |
| `ck_aktifkan_resep` | `{"versi_id":"UUID Draf","alasan_perubahan":"Uji versi baru"}`. Hasil ID versi, modal standar, dan peringatan hasil real bila ada. |
| `ck_hapus_produk` | `{"produk_id":"UUID produk"}`. Hapus lunak untuk produk beserta varian yang belum pernah digunakan. |
| `ck_nonaktifkan_produk` | `{"produk_id":"UUID produk"}`. Menonaktifkan produk dan variannya sambil menjaga ID. |
| `ck_impor_resep_draf` | `{"draf":[…],"usulanAcuanPacking":[…]}` dari P9c. Draf tunggal juga dapat dikirim. Hasil penghitung `dibuat`, `dilewati`, dan `perlu_tinjau`. |
| `ck_acuan_produksi` | `{}` daftar produk dan ringkasan versi. `{"produk_id":"UUID produk"}` menyertakan baris, kemasan, dan modal tiap versi. |
| `ck_acuan_packing` | `{}` daftar packing. `{"id":"UUID packing"}` menyertakan rincian bahan. |

## Asumsi sambil menunggu audit

- Hak mengikuti draf skema bagian 1. Inventory dapat menulis Draf dan packing, Owner atau Manager dapat membuat produk, mengaktifkan, mengimpor dan menghapus. Akses tabel baru ditutup dan RPC menguji peran. Mutasi Acuan memakai kunci transaksi bersama untuk menjaga status resep dan graf.
- Jejak awal mencatat waktu dan pelaku buat/ubah serta entri `riwayat_status` untuk transisi. Retensi dan tampilan audit menunggu T4. Hapus produk menguji penggunaan pada buku stok fase 1, resep sumber, dan hasil sampingan. Rencana, Log, dan Penjualan perlu menambah pemeriksaan saat skemanya dibuat.
- Modal berasal dari `ck.stok_saldo.harga_modal`. Perhitungan memakai pembilang/penyebut `numeric` selama penelusuran stok sumber hingga tiga tingkat. Hasil harga dibulatkan ke 12 desimal saat disajikan. Aktivasi menyimpan harga sumber dan modal packing. Draf dan Aktif membaca harga sekarang. Diganti membaca salinan saat versi itu diaktifkan.
- RPC impor mengikat produk master berdasarkan nama yang dinormalkan dan bahan berdasarkan nama serta SKU bila tersedia. Kemasan dengan komposisi lengkap ditautkan. Usulan yang belum sah tetap tersimpan untuk ditinjau. Impor ulang melewati produk yang sudah punya versi atau pernah diimpor, termasuk Draf yang sudah dibuang. Peninjauan manual menyimpan koreksi melalui `ck_simpan_draf_resep` dan `konfirmasi_tinjau: true`.
- Perubahan satuan atau jenis produk dengan riwayat versi, varian tertaut, atau mutasi stok memerlukan rancangan konversi. Nama dan ukuran packing lama tanpa padanan unik perlu peninjauan. Belum ada impor dari Excel asli ke database bersama.
