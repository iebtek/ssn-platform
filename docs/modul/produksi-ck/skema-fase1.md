# Skema database CK Fase 1 (Stok dan Pembelian)

> Ditulis PM, 26 Nov 2026. **Menggantikan PRD bagian 4.3 untuk Fase 1** (18 tab Sheet → tabel Postgres). Aturan bisnis tetap dari PRD bagian 2, 6, 7, dan 9. Rumus hitung sudah ada sebagai TypeScript di `packages/domain` (P2a), dengan 81 contoh kasus di `packages/domain/fixtures/`.
> Kolom bertanda *(usulan)* boleh disesuaikan Codex asalkan maknanya sama. Perubahan dicatat di `DEV.md`.

## 1. Prinsip

| Prinsip | Isi |
|---|---|
| Skema | Tabel CK berada di skema `ck`. Skema `ck` **tidak** dibuka langsung ke Data API. |
| Baca | Layar membaca lewat **view** di skema yang dibuka API (mis. `public.ck_*` *(usulan)*). View menyembunyikan kolom harga bila `public.boleh_lihat_harga()` salah, sehingga harga **tidak ada di respons jaringan** peran tanpa hak harga (PRD kriteria fase 1, skenario 72). |
| Tulis | Semua perubahan lewat **fungsi RPC** (`security definer`, `search_path = ''`) yang memeriksa peran dan menjalankan aturan stok dalam **satu transaksi**. Tidak ada `insert/update/delete` langsung dari layar ke tabel `ck`. |
| Hak | Tiap tabel dan fungsi butuh `GRANT` eksplisit, karena project cloud dibuat tanpa akses API otomatis (sama dengan P1). |
| Kunci | Antartabel memakai `id` (uuid atau bigint). Kode yang terlihat orang (SKU, nomor dokumen) disimpan sebagai kolom unik tersendiri. |
| Tidak dihapus | Dokumen dibatalkan lewat **Void**. Data induk "dihapus" dengan tanda `dihapus_pada`, sehingga hilang dari daftar dan pilihan, tetapi riwayat tetap utuh (keputusan 99). |
| Angka | Jumlah dalam satuan dasar: `numeric(18,3)`. Uang dan harga per satuan: `numeric` dengan sedikitnya 12 angka pecahan untuk harga modal (DEV-P2a "Ketelitian"). Pembulatan hanya saat tampil. |
| Jejak | Tiap dokumen menyimpan `dibuat_oleh`, `dibuat_pada`, `diubah_oleh`, `diubah_pada`, `void_oleh`, `void_pada`, dan `alasan_void` (rujukan ke `auth.users`). |

## 2. Hak per peran (Fase 1)

Peran final (owner 26 Nov 2026): **Owner, Manager, HRD, Logistik, Inventory**. PPIC dihapus; tugasnya dipegang Inventory. Area kerja Central Kitchen hanya untuk Owner, Manager, dan Inventory.

| Tindakan | Owner | Manager | Inventory | HRD, Logistik |
|---|---|---|---|---|
| Buka menu Central Kitchen (stok, pembelian, bahan baku) | ✓ | ✓ | ✓ | ✗ (database menolak) |
| Lihat harga beli, harga modal, nilai PO dan Faktur | ✓ | ✓ | ✓ | ✗ |
| Buat dan ubah Bahan Baku, Supplier, dan satuan | ✓ | ✓ | ✓ | ✗ |
| Hapus Bahan Baku dan Supplier | ✓ | ✓ | ✗ | ✗ (keputusan 99) |
| Buat, simpan, dan Void PO, Faktur, Stok Opname, Stok Terbuang | ✓ | ✓ | ✓ | ✗ |
| Kelola undangan dan peran | ✓ | ✗ | ✗ | ✗ (P1) |

`boleh_lihat_harga()` tetap benar untuk Owner, Manager, dan Inventory. Karena semua peran yang boleh membuka CK juga boleh melihat harga, view tetap menyaring harga lewat fungsi itu supaya peran baru kelak aman secara bawaan. Sediakan juga fungsi bantu `boleh_buka_ck()` *(usulan)* untuk RLS.

## 3. Tabel

