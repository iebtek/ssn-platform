# Skema database CK Fase 2 (Produksi dan Penjualan) — DRAF

> Ditulis PM, 29 Nov 2026 (owner 3 A: draf dimulai sambil owner mengecek prototipe fase 2). **Status: DRAF**, final setelah (1) owner OK semua prototipe fase 2, (2) bahasan audit & rekam kinerja tim (owner 4 B: dibahas terpisah), (3) P9a selesai.
> Melanjutkan `skema-fase1.md`: prinsip bagian 1 (skema `ck`, baca lewat view, tulis lewat RPC `security definer`, GRANT eksplisit, Void bukan hapus, angka pasti, jejak) **tetap berlaku** dan tidak diulang di sini.
> Aturan bisnis: PRD 160–199 (+ 6.1/6.3 yang tidak diganti). Rumus hitung: `packages/domain/src/produksi/*` dan `penjualan.ts` (P9a), contoh kasus di `packages/domain/fixtures/produksi-*.json` dan `penjualan.json`. Fungsi database wajib lolos contoh kasus yang sama.
> Kolom bertanda *(usulan)* boleh disesuaikan Codex asalkan maknanya sama. Perubahan dicatat di `DEV.md`.

## 1. Hak per peran (Fase 2)

| Tindakan | Owner | Manager | Inventory | Dasar |
|---|---|---|---|---|
| Buka menu Produksi dan Penjualan, lihat harga, modal, dan HPP | ✓ | ✓ | ✓ | PRD 169 |
| Buat dan ubah Draf resep, Acuan Packing, satuan kemasan, kategori | ✓ | ✓ | ✓ | PRD 169, 173, 179 |
| **Aktifkan** versi resep, **+ Acuan Baru** | ✓ | ✓ | ✗ | PRD 169 |
| Hapus / Nonaktifkan Acuan Produksi dan Acuan Packing | ✓ | ✓ | ✗ *(usulan, sama dengan Hapus Bahan Baku keputusan 99)* | PRD 178 |
| Buat, simpan, Void Rencana dan Log Produksi | ✓ | ✓ | ✓ | PRD 160 |
| **Ubah Harga Jual** (menu Harga Produk) | ✓ | ✗ | ✗ | PRD 199 |
| **Harga baris Nota berbeda dari Harga Jual** | ✓ | ✓ | ✗ (terkunci = Harga Jual) | PRD 199 |
| Buat, Final, Void Penjualan; kelola Pembeli | ✓ | ✓ | ✓ | PRD 181, 186 |

Ditegakkan di **fungsi RPC** (cek `peran_saya()`), bukan hanya di layar. Untuk PRD 199: RPC simpan Penjualan menolak `harga ≠ harga_jual` bila peran Inventory; RPC ubah Harga Jual menolak selain Owner.

## 2. Perubahan tabel fase 1

| Tabel | Perubahan | Dasar |
|---|---|---|
| `ck.produk` | `jenis_produk` diganti nilai **Produk / Sub Produk / Varian** (*Dagang* dan *Kemasan_Ulang* tidak dipakai; produk Dagang hasil impor dinonaktifkan). Tambah `acuan_packing_id` (khusus Varian; unik bersama `produk_induk_id`), `dihapus_pada`. `disimpan_sebagai_stok` tidak dipakai lagi (semua Sub Produk punya stok sendiri, PRD 163). `satuan_hasil` = satuan dasar (g, ml, pcs). Varian: satuan = satuan kemasan. | PRD 163, 164, 170, 174 |
| `ck.bahan` | Tambah `bisa_dijual boolean default false` (tanda "Bisa dijual ke Outlet"). | PRD 164, 180 |
| `ck.kartu_stok.kolom_daftar` | Tambah nilai **Hasil Produksi**, **Pakai Produksi**, **Terjual**. | PRD 158 |
| `ck.stok_saldo.harga_modal` | Kini juga untuk produk (belum dikemas, Varian, Sub Produk): rata-rata tertimbang, sama dengan bahan. | P9a "Keputusan PM" |
| `ck.stok_terbuang` | `log_rujukan_id` jadi FK ke `ck.log_produksi`; `otomatis_qc` dipakai. Dokumen otomatis tidak bisa diubah/di-Void langsung, hanya lewat Log. | PRD 171 |
| `ck.kategori` | Tetap; `jenis = 'produk'` dipakai Acuan Produksi. | PRD 173 |

## 3. Tabel baru

