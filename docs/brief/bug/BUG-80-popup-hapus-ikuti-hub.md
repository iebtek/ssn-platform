# BUG-80 · Popup Hapus mengikuti Hub, dan tombol Hapus di detail Bahan Baku serta Supplier (cabang `codex/bug-80`)

**Tujuan:** popup Hapus punya susunan yang sama dengan popup lain, penolakan langsung terbaca sebab dan jalan keluarnya, dan data bisa dihapus dari halaman yang sedang dibuka.

Status: **disetujui Owner 23 Des 2026 (129 A)** atas mockup di bawah, untuk Central Kitchen dan Head Office, sampai Staging. Mencakup [BUG-79](BUG-79-hapus-di-detail-bahan-baku-ck.md). Tanpa Production.

## Cara melihat
1. Central Kitchen, **Bahan Baku**, tekan ikon Hapus pada bahan yang stoknya masih ada. Setelah ditolak judulnya tetap "Hapus bahan baku?", penyebabnya daftar bertitik, tanpa garis kepala dan kaki.
2. Buka detail satu bahan atau supplier: bilah bawah hanya berisi Batal dan Simpan.

## Bacaan
- `apps/web/app/central-kitchen/_bersama/dialog-konfirmasi.tsx` (`DialogHapus`) dan `dialog-keputusan.ts`
- `apps/web/app/central-kitchen/_bersama/induk.tsx` (fungsi `hapus`, `referensi`, `tautanPemakaian`, popup di akhir berkas)
- `apps/web/app/central-kitchen/bahan-baku/{page,form}.tsx` dan `supplier/page.tsx`
- `apps/web/app/central-kitchen/acuan-packing/page.tsx` sekitar baris 200 (contoh Hapus di bilah detail)
- `docs/panduan/design-system/index.html`, bagian `tutup-popup` dan `dialog-keputusan` saja

## Hasil diminta
### A. Popup Hapus (`DialogHapus`)
1. Kepala, isi, dan kaki memakai konstanta `wadahKeputusan`, `kepalaKeputusan`, `isiKeputusan`, `kakiKeputusan` tanpa mengubah isinya, karena dipakai popup lain. Di HP lebar popup = layar dikurangi 32 px, radius 8 px, judul rata kiri dan tidak menabrak X. Hanya isi yang bergulir.
2. **Bisa dihapus:** judul "Hapus <jenis>?"; `dl` identitas (tabel di bawah); satu kalimat akibat; kaki Batal dan tombol merah. Label tombol merah yang sekarang dipertahankan, termasuk "Cabut akses".
3. **Ditolak:** judul "<Jenis> tidak bisa dihapus"; `dl` identitas; kotak muted berisi penyebab; satu kalimat jalan keluar bila ada; kaki hanya **Tutup**. Acuan Produksi tetap punya tombol **Nonaktifkan** di sebelah Tutup saat produknya aktif.
4. Penyebab di `induk.tsx`: kotak muted berjudul tebal "Masih dipakai". Satu baris per penyebab dengan garis tipis antarbaris: kiri "Stok 1.003 ml", "PO Draf <nomor>", atau "Faktur Draf <nomor>"; kanan tautan yang sudah ada (Lihat Detail Stok, Buka PO, Buka Faktur). Bila server tidak mengirim rincian, tampilkan kalimat penolakan tanpa kotak kosong. Jumlah negatif memakai tanda "−".
5. **Galat lain** (jaringan, izin) bukan penolakan: judul tetap "Hapus <jenis>?", pesan galat tampil, tombol merah bisa dicoba lagi.
6. Fokus awal di Batal/Tutup, juga saat popup berubah menjadi ditolak. Escape menutup dan fokus kembali ke pemicu, termasuk pemicu di menu "Lainnya" HP. Selama proses berjalan X hilang, popup tidak bisa ditutup, dan klik ganda tidak mengirim dua kali.
7. Nama atau nomor data tidak lagi di judul, tetapi di `dl`. Baris tanpa nilai disembunyikan.

| Pemakai | Jenis di judul | Isi `dl` |
|---|---|---|
| `_bersama/induk.tsx` · Bahan Baku | bahan baku | Nama, SKU |
| `_bersama/induk.tsx` · Supplier | supplier | Nama, Kota |
| `_bersama/atur-kategori.tsx` | sebutan yang ada (kategori, dll.) | Nama |
| `acuan-packing/page.tsx` | Acuan Packing | Nama |
| `acuan-produksi/page.tsx` · produk | produk | Nama, SKU |
| `acuan-produksi/page.tsx` · draf | draf resep | Produk, Versi |
| `penjualan-ke-outlet/page.tsx` | draf Nota Penjualan | Nomor |
| `purchase-order/isian-pembelian.tsx` (PO dan Faktur) | draf + nama dokumen | Nomor |
| `stok-opname/konfirmasi-stok.tsx` (Opname dan Terbuang) | draf + nama dokumen | Nomor |
| `head-office/atur-rute/layar.tsx` | nama jadwal yang ada | Hari atau Tanggal |
| `head-office/pengaturan-jadwal/tanggal-merah.tsx` | tanggal merah | Tanggal, Nama libur |
| `head-office/pengguna/kelola.tsx` | akses akun | Nama |

