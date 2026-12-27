# DEV P176-B · Purchase Order Outlet

## Keputusan Owner 28 Desember 2026

- Finance boleh Kirim WhatsApp untuk PO final pemasok luar seperti di CK. Gerbang untuk aksi tulis Finance menolak permintaan.
- Cetak A4 berlaku setelah Final, termasuk Void. Draf tidak menampilkan aksi atau lembar cetak untuk peran mana pun.

## Penerapan

- Outlet → Pengadaan → Purchase Order memakai TabelCK, BilahFilter dan pagination seperti Supplier Outlet. Kepala detail dan bilah aksi mengikuti PO CK. Tabel barang memakai TabelGeser dan isian bersama. Pemilih barang mencari nama atau SKU tanpa kolom SKU atau filter kategori. Form mengikuti urutan mockup, dengan kartu Pengambilan dari PO CK sebelum Catatan. Outlet tujuan pada form baru terpisah dari filter navbar.
- Cetak memakai tabel pembelian bersama, kop Seblak Ngambek, dan identitas Outlet. Kirim WhatsApp memakai dialog CK. Nomor tujuan diambil setelah aksi sah dipilih.
- Migrasi `20261227050000_p176b_po_outlet.sql` menambah tabel privat, RPC berizin, penomoran atomik, revisi dan kunci permintaan. Identitas baris bertahan saat baris bahan yang sama disimpan lagi. Harga CK dikonversi di server dari Harga Produk, dan harga pesanan final disimpan sebagai riwayat.
- Penahan hapus mengecek Draf Outlet dengan nomor penghalang. Dialog Supplier milik CK dan Outlet menampilkan rute yang sesuai. Dialog Bahan Baku Outlet tetap membedakan saldo dan PO Draf. Perubahan dua dialog disetujui PM.
- Tugas Logistik PO Outlet memakai ID sumber tersendiri dengan alur 2 P139 dan bukti privat. Final dan tugas memakai satu transaksi. Void mengubah status tugas dengan bukti tetap tersimpan. Notifikasi, jadwal ulang, rincian tugas, dan Checkpoint mengenali sumber Outlet.

## Sambungan P176-D

`outlet.purchase_order_terbuka` memuat PO Menunggu/Diproses, umur, jumlah barang, jumlah diterima awal nol, dan rujukan Draf Faktur awal kosong. `outlet.purchase_order_sisa` memakai ID PO/baris dan kuantitas dasar. P176-D mengunci PO saat menerima, memverifikasi outlet/sumber/pemasok/baris/bahan, lalu menghitung sisa dari Faktur Diterima. P176-D menambahkan FK Faktur, perubahan status karena penerimaan, dan penahan Void saat Faktur tertaut masih aktif.

## Sisa untuk PM

Review cabang dan CI setelah push. Sambungan Faktur, penerimaan sebagian/penuh, dan Void Faktur mengikuti P176-D.