### Acuan
| Tabel | Kolom utama | Catatan |
|---|---|---|
| `ck.satuan_kemasan` | id, nama (unik, abaikan besar-kecil huruf) | Popup Atur satuan; hapus hanya bila tidak dipakai (PRD 179). |
| `ck.acuan_packing` | id, kode `AK-nnn` *(usulan)*, nama (≤ 40), satuan_kemasan_id, status, dihapus_pada, + jejak | Tanpa info produk (PRD 170). Hapus ditolak bila dipakai di Kemasan jual mana pun (PRD 178). |
| `ck.acuan_packing_bahan` | acuan_packing_id, urutan, bahan_id, jumlah (per 1 kemasan, satuan dasar bahan) | Modal packing dihitung saat dibaca (harga bahan sekarang), dibekukan di versi resep saat Aktifkan. |
| `ck.resep_versi` | id, produk_id, nomor, status (Draf/Aktif/Diganti), hasil_standar, biaya_tambahan_pct, toleransi_waste_pct (awal 5), hasil_sampingan_id (→ produk Sub Produk tanpa resep, opsional), catatan, alasan_perubahan, berlaku_dari, berlaku_sampai, harga_beku (jsonb: harga sumber + modal packing saat Aktifkan), modal_standar_per_satuan (beku), + jejak | Indeks unik sebagian: **satu Aktif** dan **satu Draf** per produk. Aktif/Diganti tidak bisa diubah. |
| `ck.resep_baris` | versi_id, urutan, jenis_item (bahan/produk), item_id, takaran (satuan dasar), menyusut (bool), catatan | Sumber produk hanya Produk/Sub Produk ber-versi Aktif; putaran dan > 3 tingkat ditolak (cek di RPC Aktifkan). |
| `ck.resep_kemasan` | versi_id, urutan, acuan_packing_id, isi (satuan dasar induk), varian_id (→ `ck.produk` jenis Varian) | Varian dibuat/diaktifkan otomatis saat versi Aktif; nama `"<Produk> <Nama packing>"`. Produk wajib ≥ 1 baris, Sub Produk 0 (PRD 174). |

### Rencana dan Log Produksi
| Tabel | Kolom utama | Catatan |
|---|---|---|
| `ck.rencana_produksi` | id, nomor `RP-YYYYMMDD-nnn`, tanggal, produk_id, versi_id, batch, pic (teks ≤ 40), prioritas, status (Draf/Aktif/Selesai/Void), catatan, + jejak | **Satu nomor per produk**, mengikuti prototipe. Tanggal < hari ini dan batch < 1 ditolak. Terkunci bila punya Log tersimpan. Selesai otomatis bila Log-nya Selesai. |
| `ck.rencana_packing` | rencana_id, varian_id, jumlah | Σ isi × jumlah ≤ batch × hasil standar (PRD 191). |
| `ck.log_produksi` | id, nomor `LP-YYYYMMDD-nnn`, tanggal (masak), rencana_id (kosong = di luar rencana), produk_id, versi_id, batch, hasil_real, hasil_sampingan_qty, pic_masak (teks), status (Dimasak/Dipacking/Selesai/Void), modal_aktual_per_satuan *(harga)*, waste, waste_pct, terbuang_belum_dikemas, status_qc (Lolos/Lolos sebagian/Tidak lolos/kosong), catatan, catatan_qc, catatan_selesai, + jejak | Tanpa Draf (PRD 167). Satu Log per rencana. Pencatat = pengguna login (`dibuat_oleh`). |
| `ck.log_bahan` | log_id, urutan, jenis_item, item_id, takaran_resep (resep × batch), berat_sebelum (yang memotong stok), berat_sesudah (hanya bahan menyusut), harga_modal_saat_simpan *(harga)* | Snapshot harga untuk modal aktual (PRD 6.1 "snapshot harga bahan"). |
| `ck.log_packing` | id, log_id, urutan, tanggal, pic (teks), varian_id, acuan_packing_id, isi, jumlah, tidak_lolos, modal_per_kemasan *(harga)* | Boleh beberapa tanggal. Σ isi × jumlah ≤ sisa belum dikemas Log itu. |
| `ck.log_foto_qc` | id, log_id, urutan (1–3), jalur_storage, dibuat_oleh, dibuat_pada | Bucket privat `foto-qc` *(usulan)*, RLS sama dengan foto Stok Terbuang (PRD 194, pola PRD 157). Wajib ≥ 1 bila ada gagal QC. |

