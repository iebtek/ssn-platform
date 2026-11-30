# Skema database CK Fase 2 (Produksi dan Penjualan) — FINAL

> Ditulis PM, 29 Nov 2026 (owner 3 A). **Status: FINAL 30 Nov 2026**: owner OK semua prototipe fase 2, P9a selesai, T4 audit ditunda owner (menyusul sebagai migrasi terpisah). Bagian 1–8 = rancangan dan riwayat keputusan; **bagian 9 = keputusan final dan urutan kerja**, menang bila bentrok dengan bagian sebelumnya.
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
| T6 | **Siapa boleh membuat/mengubah Acuan Packing?** Draf bagian 1 dan P9f: Owner, Manager, Inventory. Prototipe `acuan-packing/page.tsx:46`: hanya Owner/Manager. PRD tidak menyebut. | ✅ **Diputuskan owner 29 Nov (1 B, PRD 203)**: buat/ubah Owner, Manager, Inventory; hapus tetap Owner/Manager. Sesuai P9f. Prototipe `acuan-packing` disesuaikan (P9k). |

## 7. Masukan audit P9g (29 Nov) — dimasukkan ke rancangan final

Sumber: `AUDIT-FASE2-PROTOTIPE.md` bagian "Masukan untuk skema database fase 2". Usulan PM berikut berlaku saat skema difinalkan (setelah owner OK prototipe + bahasan audit T4).

| # | Masukan | Usulan PM |
|---|---|---|
| 1 | Rencana: prototipe = satu dokumen per tanggal berisi beberapa produk (PRD 161/191), draf = satu nomor per produk. | **Ikuti prototipe**: `ck.rencana_produksi` = kepala per tanggal (nomor cetak bersama), `ck.rencana_baris` = produk/versi/batch/pic/prioritas. Unik (tanggal, produk). Log merujuk `rencana_baris_id`. Void sebagian hanya baris yang belum dimasak. |
| 2 | Packing: tanggal/PIC bercampur dengan baris varian; QC dan foto hanya menunjuk Log. | Tambah `ck.log_packing_kejadian` (id, log_id, tanggal, pic, jumlah_terbuang, catatan_qc). `log_packing` (baris varian) dan `log_foto_qc` (1–3 foto) merujuk kejadian. Dokumen Gagal QC otomatis dan mutasi stok juga merujuk kejadian. |
| 3 | Dokumen Gagal QC lintas barang. | Stok Terbuang otomatis boleh berisi varian dan hasil belum dikemas. Validator foto manual dikecualikan bila foto QC kejadian sudah ada. Foto privat, hak lihat sama dengan Stok Terbuang. Koreksi/Void hanya lewat Log, atomik. |
| 4 | Harga Aktif vs Diganti, snapshot packing. | Sesuai P9f: Draf dan Aktif membaca harga sekarang, Diganti membaca salinan saat aktivasi. Log menyimpan snapshot per tahap (harga bahan masak, modal belum dikemas, komposisi + harga bahan packing) supaya koreksi/Void membalik nilai lama persis. |
| 5 | Hasil sampingan tanpa resep vs aturan "sumber harus Aktif". | Pengecualian: produk hasil sampingan boleh jadi sumber tanpa versi Aktif, modal Rp0. Log menyimpan id + qty sampingan. Tidak muncul di pemilih Rencana. |
| 6 | Impor resep belum rinci. | Ikuti kontrak DEV-P9c + RPC `ck_impor_resep_draf` P9f (kunci upsert = produk + Draf, laporan dibuat/dilewati/perlu_tinjau). Varian tanpa isi/komposisi masuk sebagai usulan Kemasan jual yang wajib diisi owner sebelum Aktifkan. |
| 7 | Pembeli: filter Aktif, hapus, snapshot WA. | FK `penjualan.pembeli_id` ON DELETE RESTRICT (Pembeli yang dipakai hanya bisa dinonaktifkan). Nota baru hanya Pembeli aktif. Nota lama tetap tampil. Nama + telepon di-snapshot saat Final untuk cetak/WA. |
| 8 | Harga acuan server, override, hak Packing. | Harga master dibaca server saat Simpan dan Final (bukan dari klien). Inventory: `harga` dipaksa = master. Owner/Manager: override dicatat `harga_diubah` + `diubah_oleh`. Hak Acuan Packing → T6 (diputuskan, PRD 203). |
| 9 | Cut-off dan Telat Input per tahap. | Waktu simpan per mutasi = `kartu_stok.dibuat_pada`. Tanggal mutasi: masak = tanggal Log, packing = tanggal kejadian, QC = tanggal kejadian, Penjualan = tanggal Nota. Aturan T3 dipakai per barang per mutasi. Void membalik dengan tanggal asli (Telat Input dihitung ulang). Tambah uji tanggal sama dan dokumen sebelum Tanggal Mulai Stok. |
| 10 | View fase 2 + Beranda. | `ck_daftar_stok` diperluas: induk (belum dikemas) punya kunci Detail Stok sendiri, varian menjorok dengan saldo sendiri, kolom Hasil Produksi/Pakai Produksi/Terjual. `ck_beranda()` diperluas saat integrasi menggantikan bagian [Contoh]: produksi hari ini, belum dikemas, kurang untuk rencana, penjualan, waste. |

