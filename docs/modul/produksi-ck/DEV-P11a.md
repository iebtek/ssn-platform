# DEV P11a — Konsolidasi database Acuan, Rencana, dan Log

Dasar dari `origin/codex/p9l` di `1133e2b`. Enam migrasi, empat berkas pgTAP beserta fixture SQL, dan DEV/QA P9f dan P9l dibawa ke P11a. Kontrak lama tetap berlaku dengan perluasan berikut. Layar fase 2 masih prototipe.

| Skema 9.2 | Penerapan |
| --- | --- |
| a | Migrasi `supabase/migrations/20261201000100_ck_acuan_tabel.sql:1` sampai `20261201000600_ck_log_rpc.sql:1` mengikuti urutan asli. |
| b | `20261201000100_ck_acuan_tabel.sql:1` langsung mengubah master Produk dan memakai kolom `ck.bahan.bisa_dijual` dari P9z. |
| c | `20261201000600_ck_log_rpc.sql:1` mengembalikan `lebih` dari fungsi Waste. Rincian Log menyajikan `lebih_dari_standar` dari hasil real dan standar versi resep yang dipakai Log pada baris 403. Selisih lebih tidak ditambahkan ke waste. |
| d | `20261201000300_ck_rencana_log_tabel.sql:59` mempertahankan semua kolom lama dan `security_barrier` pada view Stok Terbuang. `log_rujukan_id` tetap kolom lama dan `log_rujukan_nomor` ditambahkan di akhir. Array `barang` tetap berurutan dan memuat nama curah serta varian dari master Produk. |
| e | `20261201000300_ck_rencana_log_tabel.sql:9` menambah pelaku dan waktu Void per baris. RPC menulis keduanya bersama alasan di `20261201000500_ck_rencana_rpc.sql:119`, dan rincian memuatnya lewat `to_jsonb(b)` pada baris 153. |
| f | `p9l_produksi.test.sql:149` membuktikan berat bawaan untuk dua batch. Baris 154 membuktikan koreksi mengembalikan selisih. Kasus koreksi naik juga dipertahankan. |
| g | `20261201000300_ck_rencana_log_tabel.sql:55` mempertahankan satu baris pengaturan dengan `mulai = NULL` sampai cut-off operasional. |

Fixture Bumbu Kencur untuk hasil lebih 875 g dipakai dari `produksi-log.json` di `p9l_fixture.test.sql:53`. Fixture sintetis P9c yang tersimpan di repo belum memuat takaran, harga, dan ukuran porsi lengkap untuk membuktikan Rp817,0495 per porsi. Angka itu belum ditambahkan sebagai kasus modal.

### Kompatibilitas dokumen fase 1

Normalisasi satuan produk `gram` dan `gr` menjadi `g` ikut mengalihkan satuan dasar pada draf Opname dan Terbuang di awal `20261201000100_ck_acuan_tabel.sql`. Jika rincian Opname sudah punya kunci `g`, migrasi mempertahankan kedua nilai agar tidak menimpa hitungan. Rincian dokumen final menyimpan satuan asli dari waktu pencatatan.

## Sisa untuk PM

- Butir 9.2h terkait `penjualan_baris` menjadi tanggung jawab P11b setelah tabel Penjualan tersedia. Tanggal cut-off produksi ditetapkan saat hari-H.
