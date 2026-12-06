# P14c-1: Pembayaran Supplier — centang, Bayar, dialog, Faktur Lunas, detail Faktur

> Dibuat PM 7 Des 2026. Mockup v5 di-ACC Owner 7 Des. Hanya ke Staging. Cabang `codex/p14c-1` dari `origin/main`. Berjalan paralel dengan P14c-2 (C#3); pembagian dan titik temu ada di bagian 8.
> **Acuan visual wajib (100%): `docs/modul/finance/referensi-mockup/mockup-pembayaran-v5.html`, layar 1–10.** Buka dengan Playwright sebelum mulai, buat tangkapan banding berdampingan mockup vs aplikasi (laptop dan HP) untuk tiap layar, dan lampirkan di DEV. Semua komponen sudah ada di `apps/web/app/central-kitchen/_bersama/`, `purchase-order/daftar.tsx`, `faktur-pembelian/`; tiru, jangan buat gaya baru.
> **Aturan bisnis: `docs/modul/finance/PRD.md` bagian 1, 3, 5.4, dan "Detail Faktur dan tujuan pembayaran (7 Des)".**

## 1. Hak dan menu
- Peran **Finance** (sudah ada di PRD) melihat semua menu Central Kitchen **hanya baca**: tombol buat, ubah, Void **disembunyikan** (bukan abu-abu). Yang tersisa: Cetak, Kirim ke WA, dan **Bayar** di Faktur Siap dibayar. Izin juga ditegakkan di server (RLS/RPC), bukan hanya layar. Pola dibuat bisa dipakai ulang untuk PO/Faktur Outlet kelak.
- **Bayar**: Owner, Manager, Finance. Purchasing dan Inventory tidak pernah mendapat Bayar. Tabel hak per status = layar 7.
- Workspace **Head Office**: grup menu **Finance** (nama "Finance", bukan "Keuangan") berisi **Pembayaran Supplier**, **Laporan Pembayaran**, **Pengaturan Wallet**. Kamu yang membuat grup dan ketiga tautan menunya; dua halaman terakhir diisi C#3 (P14c-2), sementara tampilkan halaman kosong "Segera hadir" bila belum digabung. Hanya Owner melihat Pengaturan Wallet.

## 2. Layar Pembayaran Supplier (layar 1 laptop, 2 HP)
- Daftar Faktur berstatus **Siap dibayar**, dikelompokkan per supplier, kotak centang per Faktur dan per supplier. Hanya Faktur dari **satu supplier** yang bisa dicentang bersamaan.
- Nomor Faktur bisa diklik → detail Faktur (layar 3). **Kembali** ke daftar mempertahankan centangan.
- Bilah bawah: total terpilih + tombol **Bayar** (utama). Kartu ringkas Jatuh tempo ada di P14c-2; sisakan tempatnya, jangan dibuat di sini.
- Tautan "Cara menyambungkan" di layar 1 menuju Pengaturan Wallet (P14c-2).

## 3. Detail Faktur (layar 3 laptop, 4 HP, 5 Perlu cek harga, 6 Lunas)
- Judul detail menampilkan **Diterima** + status pembayaran (Perlu cek harga / Siap dibayar / Lunas), lencana sama persis dengan `lencana-pembayaran.tsx` (Lunas = hijau lembut yang sama dengan Siap dibayar, bukan hijau tua).
- Tombol **Kembali** = abu-abu, ikon `ArrowLeft`, teks kecil (seperti `KembaliInduk`), bukan merah. Breadcrumb memakai komponen breadcrumb shell yang ada.
- Bilah bawah per status (layar 7): Perlu cek harga → **Cek harga** utama; Siap dibayar → **Bayar** utama (Finance/Manager/Owner) dan **Cek harga** sekunder (Owner/Manager/Purchasing); Lunas → hanya **Cetak** dan **Kirim ke WA**.
- Faktur **Lunas**: kartu info bayar (tanggal, metode, oleh siapa, nomor pembayaran, tautan Lihat bukti, status Wallet "Belum tercatat" bila belum tersambung). Tidak bisa Void atau diubah; koreksi lewat Faktur baru + catatan.
- **Bayar dari detail hanya untuk Faktur itu** (satu Faktur). Gabungan satu supplier hanya lewat layar Pembayaran Supplier.
- Daftar Faktur CK (layar 10) **tanpa tombol Bayar**; menu ⋯ berisi Lihat detail, Cetak, Kirim ke WA (rata kiri, ikon di kiri teks). Kolom **Pembayaran** setelah Status dan filter **Pembayaran** bila belum ada.

## 4. Dialog Bayar (layar 8 satu Faktur, layar 9 gabungan)
- Isian: tanggal bayar, **metode** (urutan prioritas QRIS → Transfer → Tunai; bawaan mengikuti metode supplier, boleh diganti), akun sumber (hanya akun yang diizinkan Owner di Pengaturan Wallet; bebas dipilih Finance, bawaan = akun terakhir dipakai; sebelum Wallet tersambung pakai daftar contoh dari konfigurasi), **bukti wajib untuk semua metode** (bukti transaksi QRIS/Transfer; kuitansi/nota ditandai lunas untuk Tunai; foto atau PDF).
- Tujuan pembayaran ditampilkan sesuai metode supplier (QRIS: foto yang bisa diperbesar; Transfer: penyedia, nomor, atas nama + tombol **Salin**). Bila rekening berubah dalam 7 hari terakhir: peringatan kuning (layar 9). Supplier tanpa metode tetap bisa dibayar: tampilkan tautan ke Supplier.
- Tombol konfirmasi bertuliskan **Simpan** (laptop dan HP), bukan "Simpan pembayaran".
- Data metode supplier (QRIS/rekening) dibuat di P14c-2. Sebelum itu digabung, baca dari kolom yang kamu sepakati dengan C#3 (lihat bagian 8) atau tampilkan keadaan "supplier tanpa metode".
- Kotak ringkasan **Akan dicatat** di dialog: Pengeluaran Rp…, **Kategori** (dari data Supplier, bawaan "Bahan Pasar dan Bahan"), **Catatan** otomatis gaya "Ayam 25kg @50rb · CV Sumber Pangan · FP-…" (barang, jumlah, @harga, supplier, nomor Faktur). Tanpa label dan tanpa penerima.
- Setelah Simpan: semua Faktur di pembayaran itu **Lunas**; bukti tersimpan di storage; tidak ada pengiriman asli ke Wallet (itu P14c-3). Status Wallet = **Belum tercatat**.

## 5. Data dan server
- Migrasi skema `fin`: `fin.pembayaran` (supplier, tanggal, total, metode, akun Wallet, bukti, dibuat oleh/kapan, status kirim Wallet = `belum_tercatat`, ID transaksi Wallet kosong) dan `fin.pembayaran_faktur` (pembayaran ↔ Faktur, nilai).
- RPC `fin.bayar_faktur(...)`: periksa peran, Faktur semua **Siap dibayar** dan **satu supplier**, belum Lunas, total cocok; ubah status Faktur menjadi `lunas` dalam satu transaksi; tolak ganda bila diklik dua kali (idempoten lewat kunci unik per Faktur). Respons 403 `AKSES_DITOLAK` untuk peran lain.
- Tes SQL: peran per aksi, beda supplier ditolak, bayar dua kali ditolak, Faktur bukan Siap dibayar ditolak.

## 6. Kriteria selesai
- Semua layar 1–10 sesuai mockup (tangkapan banding terlampir), laptop dan HP, mode terang dan gelap.
- Finance: semua menu CK terlihat tanpa tombol buat/ubah/Void; server menolak mutasi.
- Bayar satu Faktur dari detail dan gabungan dari Pembayaran Supplier berhasil, Faktur Lunas, bukti tersimpan.
- Tes otomatis ramping (alur, akses, aturan terukur; tampilan dinilai Owner di Staging). `pnpm` tes domain + SQL + WebKit lulus.
- Tulis `docs/modul/finance/DEV-P14c-1.md` dan `QA-P14c-1.md`. Jangan menaruh nomor rekening nyata, token, atau data pribadi di tes, dokumen, atau tangkapan (pakai "0000 0000 00").

## 7. Bukan lingkup
Termin dan jatuh tempo, kartu Jatuh tempo, kolom Jatuh tempo, Laporan Pembayaran, Pengaturan Wallet, metode bayar di Supplier, pengiriman asli ke Wallet: P14c-2 dan P14c-3.

## 8. Pembagian dengan P14c-2 (C#3)
- **Kamu memiliki** migrasi `fin.pembayaran`, `fin.pembayaran_faktur` dan RPC bayar. Commit dan **push migrasi ini paling awal** (commit pertama cabang) supaya C#3 bisa bersandar padanya.
- C#3 memiliki: `ck.supplier` kolom termin dan metode bayar, `ck.faktur.jatuh_tempo`, `fin.pengaturan_wallet`. Kolom metode supplier yang kamu baca: `ck.supplier_metode_bayar` (supplier, jenis `qris|transfer|tunai`, prioritas, penyedia, nomor, atas_nama, foto_qris, diubah_oleh/kapan). Bila C#3 belum push, pakai keadaan "supplier tanpa metode".
- Menu Finance dan layout halaman: kamu. Isi halaman Laporan/Pengaturan: C#3.
- Konflik gabung ditangani PM; jangan mengubah berkas milik C#3 di luar menu.