**Catatan urutan migrasi:** cabang P9f (ditahan) memakai stempel `20261130000100/200`. Bila ada migrasi lain yang lebih dulu masuk `main` dengan stempel lebih baru, berkas P9f harus diberi stempel baru saat digabung (`supabase db push` menolak migrasi yang disisipkan sebelum yang terakhir).

## 8. Keputusan owner atas pertanyaan DEV-P9m bagian C (1 Des 2026)

PM meringkas 9 pertanyaan. Butir 2 (cakupan audit 190/193) dan 9 (skenario responsif lama) diputuskan PM: **A** (tinjau per layar; skenario mengikuti aturan terbaru). Owner menjawab 7 sisanya **semua A**:

| # | Pokok | Keputusan |
|---|---|---|
| K1 | Inventori Stok induk–varian (189) | Tiru pola Harga Produk: baris induk, varian menjorok di bawahnya, induk punya Detail Stok sendiri (sesuai masukan audit #10). Prototipe lebih dulu: P9u. |
| K2 | Selisih impor (96/13 vs 99/16, Bumbu Kuah Creamy Kerry) | Dicek satu per satu memakai laporan pembaca saat integrasi. PM menunjukkan nama yang hilang/berbeda ke owner (hanya nama dan jumlah). |
| K3 | Patokan uji modal (1150, S2) | Excel yang sudah diverifikasi owner. Owner mengirim modal per porsi + satuan untuk 2 produk lagi selain Bumbu Kencur (Rp817,0495) di chat. Dana Cair memakai contoh PRD (Rp60.762 → Rp49.030,56). |
| K4 | Hasil lebih dari standar (+875, 1154/1155) | Tampil terpisah dari Waste, tanpa chip waste, mis. "Lebih dari standar +875 g". Contoh posisi di Log dibuat sebagai prototipe dan ditinjau owner sebelum digabung. |
| K5 | Resep tanpa hasil standar (skenario 7) | Tetap wajib hasil standar > 0 sebelum Aktifkan. |
| K6 | Modal versi Aktif (1173, skenario 37) | Aktif mengikuti harga bahan terkini; Diganti membeku dengan harga saat diganti (sesuai P9a/P9f). PRD 1173 diselaraskan. |
| K7 | Cari Acuan menurut bahan (1177, skenario 49) | Pertahankan kotak Cari yang ada; ringkasan bahan per baris tidak ditambahkan. |

Sisa sebelum skema final: OK owner atas prototipe fase 2 (termasuk P9v/K4) dan angka modal 2 produk (K3). T4 (audit & rekam kinerja tim) ditunda owner 30 Nov sampai waktu tak ditentukan; skema dirancang tanpa T4 dan audit menyusul sebagai migrasi terpisah.

## 9. Rancangan final (30 Nov 2026)

Owner 30 Nov: semua prototipe fase 2 OK, PM langsung merancang database. K3 (angka modal 2 produk tambahan) tidak menahan skema: tes memakai Bumbu Kencur (Rp817,0495) dan Dana Cair (Rp60.762 → Rp49.030,56) dulu; dua angka owner ditambahkan ke tes saat dikirim.

### 9.1 Dasar yang sudah dibangun
Cabang `codex/p9f` (Acuan) dan `codex/p9l` (Rencana dan Log, berisi P9f) sudah menerapkan bagian 2–4 untuk Acuan, Rencana, dan Log, termasuk masukan bagian 7 butir 1–6 dan 9: Rencana = kepala per tanggal + `rencana_baris`, `log_packing_kejadian` + foto QC per kejadian, snapshot harga per tahap, hasil sampingan modal Rp0, Telat Input per barang per mutasi, penulis tunggal `ck.catat_pergerakan`. Kontrak RPC: `DEV-P9f.md` dan `DEV-P9l.md`. Keduanya **dipakai apa adanya** kecuali penyesuaian 9.2.

### 9.2 Penyesuaian wajib saat P9f + P9l masuk `main`
| # | Penyesuaian | Alasan |
|---|---|---|
| a | Stempel ulang semua migrasi P9f/P9l menjadi `20261201000100`–`20261201000600` (urutan sama). | `main` sudah punya `20261129000600`; `db push` menolak migrasi yang disisipkan sebelumnya. |
| b | Buang `alter table ck.bahan add column bisa_dijual` dari migrasi Acuan. | Kolom sudah dibuat P9z (`20261129000400`). |
| c | `ck.waste_produksi` mengembalikan juga `lebih` = hasil − standar bila positif. Waste tetap ≥ 0. Rincian `ck_log_produksi` mengeluarkan `lebih_dari_standar`. | K4 / P9v: "Lebih dari standar +875 g" tampil terpisah dari Waste. |
| d | View `ck_stok_terbuang` mengeluarkan rujukan Log (id + nomor LP) untuk dokumen Gagal QC otomatis. Kolom `barang` (P10a) memuat nama produk/varian. | P9i: dokumen QC tampil di daftar Stok Terbuang dengan tautan balik ke Log. |
| e | Rincian `ck_rencana` mengeluarkan alasan, pelaku, dan waktu Void per baris. | P9x/P9y: dialog dan riwayat Void Rencana sebagian. |
| f | Koreksi masak (P9i): berat sebelum bawaan = takaran resep × batch, koreksi menulis selisih. Pastikan ada tes pgTAP-nya. | P9i "Ubah hasil masak". |
| g | `ck.aturan_stok_produksi.mulai` dibiarkan kosong di migrasi; diisi saat cut-off hari-H. | DEV-P9l. |
| h | Pemeriksaan "produk pernah dipakai" (`ck_hapus_produk`) ikut memeriksa `penjualan_baris` setelah 9.3 masuk. | PRD 178. |

### 9.3 Yang belum dibangun
| Area | Isi | Dasar |
|---|---|---|
| Penjualan | Tabel `ck.harga_jual`, `ck.riwayat_harga_jual` (trigger, hanya tambah), `ck.penjualan`, `ck.penjualan_baris` sesuai bagian 3. Snapshot nama + telepon Pembeli saat Final. FK Pembeli `ON DELETE RESTRICT`; Nota baru hanya Pembeli aktif. Harga master dibaca server saat Simpan dan Final; Inventory dipaksa = master; Owner/Manager boleh ubah dengan `harga_diubah` + pelaku. Final = mutasi **Terjual** lewat `ck.catat_pergerakan`; Void membalik dengan tanggal asli. Stok minus boleh dengan peringatan. Katalog jual = Varian aktif + bahan `bisa_dijual` (Sub Produk dan stok belum dikemas ditolak). RPC bagian 4. View `ck_harga_produk` (berkelompok per induk, PRD 189) dan `ck_penjualan` (dengan kolom `barang` seperti P10a). | PRD 180–189, 199; bagian 7 butir 7–8 |
| Inventori Stok | `ck_daftar_stok` diperluas: induk (belum dikemas) punya Detail Stok sendiri, varian menjorok dengan saldo sendiri, kolom Hasil Produksi / Pakai Produksi / Terjual. Detail Stok produk: Pergerakan Stok + harga modal; Riwayat Harga Beli hanya untuk bahan. | K1, P9u, bagian 7 butir 10 |
| Beranda | `ck_beranda()` mengganti bagian [Contoh]: produksi hari ini, belum dikemas, kurang untuk rencana, penjualan, waste. | Bagian 7 butir 10 |
| Impor resep | Jalankan `ck_impor_resep_draf` di Staging dengan data P9c (28 Draf + 10 varian kemasan). Laporan untuk owner hanya berisi nama dan jumlah (K2). | T1, K2 |

### 9.4 Urutan kerja
| Gelombang | Brief | Agent | Isi | Tergantung |
|---|---|---|---|---|
| 1 | **P11a** | C#1 | Konsolidasi P9f + P9l ke `main` dengan penyesuaian 9.2. Database saja; layar tetap prototipe. | — |
| 1 | **P11b** | C#3 | Database Penjualan (9.3 baris Penjualan). Database saja. Stempel `20261201001000` ke atas. | dasar `codex/p9l`, lalu rebase ke P11a |
| 2 | P11c | C#1 | Sambung layar Acuan Produksi + Acuan Packing ke RPC, impor resep Staging, laporan K2. | P11a di `main` |
| 2 | P11d | C#2 | Sambung layar Rencana + Log Produksi (+ dokumen Gagal QC di Stok Terbuang). | P11a di `main` |
| 2 | P11e | C#3 | Sambung layar Harga Produk + Penjualan. | P11b di `main` |
| 3 | P11f | menyusul | Inventori Stok induk–varian, Detail Stok produk, Beranda. | P11a + P11b |

Setelah gelombang 3: lencana "Prototipe" hilang dari semua menu fase 2, lalu uji tim CK fase 1+2 (langkah 17), rilis note, dan Prod.