Pakai data yang sudah ada di layar, tanpa permintaan baru ke server. Bila satu isian tidak tersedia, lewati dan catat di DEV. Bila ada pemakai `DaftarInduk` atau `DialogHapus` lain, ikut disesuaikan dan dicatat.

### B. Tombol Hapus di detail Bahan Baku dan Supplier
1. Pilihan sekunder pertama di `BilahAksi`: `aksi: "hapus"`, `merusak: true`, nonaktif saat sibuk.
2. Hanya **Owner dan Manager**, syarat yang sama dengan Hapus di daftar. Tidak tampil di formulir tambah maupun untuk Purchasing dan Finance.
3. Popup, fungsi server (`ck_hapus_bahan`, `ck_hapus_supplier`), dan penanganan penolakan **satu sumber** dengan yang di daftar, bukan salinan kedua.
4. Berhasil: kembali ke daftar yang sudah dimuat ulang, dengan satu pesan "<nama> dihapus." Ditolak atau galat: tetap di detail dan isian yang belum disimpan tidak hilang.

### C. Hub
Tambahkan bagian **Popup Hapus** di `docs/panduan/design-system/index.html` sesudah "Popup keputusan": dua keadaan (bisa dihapus, ditolak), galat, ukuran terukur, terang/gelap, laptop/HP, semua pemakai, dan tautan gambar mockup di bawah. Catat "disetujui Owner 23 Des 2026".

## Uji
- Tes baru `tests/bug-80-popup-hapus.spec.ts`, gagal sebelum dan lulus sesudah: judul dan `dl` untuk bisa dihapus dan ditolak; Tutup tanpa tombol merah saat ditolak; tautan penyebab menuju halaman yang benar; Hapus dari detail Bahan Baku dan Supplier (berhasil dan ditolak); Purchasing tidak melihat Hapus.
- Cari semua tes yang memakai judul atau tombol lama, antara lain `akses`, `p3-data-induk`, `p4-pembelian`, `p5-stok`, `p8a-acuan`, `p9t-*`, `p9x-dialog-seragam`, `p10b-kolom-barang-pembelian`, `p11c-acuan`, `p11e-penjualan`, `p50-pengaturan-jadwal`, `satuan-bahan`. Sesuaikan teksnya tanpa menghapus atau melonggarkan asersi. Saat ditolak, X dan tombol kaki sama-sama bernama "Tutup", jadi pilih dengan tepat.
- Tangkapan semua pemakai pada 1280×720 dan 360×800; untuk Bahan Baku juga 360×520 dengan banyak penyebab, terang dan gelap. Bandingkan per bagian dengan mockup dan tulis daftar bedanya di QA.
- Data uji sintetis. Catat di `docs/modul/ui/DEV-BUG-80.md` dan `docs/modul/ui/QA-BUG-80.md`.

## Cara uji Owner
Di Staging, laptop dan HP, sebagai Owner atau Manager:
1. **Bahan Baku**: hapus bahan yang stoknya masih ada, dari daftar lalu dari detail. Keduanya ditolak dengan sebab dan tautan yang bisa ditekan.
2. Buat satu bahan percobaan, buka detailnya, lalu Hapus: kembali ke daftar dan bahannya hilang. Ulangi untuk **Supplier**.
3. **Head Office**: buka popup hapus di Atur Rute atau Tanggal merah, lalu tekan Batal. Susunannya sama.

## Mockup
Disetujui Owner 23 Des 2026. Data contoh dari mockup Outlet; di CK penyebabnya memakai tautan (butir A4).

| Ditolak, laptop | Ditolak, HP |
|---|---|
| [![Ditolak laptop](../../modul/ui/referensi-mockup/batch-23des/bug-80/ditolak-1280-terang.png)](../../modul/ui/referensi-mockup/batch-23des/bug-80/ditolak-1280-terang.png) | [![Ditolak HP](../../modul/ui/referensi-mockup/batch-23des/bug-80/ditolak-360-gelap.png)](../../modul/ui/referensi-mockup/batch-23des/bug-80/ditolak-360-gelap.png) |

| Bisa dihapus, laptop | Bisa dihapus, HP |
|---|---|
| [![Hapus laptop](../../modul/ui/referensi-mockup/batch-23des/bug-80/hapus-1280-terang.png)](../../modul/ui/referensi-mockup/batch-23des/bug-80/hapus-1280-terang.png) | [![Hapus HP](../../modul/ui/referensi-mockup/batch-23des/bug-80/hapus-360-gelap.png)](../../modul/ui/referensi-mockup/batch-23des/bug-80/hapus-360-gelap.png) |

## Di luar lingkup
Popup Void, Final, Buang perubahan, dan konfirmasi lain; syarat hapus; hak akses; fungsi database dan migrasi; persetujuan Stok Terbuang CK (CK-2); modul Outlet; Production.

## Dependensi
Tidak ada.

## Selesai bila
A, B, dan C sesuai, tes terkait dan pemeriksaan wajib `AGENTS.md` lulus, DEV dan QA terisi, cabang di-push. Laporkan yang belum terbukti.
