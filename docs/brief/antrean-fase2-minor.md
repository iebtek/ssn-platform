# Antrean feedback minor untuk putaran fase 2

> Dicatat PM, 28 Nov 2026, atas permintaan owner: dikerjakan saat putaran pengembangan fase 2, bukan sekarang. Gambar ada di `docs/modul/produksi-ck/referensi-owner-fase2-minor/`.

| No | Layar | Permintaan owner | Status |
|----|-------|------------------|--------|
| 1 | Daftar Stok | Hapus tombol "Buka faktur" di kanan atas. Subjudul cukup "Pergerakan barang", tanpa rentang tanggal, karena tanggal sudah ada di filter (`1-daftar-stok-buka-faktur-tanggal.png`). | Siap dikerjakan |
| 2 | Kerangka (menu profil kiri bawah) | Popup profil dirapikan mengikuti design system. Acuan: `2-mockup-menu-profil.html`. Lebar sama dengan tombol, kepala berisi inisial + nama + peran, garis pemisah, "Keluar" berikon. Gaya sama dengan menu Aksi ⋯. Isi menu tidak bertambah. Berkas: `_kerangka/workspace-shell.tsx`. | Mockup disetujui owner 28 Nov, siap dikerjakan |
| 3 | Daftar Stok Opname dan Stok Terbuang | Owner bertanya kenapa kolom Aksi memakai ⋯ (`3a-*.png`, `3b-*.png`). Menurut U17, ⋯ dipakai bila aksi terbanyak di tabel ≥ 3; baris Draf punya 4 aksi (Lihat detail, Hapus, Ubah, Simpan Final). | Owner 28 Nov: tetap ⋯ sesuai U17, tidak ada perubahan |
| 4 | Semua halaman detail (fase 1 dan fase 2) | **U29**: teks identitas di bawah judul (nomor · nama) jadi 16 px, seragam di semua layar. Diatur sekali di `_bersama/kepala-detail.tsx` (owner 28 Nov, 2 A). | Siap dikerjakan |
| 5 | Form fase 2 (Acuan, Rencana, Log) | **U30 tata letak dua kolom (Opsi C)**: di laptop kartu ringkasan di kanan, menempel saat digulir; bilah bawah hanya tombol. Di HP kartu ringkasan di atas, satu angka terpenting tetap di bilah bawah bersama tombol. Halaman daftar dan cetak tetap lebar penuh (owner 28 Nov, 1 C). Acuan: `referensi-fase2-owner/1-mockup-packing-kemasan.html`. | Ikut brief P8 revisi |
| 6 | Semua bilah tombol bawah | **U31**: tombol merusak (Hapus, Void) paling kiri di kelompok tombol, lalu tombol lain, tombol utama paling kanan (owner 28 Nov). | Ikut brief P8 revisi |
| 7 | Form fase 1: PO, Faktur, Bahan Baku, Stok Terbuang | Usulan dua kolom seperti U30. Opname dan Supplier tetap satu kolom. Acuan: `referensi-fase2-owner/2-mockup-fase1-dua-kolom.html`. | Menunggu keputusan owner |