### Penjualan
| Tabel | Kolom utama | Catatan |
|---|---|---|
| `ck.pembeli` | (sudah ada, P8f) | — |
| `ck.harga_jual` | jenis_item (bahan/produk), item_id, harga *(harga)*, diubah_oleh, diubah_pada | Satu harga untuk semua pembeli (PRD 187). Hanya Varian dan bahan `bisa_dijual`. Ubah hanya Owner (PRD 199). |
| `ck.riwayat_harga_jual` *(usulan)* | id, jenis_item, item_id, harga_lama, harga_baru, oleh, waktu | Hanya tambah (trigger). Disiapkan sekarang supaya riwayat tidak hilang; **tampilan dan cakupan menunggu bahasan audit** (owner 4 B). |
| `ck.penjualan` | id, nomor `PJ-YYYYMMDD-nnn`, tanggal, pembeli_id, status (Draf/Final/Void), total *(harga)*, catatan, + jejak | Final = stok keluar (Terjual), Void = kembali (PRD 181). Stok minus boleh dengan peringatan (PRD 182). |
| `ck.penjualan_baris` | penjualan_id, urutan, jenis_item, item_id, satuan, konversi, qty, qty_dasar, harga_jual_master (snapshot), harga, subtotal, harga_diubah (bool) | `harga ≠ harga_jual_master` hanya Owner/Manager. Sub Produk dan stok belum dikemas ditolak (PRD 180). |

## 4. Fungsi tulis (RPC) — garis besar

| RPC *(nama usulan)* | Isi |
|---|---|
| `ck_simpan_acuan_packing`, `ck_hapus_acuan_packing`, `ck_atur_satuan_kemasan` | PRD 170, 178, 179 |
| `ck_acuan_baru` (Owner/Manager) | Membuat `ck.produk` + Draf versi 1 (PRD 162). Nama kembar ditolak. |
| `ck_simpan_draf_resep`, `ck_buang_draf_resep` | Draf diambil dari salinan Aktif; ketukan kedua tidak membuat Draf kedua. |
| `ck_aktifkan_resep` (Owner/Manager) | Validasi P9a1 (bahan tanpa harga, alasan, kemasan jual sesuai jenis, putaran ≤ 3 tingkat), bekukan harga, Aktif lama → Diganti, buat/aktifkan Varian. |
| `ck_hapus_produk` / `ck_nonaktifkan_produk` | PRD 178: hapus hanya bila belum pernah dipakai. |
| `ck_simpan_rencana`, `ck_void_rencana` | PRD 191. |
| `ck_simpan_log_masak` | Mutasi bahan masak keluar + hasil masuk + hasil sampingan (P9a2). Ubah angka → baris selisih. |
| `ck_simpan_packing` | Mutasi packing + Stok Terbuang otomatis Gagal QC + validasi catatan/foto QC. |
| `ck_selesaikan_log`, `ck_void_log` | Void membalik semua mutasi Log dan mem-Void Stok Terbuang otomatisnya. |
| `ck_ubah_harga_jual` (Owner) | Tulis `harga_jual` + riwayat. |
| `ck_simpan_penjualan`, `ck_final_penjualan`, `ck_void_penjualan` | PRD 181, 182, 199. |

Semua mutasi stok memakai fungsi buku stok fase 1 yang sama (penulis tunggal `kartu_stok` + `stok_saldo`), supaya aturan "saldo = jumlah kartu" tetap terjaga.

## 5. View baca *(usulan)*
`public.ck_acuan_produksi`, `ck_acuan_packing`, `ck_rencana`, `ck_log_produksi` (+ rincian), `ck_harga_produk` (berkelompok per induk, PRD 189), `ck_penjualan`, serta perluasan `ck_daftar_stok` untuk produk (baris kelompok = belum dikemas, varian menjorok; kolom Hasil Produksi, Pakai Produksi, Terjual).

## 6. Pertanyaan terbuka (diputuskan sebelum final)

| No | Pertanyaan | Usulan PM |
|---|---|---|
| T1 | Impor resep dari Excel? | ✅ **Diputuskan owner 29 Nov (1 A)**: resep diimpor otomatis (pola P3i) sebagai **Draf**, owner cek lalu Aktifkan. |
| T2 | Impor 69 baris riwayat produksi lama? | ✅ **Diputuskan owner 29 Nov (2 A)**: tidak diimpor; waste baru (PRD 171) tidak memakai baseline riwayat. |
| T3 | Log/Penjualan bertanggal mundur | ✅ **Owner 29 Nov (3 A)**, sesuai PRD 6.4 baris 7–8 (keputusan 144/146): Telat Input hanya bila tanggal dokumen ≤ opname final barang itu **dan** disimpan sesudah opname final. Fungsi Telat Input fase 1 diperluas ke mutasi Log dan Penjualan. |
| T4 | Bentuk audit & rekam kinerja tim | Menunggu bahasan owner (4 B). Kolom jejak + `riwayat_status` + `riwayat_harga_jual` sudah menyiapkan dasarnya. |
| T5 | Stok awal produk (belum dikemas, Varian, Sub Produk) saat live | Diisi lewat Stok Opname pertama (pola stok awal fase 1). |
