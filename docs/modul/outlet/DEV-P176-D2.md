# DEV P176-D2 · Faktur Pembelian Outlet disamakan dengan mockup

## Dihapus dibanding mockup lama
- Tombol **Cek harga** sesudah "Harga sudah dicek" (Keputusan Owner 2). Mockup acuan ikut diubah.
- Tombol **Kembali** di bilah bawah (Keputusan Owner 4). Mockup acuan ikut diubah.
- Teks penjelasan "Mode Contoh" pada progres baca nota (khusus prototipe).
- Tabel geser untuk isian barang di HP, diganti kartu per barang (Konfirmasi Owner 28 Des, butir 1).
- Urut kolom **Nomor**: ada di mockup, belum ada di aplikasi (lihat Sisa untuk PM).

## Ditambah dibanding mockup
- **Hapus Draf** di mode ubah (aturan P14z2).
- Baris **Pengambilan Logistik** di detail (fitur yang sudah ada).
- Cetak A4: blok identitas lengkap, kolom No, dan dua tanda tangan (brief, bagian Cetak).

## Beda perilaku dari mockup
- PO pada dokumen yang sudah bernomor tetap terkunci karena server melarang ganti.

## Keputusan teknis
- Migrasi `20261228010200_p176d2_faktur_outlet_ui.sql`: RPC daftar, detail, dan PO mengirim kolom tambahan untuk layar.
- **Pakai Harga PO/Faktur** (`pakai:"dasar"`): server menghitung harga sendiri, alasan tidak wajib (Keputusan Owner 3).
- Jalur penyesuaian manual: alasan wajib hanya bila harga beda dari harga nota (atau harga dasar bila nota kosong), atau jumlah/satuan beda. Sama dengan aturan CK.
- Cek harga tetap bisa dibuka selagi AI membaca (menampilkan progres), sama seperti mockup.
- `isian.css` milik Purchase Order CK dipakai ulang supaya isian di kartu abu berlatar putih.
- Commit layar disatukan karena daftar, formulir, detail, dan cek harga saling impor.

## Komponen bersama CK yang diubah
- `faktur-pembelian/foto-nota.tsx`: prop `simpanan` untuk tempat simpan foto outlet; lebar khusus hanya bila prop diisi.
- `faktur-pembelian/progres-nota.tsx`: tampilan dipisah menjadi `TampilanProgresNota`.
- `purchase-order/cetak.tsx`: harga kosong tercetak "—".

## Sisa untuk PM
- Foto yatim: bila satu unggahan gagal, foto yang sudah terunggah sebelumnya tetap tertinggal di bucket `outlet-nota` (`apps/web/app/outlet/faktur-pembelian/nota.tsx`). Sengaja dibiarkan (Koreksi 2): izin hapus Storage bisa balapan dengan simpan dan menambah hak akses yang tidak diminta.
- Pola pembulatan float yang sama masih ada di Faktur CK (`apps/web/app/central-kitchen/faktur-pembelian/layar-cek-harga.tsx:141` dan `:234`, `Math.round(harga × jumlah)`). Di luar wilayah koreksi, belum diubah.
- Urut kolom Nomor (`apps/web/app/outlet/faktur-pembelian/daftar.tsx`): `TabelCK` belum mendukung urut. A: biarkan dulu (rekomendasi). B: tambah urut di `TabelCK` atau tabel sendiri seperti `central-kitchen/purchase-order/daftar.tsx`.
- Cetak A4 (`apps/web/app/outlet/faktur-pembelian/cetak.tsx`): brief meminta identitas lengkap dan tanda tangan, mockup hanya beberapa baris teks. A: tetap ikut brief (rekomendasi). B: polos seperti mockup.
