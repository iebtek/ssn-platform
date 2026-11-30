# DEV P9l · Database Rencana dan Log Produksi

P9l melanjutkan P9f. Cabang ditahan sampai tinjauan prototipe dan skema audit selesai. Layar masih memakai prototipe.

## Kontrak RPC

Input memakai JSON. Isi tempat bertuliskan UUID dengan ID dari Acuan atau hasil RPC.

| RPC | Contoh input dan hasil |
| --- | --- |
| `ck_simpan_rencana` | `{"tanggal":"2026-11-30","draf":false,"baris":[{"produk_id":"UUID produk","batch":1,"pic":"Tim CK","packing":[{"varian_id":"UUID varian","jumlah":2}]}]}`. Hasil ID kepala dan status. Sertakan `id` kepala saat mengubah. |
| `ck_void_rencana` | `{"id":"UUID kepala","alasan_void":"Rencana berubah","baris":["UUID baris"]}`. Tanpa `baris`, Void mencakup semua baris yang memenuhi syarat. |
| `ck_rencana` | `{"id":"UUID kepala"}` untuk rincian, termasuk sisa dan kebutuhan bahan. `{}` untuk daftar, dengan filter tanggal opsional. |
| `ck_simpan_log_masak` | `{"rencana_baris_id":"UUID baris","tanggal":"2026-11-30","hasil_real":100,"hasil_sampingan_qty":5}`. Untuk Log di luar Rencana gunakan `produk_id` dan `batch`. Gunakan `id` Log untuk koreksi. Setiap elemen `bahan` mengacu ke `urutan` resep dan dapat memuat `berat_sebelum` serta `berat_sesudah`. Hasil memuat ID, modal, waste, sisa, dan peringatan minus. |
| `ck_simpan_packing` | `{"log_id":"UUID Log","tanggal":"2026-11-30","pic":"Tim CK","jumlah_terbuang":0,"baris":[{"varian_id":"UUID varian","jumlah":2,"tidak_lolos":0}]}`. Untuk gagal QC sertakan `catatan_qc` dan `foto` berisi jalur objek JPEG. Sertakan `id` kejadian dan daftar baris packing lengkap saat mengoreksi. Hasil memuat ID kejadian, ID Stok Terbuang bila ada, status QC, waste, sisa, dan peringatan. |
| `ck_selesaikan_log` | `{"id":"UUID Log","catatan":"Uji selesai"}`. Mengubah status Log dan, jika memenuhi syarat, kepala Rencana. |
| `ck_void_log` | `{"id":"UUID Log","alasan_void":"Koreksi pencatatan"}`. Membalik seluruh tahapan beserta dokumen gagal QC dan mengembalikan peringatan stok. |
| `ck_log_produksi` | `{"id":"UUID Log"}` memuat bahan, kejadian packing, foto, sisa, serta tautan dokumen QC. `{}` untuk daftar, dengan filter tanggal opsional. |

## Keputusan implementasi

- Satu kepala per tanggal dan satu baris per produk. Versi disematkan pada baris Rencana. Baris dengan Log tersimpan hanya dapat disertakan lewat `{"produk_id":"UUID produk"}` saat memperbarui kepala dengan baris lain. Void sebagian menyimpan alasan pada baris. Satu Log non-Void per baris. Percobaan masak ulang setelah Void mendapat identitas baru.
- Foto QC disimpan di bucket privat `foto-qc`. Unggah JPEG lebih dulu ke `UUID pengguna/UUID berkas.jpg`, lalu simpan kejadian dengan jalurnya. RPC memeriksa objek yang ada dan menautkannya ke kejadian. Akses baca mengikuti peran CK. Foto tertaut dilindungi dari hapus lewat Storage. Kebijakan retensi dan audit T4 masih terbuka.
- Snapshot harga bahan masak, modal curah saat packing, serta komposisi dan harga bahan packing tersimpan per tahap. Koreksi menulis selisih kuantitas dan tetap memakai snapshot tahap. Tanggal yang sudah tersimpan dikunci. Void menulis kebalikan dengan tanggal efektif semula. Waktu simpan kartu mengikuti transaksi.
- Semua pergerakan menggunakan `ck.catat_pergerakan`. Replay menghitung Telat Input per barang untuk opname final, termasuk tanggal sama. Stok Awal dikecualikan seperti fase 1. Kolom privat `ck.aturan_stok_produksi.mulai` menentukan tanggal mulai, dengan bawaan kosong sampai cut-off operasional ditetapkan.
- Akses RPC mengikuti Owner, Manager, dan Inventory. Transaksi produksi memakai kunci Acuan serta mengambil kunci saldo dalam urutan jenis dan ID. Produk sampingan tanpa versi Aktif bisa menjadi bahan dengan modal nol bila ada resep Aktif yang menghasilkannya. Rencana tetap memerlukan resep Aktif.
- P9f tetap menjadi dasar. Penyesuaian pengecualian hasil sampingan dan referensi penggunaan produk berada di migrasi baru P9l. Bentuk jejak audit lanjutan dan konsolidasi nomor stempel migrasi ditinjau saat skema final.