### Data induk
| Tabel | Kolom utama | Catatan |
|---|---|---|
| `ck.kategori` | id, nama (unik, abaikan besar-kecil huruf), jenis (bahan/produk) | Untuk dropdown "+ Kategori baru" (keputusan 89). |
| `ck.bahan` | id, kode `BHN-nnnn` (dibuat sistem), sku (wajib), nama, kategori_id, monitor (bool), min_stok (satuan dasar), frekuensi_opname (jsonb, aturan ulang seperti kalender, keputusan 89 dan 92), status (aktif/nonaktif), dihapus_pada | Tanpa Jenis bahan, Max, dan Supplier utama (keputusan 89, 100). |
| `ck.bahan_satuan` | id, bahan_id, urutan (1 = satuan dasar), satuan, konversi_ke_dasar, harga_beli *(harga)*, sku (wajib), status | Satuan dasar dikunci sejak bahan pertama kali disimpan (keputusan 93). Satu sampai tiga satuan (keputusan 90). |
| `ck.sku` *(usulan)* | sku (primary key, unik tanpa memandang besar-kecil huruf), pemilik (bahan atau satuan) | Menegakkan **satu daftar SKU unik** untuk bahan dan semua satuan (keputusan 94). Boleh diganti cara lain yang setara. |
| `ck.produk` | id, kode, nama, kategori_id, status, jenis_produk (Produksi/Dagang/Kemasan_Ulang/kosong), produk_induk_id, satuan_hasil, kemasan, konversi_per_kemasan, disimpan_sebagai_stok | Fase 1 hanya kolom ini (PRD 4.3). Kolom resep dan hasil menyusul di Fase 2. |
| `ck.supplier` | id, nama (unik tanpa memandang spasi ujung dan besar-kecil huruf), telepon, alamat, kota, keterangan, status, dihapus_pada | Tanpa nomor rekening (PRD 4.5). Telepon boleh sama (keputusan 95). |

### Dokumen (kepala + baris)
Nomor dokumen berformat `<awalan>-YYYYMMDD-nnn` (PO, FP, SO, ST). Nomor terbit saat dokumen **pertama kali disimpan** (draf atau final), unik, dan tidak dipakai ulang (keputusan 118). Penghitung disimpan di `ck.nomor_dokumen` (awalan, tanggal, terakhir) dan diambil dengan kunci baris.

| Tabel | Kolom utama |
|---|---|
| `ck.purchase_order` | id, nomor, tanggal, supplier_id, status (Draf/Menunggu/Diproses/Diterima/Void), total *(harga)*, catatan, + jejak |
| `ck.purchase_order_baris` | id, po_id, urutan, bahan_id, satuan, konversi, qty, qty_dasar, harga_satuan *(harga)*, subtotal *(harga)* |
| `ck.faktur` | id, nomor, tanggal, sumber (PO/Tanpa PO), po_id, supplier_id, status (Draf/Diterima/Void), total *(harga)*, catatan, + jejak |
| `ck.faktur_baris` | id, faktur_id, urutan, bahan_id, satuan, konversi, qty_dipesan, qty_diterima, qty_dasar, harga_satuan *(harga)*, harga_per_dasar *(harga)*, subtotal *(harga)* |
| `ck.stok_opname` | id, nomor, tanggal, status (Draf/Tersimpan/Void), catatan, + jejak |
| `ck.stok_opname_baris` | id, opname_id, urutan, jenis_item (bahan/produk), item_id, stok_sistem, rincian_satuan (jsonb, keputusan 133), stok_fisik (kosong = belum dihitung), selisih, catatan |
| `ck.stok_terbuang` | id, nomor, tanggal, status (Draf/Tersimpan/Void), otomatis_qc (bool, Fase 2), log_rujukan_id, catatan, + jejak |
| `ck.stok_terbuang_baris` | id, terbuang_id, urutan, jenis_item, item_id, satuan, konversi, qty, qty_dasar, alasan (Kedaluwarsa/Rusak/Gagal QC/Lainnya), catatan |
| `ck.riwayat_status` | id, jenis_dokumen, dokumen_id, waktu, status, oleh, catatan (keputusan 117) |

"Sudah diterima" dan "Sisa" pada Faktur dari PO **tidak disimpan**. Keduanya dihitung dari Faktur final lain atas PO yang sama dengan fungsi `purchaseOrder` (P2a, keputusan 121).

