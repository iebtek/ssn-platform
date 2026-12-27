# DEV P176-B · Purchase Order Outlet

Status sementara. Skema, nomor atomik per outlet dan bulan, serta gerbang daftar, detail, Draf, Final, hapus Draf, Void dan izin WhatsApp sudah dibuat di migrasi B. Tampilan dan integrasi Logistik belum dikerjakan.

## Keputusan Owner 28 Desember 2026

- Finance boleh Kirim WhatsApp untuk PO final pemasok luar, seperti di CK. Aksi tulis Finance tetap ditolak.
- Cetak tersedia setelah Final, termasuk Void. Semua peran dilarang mencetak Draf.

## Sisa untuk PM

- Izinkan penyesuaian penyaji alasan `MASIH_DIPAKAI` di `apps/web/app/central-kitchen/_bersama/induk.tsx` (bagian `referensi` dan `IsiPemakaian`). Supplier CK dan Outlet memakai dialog itu. Saat ini jenis PO hanya diarahkan ke rute CK.
- Izinkan penyesuaian dialog hapus di `apps/web/app/outlet/bahan-baku/page.tsx`. Dialog memformat nomor penghalang sebagai saldo dan mengarah ke Inventori Stok. Draf PO perlu teks nomor dokumen dan tautan PO Outlet.
- Lanjutkan penahan database, integrasi Logistik, kontrak Faktur D, layar Outlet, dokumentasi desain, dan QA setelah wilayah dua berkas dikonfirmasi.
