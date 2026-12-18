# Draf spesifikasi · Tutup popup

**Acuan:** `origin/main` pada `2550aa2d`; `packages/ui/src/components/dialog.tsx`, `_bersama/dialog-keputusan.ts`, `tombol-aksi.html`, `index.html#pilih-berkas`, `head-office/ambil-barang/layar.tsx` dan `head-office/checkpoint/bukti.tsx`.

- **A (rekomendasi):** popup yang bisa ditutup punya X di kanan atas; tidak ada lagi tombol teks Tutup di atas. Formulir: Batal / Simpan. Konfirmasi: Batal / Konfirmasi. Hanya-lihat: X, tanpa footer ganda. Escape setara tutup saat boleh, lalu fokus kembali ke pemicu. Fokus awal formulir/konfirmasi pada Batal, sama dengan arah aman pada formulir pengambilan sekarang; hanya-lihat pada X.
- **B:** tanpa X. Hanya-lihat punya **Tutup** di bawah, formulir dan konfirmasi punya **Batal** di bawah serta aksi utama. Escape tetap berfungsi seperti A.
- Pengecualian A: proses yang sungguh tidak bisa dihentikan tidak menampilkan X atau Batal dan mengabaikan Escape hanya selama berlangsung. Contoh pemeriksaan foto bersifat simulasi. Kamera layar penuh bukan otomatis berarti tidak dapat ditutup: `_hrd/absensi/kamera.tsx` menonaktifkan X bawaan, tetapi sudah menyediakan **Tutup kamera** sendiri di kiri. Pertahankan jalan keluar itu atau tinjau terpisah; jangan menambahkan X kedua. Lembar kirim WA di HP juga bukan alasan menghapus kontrol tutup yang sudah sah.

## Komponen acuan dan bagian yang berbeda dari Hub

- Acuan visual `Dialog`/`DialogFooter`, wadah isi bergulir `dialog-keputusan`, `TabelCK` untuk gaya tabel biasa, `TombolAksi` untuk Batal/Simpan, serta pola pilih berkas Hub (label, kontrol sekunder, status kosong, nama terpotong, hapus, fokus kembali). Draf memakai tombol foto sintetis, bukan pemilih perangkat atau pengiriman lokasi sungguhan. Ikon kamera mempertahankan konteks `BuktiLogistik`.
- **Usulan untuk Hub:** wajibkan X untuk popup yang dapat ditutup (A), tetapkan fokus awal per tujuan, dan seragamkan alasan pengecualian. Area klik X 36 px/radius 8 px lebih besar daripada X ikon 16 px bawaan. Footer dua tombol bertahan di bawah area gulir, dua kolom di HP untuk formulir pengambilan. B menawarkan footer tunggal Tulisan Tutup pada hanya-lihat; jangan pakai sekaligus dengan X.
- Lingkup implementasi perlu mengaudit pemanggil yang memilih `showCloseButton={false}`; jangan menghapus sakelar tersebut massal. Contoh: `_finance/dialog-bukti.tsx`, `_finance/dialog-tindakan-wallet.tsx`, `_hrd/absensi/{kamera,teman}.tsx`, `_hrd/pratinjau-foto.tsx`, `_bersama/{dialog-kirim-wa,atur-kategori}.tsx`, dan `head-office/ambil-barang/layar.tsx`. Alur tertahan, simpan, dan fokus pemicu perlu dipertahankan.

## Ukuran draf terukur di Chromium, formulir panjang A

| Elemen | Laptop 1280×720 | HP 360×520 | Radius / padding / jarak |
|---|---:|---:|---|
| Popup | 512 × 612 px | 326 × 442 px | 8 px / 24 px laptop, 16 px HP; `shadow-lg`, selubung hitam 50% |
| Kepala | 462 × 81 px | 292 × 104 px | Ruang kanan X 36 px, bawah 12 px; judul 18 px, keterangan 12 px |
| Tombol X / ikon X | 36 × 36 / 16 × 16 px | Sama | 8 px / 0; cincin fokus 2 px offset 2 px |
| Area isi bergulir | 470 × 408 px | 300 × 239 px | Padding fokus 4 px; jarak 12 px laptop, 10 px HP |
| Kepala tabel barang | 40 px | 40 px | Bingkai tabel 8 px; sel 4 px tegak, 8 px mendatar |
| Isian keterangan | 462 × 72 px | 292 × 72 px | 8 px / 8 px tegak, 10 px mendatar |
| Tangkapan foto contoh | 462 × 150 px | 292 × 112 px | 8 px / tanpa padding |
| Footer | 462 × 49 px | 292 × 49 px | Atas 12 px, jarak 8 px, garis 1 px |
| Batal / Simpan | Tinggi 36 px | 142 × 36 px per tombol | 8 px / 12 px mendatar; teks 13, ikon 14 px |

**Bukti:** `bukti/popup-*`; laptop 1280×720, HP 360×800 dan formulir panjang 360×520; terang/gelap. Draf memperagakan kosong/terisi, kepala panjang, fokus awal, cincin fokus X, batas Tab, Escape, fokus kembali, serta tombol tetap terlihat saat isi digeser. Belum membuktikan popup lain di aplikasi, HP asli, picker perangkat, kamera, pemrosesan berkas, atau penyimpanan PO.