### Buku stok dan turunannya
| Tabel | Kolom utama | Catatan |
|---|---|---|
| `ck.kartu_stok` | id, urutan_simpan (bigint naik), jenis_item, item_id, tanggal, jenis_mutasi, kolom_daftar (Awal/Faktur/Terbuang/Selisih Hitung/Telat Input; kelak Hasil Produksi/Terjual/Pakai Produksi), perubahan (± satuan dasar), stok_setelah, jenis_dokumen, dokumen_id, posisi_id (opname yang menampung penyesuaian), catatan, dibuat_oleh, dibuat_pada | **Hanya tambah.** Baris tidak pernah diubah atau dihapus. Void dan koreksi menulis baris baru (PRD 4.3, keputusan 144 dan 146). Kolom sama dengan baris buku stok di `replayStock` P2a. |
| `ck.stok_saldo` | jenis_item, item_id, saldo, harga_modal *(harga, bahan saja)*, status_stok (Normal/Di bawah Min/Minus), terakhir_opname, diperbarui_pada | **Cache.** Selalu bisa dihitung ulang dari `kartu_stok` dan dokumen. |
| `ck.riwayat_harga_bahan` | id, bahan_id, tanggal, faktur_id, harga_faktur_per_dasar, harga_modal_sebelum, harga_modal_sesudah, selisih, persen_naik, void (bool) | Semua kolom angka *(harga)*. Keputusan 124. |

## 4. Fungsi tulis (RPC) dan aturannya
| Fungsi *(nama usulan)* | Aturan |
|---|---|
| `ck_simpan_bahan`, `ck_hapus_bahan`, `ck_simpan_supplier`, `ck_hapus_supplier` | Validasi keputusan 89–95 dan 99. Hapus ditolak selama data masih dipakai aktif, dan galatnya memuat daftar pemakaian. |
| `ck_simpan_po`, `ck_void_po` | Simpan draf atau final. Status PO hanya dihitung dari Faktur final (keputusan 120). |
| `ck_simpan_faktur`, `ck_void_faktur` | Faktur final menambah stok dan menghitung ulang harga modal rata-rata tertimbang dengan putar ulang (keputusan 124). Void yang membuat stok minus ditolak (keputusan 134). |
| `ck_simpan_opname`, `ck_void_opname` | Opname final pertama sebuah barang yang **belum punya baris kartu stok** dicatat Awal (keputusan 148). Bila barang sudah punya mutasi (mis. Faktur), opname pertamanya dicatat Selisih Hitung, sesuai fixture P2a. Void Opname yang membuat saldo pada tanggal opname atau sesudahnya minus ditolak (`STOK_MINUS`, keputusan 134, owner 26 Nov). Opname berikutnya menjadi patokan dan menghasilkan Telat Input (PRD 6.4). |
| `ck_simpan_terbuang`, `ck_void_terbuang` | Ditolak saat final bila saldo pada tanggal dokumen atau sesudahnya menjadi minus (keputusan 134). |

**Urutan simpan dan dua penyimpanan bersamaan** (menjawab pertanyaan DEV-P2a no. 1): tiap fungsi tulis mengunci baris `ck.stok_saldo` semua barang yang tersentuh dokumen itu (`select ... for update`), diurutkan menurut `(jenis_item, item_id)` supaya tidak saling menunggu (deadlock). `urutan_simpan` di `kartu_stok` diambil setelah kunci didapat, jadi urutan simpan per barang selalu jelas dan sama dengan urutan `events` di P2a.

**Kesetaraan dengan P2a:** hasil fungsi database untuk tiap kasus di `packages/domain/fixtures/*.json` (saldo, baris buku stok, Telat Input, harga modal, riwayat harga, galat) harus sama dengan nilai harapan di berkas itu. Cara menjalankan fixture terhadap database diputuskan Codex di P2b.

## 5. Yang belum masuk skema ini
- Impor awal 122 bahan + satuan + harga modal awal dan 52 produk dari `CK Stock (4).xlsx` (keputusan 142, 143, 148): brief terpisah setelah P2b.
- Email stok menipis tiap 12 jam ke Inventory (keputusan 89): P5.
- Tabel Fase 2 (resep, rencana, log produksi, HPP, penjualan CK): ditulis sebelum Fase 2.

## 6. Keputusan owner
1. 26 Nov 2026: PPIC sempat diputuskan boleh mencatat Opname dan Terbuang, lalu **peran PPIC dihapus** pada hari yang sama. Tugasnya dipegang Inventory. Peran final: Owner, Manager, HRD, Logistik, Inventory.
