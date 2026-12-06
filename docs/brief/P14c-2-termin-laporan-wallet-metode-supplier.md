# P14c-2: Termin dan jatuh tempo, Laporan Pembayaran, Pengaturan Wallet, metode bayar Supplier

> Dibuat PM 7 Des 2026. Mockup v5 di-ACC Owner 7 Des. Hanya ke Staging. Cabang `codex/p14c-2` dari `origin/main`. Berjalan paralel dengan P14c-1 (C#1); titik temu di bagian 7.
> **Acuan visual wajib (100%): `docs/modul/finance/referensi-mockup/mockup-pembayaran-v5.html`, layar 1, 2, 10, 11, 12, 13.** Buka dengan Playwright sebelum mulai, buat tangkapan banding mockup vs aplikasi (laptop dan HP) untuk tiap layar, lampirkan di DEV. Tiru komponen yang sudah ada (`_bersama/`, `supplier/`, kartu ringkas, tabel daftar); jangan buat gaya baru.
> **Aturan bisnis: `docs/modul/finance/PRD.md` bagian 5.3, 5.5, "Detail Faktur dan tujuan pembayaran (7 Des)".**

## 1. Termin dan jatuh tempo
- `ck.supplier.termin_hari`: Tunai (0), 1, 2, 3 hari; bawaan **1**. Kolom Termin di daftar dan form Supplier (layar 12).
- `ck.faktur.jatuh_tempo` = tanggal Faktur + termin supplier, dihitung saat Faktur Final; Faktur lama diisi dengan migrasi (termin bawaan).
- Kolom **Jatuh tempo** di daftar Faktur: tersembunyi bawaan, dinyalakan lewat tombol Kolom; warna (merah lewat, kuning hari ini/besok) hanya untuk Faktur yang belum Lunas (layar 10).
- Kartu ringkas **Jatuh tempo** di layar Pembayaran Supplier (layar 1, 2): segmen **Lewat jatuh tempo** (merah), **Hari ini**, **Besok**, angka besar dan jumlah Faktur, memakai komponen kartu ringkas yang ada. Tempatnya disiapkan C#1 di layar itu; kamu mengisinya.

## 2. Metode bayar di Supplier (layar 12)
- Supplier punya **beberapa metode**: QRIS, Transfer (bank atau e-wallet), Tunai. Bisa diedit Owner, Manager, Purchasing.
- Transfer wajib: penyedia, nomor, atas nama. QRIS wajib **foto** yang bisa diperbesar, nama merchant opsional. Tunai tanpa isian. Urutan prioritas pilihan otomatis: QRIS → Transfer → Tunai (boleh diganti saat membayar).
- Tabel `ck.supplier_metode_bayar` (supplier, jenis `qris|transfer|tunai`, prioritas, penyedia, nomor, atas_nama, nama_merchant, foto_qris di storage, diubah_oleh, diubah_pada). Nama kolom ini sudah dipakai C#1; jangan diganti tanpa memberi tahu PM.
- **Riwayat perubahan** (pelaku, waktu, nilai lama → baru) ditampilkan di Supplier; perubahan nomor/rekening/QRIS dalam 7 hari terakhir ditandai (dipakai peringatan kuning di dialog Bayar C#1).
- Daftar Supplier: filter **Metode bayar kosong**; supplier lama tanpa metode tetap bisa dibayar.
- Server menegakkan izin (RPC), foto QRIS di storage dengan akses peran yang sama.

## 2b. Kategori Wallet di Supplier (layar 12)
- Kolom `ck.supplier.kategori_wallet` (nama kategori Wallet, bawaan "Bahan Pasar dan Bahan"), dipilih dari daftar kategori Wallet (sebelum tersambung: daftar contoh dari konfigurasi). Dipakai saat pembayaran dicatat ke Wallet (P14c-3). Tidak ada label dan tidak ada penerima di Wallet.

## 3. Laporan Pembayaran (layar 11)
- Menu Head Office › Finance › Laporan Pembayaran (grup menu dibuat C#1). Untuk Owner, Manager, Finance, dan **Purchasing (hanya baca)** sesuai PRD (tabel hak) dan catatan mockup layar 11; Inventory tidak. Server menegakkan baca-saja.
- Daftar pembayaran per tanggal dan supplier: nomor pembayaran, tanggal, supplier, **Metode** (kolom baru; metode aktual yang dipakai), jumlah Faktur, total, oleh siapa, **status Wallet** (Belum tercatat / Tercatat / Gagal + tombol **Coba lagi** yang di tahap ini dinonaktifkan dengan tooltip "tersedia setelah Wallet tersambung"), tautan Lihat bukti.
- Filter tanggal, supplier, metode, status Wallet; pagination dan tombol Kolom seperti tabel daftar lain. Data dari `fin.pembayaran` (dibuat C#1). Bila belum ada di cabangmu, kerjakan bagian ini **terakhir** dan rebase ke `codex/p14c-1`.

## 4. Pengaturan Wallet (layar 13, hanya Owner)
- Layar sesuai mockup: status sambungan, tiga langkah, **Akun yang boleh dipakai untuk pembayaran supplier** (daftar akun dibaca dari Wallet; bercentang = muncul di dialog Bayar; praktik harian 3 akun), kolom **Token Wallet** dengan **Simpan** dan **Putuskan**. **Tidak ada** akun bawaan per metode, kotak Kategori/Label/Menunggu, atau label "CK". Tidak memfilter akun berdasarkan tipe.
- Tabel `fin.wallet_akun_diizinkan` (id akun Wallet, nama, diizinkan, dipakai terakhir). Bawaan di dialog Bayar = akun terakhir dipakai Finance. Sebelum Wallet tersambung, daftar akun = data contoh dari konfigurasi.
- Semua metode (Tunai, Transfer, QRIS) nanti dikirim ke Wallet sebagai jenis **Transfer** (P14c-3); metode sebenarnya disimpan di `fin.pembayaran` dan tampil di Laporan.
- Token ditempel Owner sendiri, **disimpan terenkripsi di server** (Supabase Vault atau setara) lewat RPC khusus Owner, **tidak pernah dikembalikan ke browser**: setelah disimpan kolom hanya menampilkan titik-titik dan hanya bisa diganti atau diputuskan. Token tidak boleh muncul di log, respons, tangkapan layar, tes, atau dokumen.
- Status "Tersambung" = ada token tersimpan. **Tidak ada pemanggilan asli ke Wallet** di tugas ini; tes sambungan dan pengiriman nyata adalah P14c-3 setelah PM menguji format API. Keadaan "Terputus" ditampilkan dari penanda di database (disimulasikan di tes).
- Tautan "Cara menyambungkan" dari layar Pembayaran Supplier membuka layar ini.

## 5. Kriteria selesai
- Layar 1/2 (kartu Jatuh tempo), 10 (kolom), 11, 12, 13 sesuai mockup, laptop dan HP, terang dan gelap.
- Termin tersimpan dan jatuh tempo terhitung benar (tes domain dengan contoh angka, termasuk Tunai); metode supplier tersimpan, riwayat tercatat, izin ditegakkan server (403 `AKSES_DITOLAK`).
- Token tersimpan tanpa pernah dibaca balik (tes SQL/RPC membuktikan tidak ada jalur baca). Tes pakai token palsu `TOKEN-CONTOH`.
- Tes otomatis ramping (alur, akses, aturan); tampilan dinilai Owner di Staging. Tulis `docs/modul/finance/DEV-P14c-2.md` dan `QA-P14c-2.md`. Tidak ada data pribadi/rekening nyata (pakai "0000 0000 00").

## 6. Bukan lingkup
Bayar, dialog Bayar, Faktur Lunas, detail Faktur, hak Finance membaca menu CK (P14c-1); pengiriman nyata ke Wallet dan Coba lagi aktif (P14c-3).

## 7. Pembagian dengan P14c-1 (C#1)
- C#1 memiliki `fin.pembayaran`, `fin.pembayaran_faktur`, RPC bayar, grup menu Finance. Kamu memiliki termin, `jatuh_tempo`, `ck.supplier_metode_bayar`, `fin.pengaturan_wallet`, halaman Laporan dan Pengaturan Wallet.
- Push migrasimu (termin, jatuh tempo, metode bayar) **paling awal** supaya C#1 bisa membacanya. Bagian Laporan dikerjakan terakhir setelah migrasi C#1 tersedia.
- Konflik gabung ditangani PM; jangan mengubah berkas milik C#1 di luar halaman milikmu.
