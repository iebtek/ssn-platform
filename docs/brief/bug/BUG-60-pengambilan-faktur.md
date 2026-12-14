# BUG-60 · Ambil barang: asal jadwal dan akses Owner di Faktur

Locked 14 Des 2026 · dikerjakan di [P91](../P91-revisi-uji-alur4.md). Bila berbeda, P91 yang berlaku.

**Cara melihat:** Buka daftar kosong Ambil barang dan formulir Faktur sebagai Owner.

**Hasil diminta / usulan audit:** Terkait BUG-52. Saat ini hanya Purchasing pembuat Faktur dapat menjadwalkan dari formulir. Draf belum muncul. Jelaskan asal data; jangan membuat Faktur atau membuka akses ke dokumen milik orang lain.

**Acuan** (`origin/main` `9985ea03`): `apps/web/app/central-kitchen/purchase-order/pembelian.tsx:149; central-kitchen/faktur-pembelian/pengambilan.tsx:123; head-office/ambil-barang/layar.tsx:158`.

**Tambahan #441:** Di Purchase Order Draf tidak ada panel pengambilan, sesuai `tests/p38-pengambilan-faktur.spec.ts:65–71`. Bedakan lokasi fitur pada Faktur dari kendala akses Owner. Ini perilaku lama sebelum keputusan 10 A.

**Keputusan desain Owner (14 Des 2026, draf untuk review):** Poin 10 A: jadwal hanya di Purchase Order. Draf tidak memicu tugas. PO Final dengan opsi aktif memunculkan satu tugas Logistik. Faktur terkait membaca informasi yang sama tanpa sakelar baru atau tugas ganda. Cakup akses Owner (BUG-52).

**Usulan 8 A, belum izin isi:** uji dahulu dengan satu PO sintetis dan satu Faktur Draf terkait setelah alur baru tersedia. Jangan pakai Faktur Diterima untuk sekadar menampilkan tugas: mekanisme lama memerlukan Diterima agar bisa melapor (`20261210004400_hrd_ambil_barang.sql`), penerimaan dapat masuk Perlu cek/Siap dibayar (`20261207002000_ck_alasan_cek_nota.sql:216`) dan pembayaran supplier merupakan aksi terpisah (`20261207000100_fin_pembayaran.sql:109`). Sebelum data Staging: cek dampak stok, daftar Finance, notifikasi, relasi, dan cara bersih-bersih. Tidak membayar, tidak mengubah izin, perlu persetujuan terpisah.

## Tangkapan

![Tangkapan 438](../../modul/hrd/referensi-kumpulan-bug/alur4-438.png)

![Tangkapan 441 · PO Draf, supplier disamarkan](../../modul/hrd/referensi-kumpulan-bug/alur4-441.png)
