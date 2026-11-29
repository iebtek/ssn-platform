# P8e — Revisi prototipe fase 2 putaran d (tinjauan owner 29 Nov)

> Brief PM, 29 Nov 2026. Masih prototipe (data contoh, tanpa database). Keputusan baru: PRD **174–179**. Gambar owner: `docs/modul/produksi-ck/referensi-owner-p8r-d/` (nama berkas = nomor butir).
> Cabang dari `origin/main` terbaru:
> - C#1: `codex/p8e1` (`.worktrees/p3`).
> - C#2: `codex/p8e2` (`.worktrees/p4`).
> - C#3: `codex/p8e3` (`.worktrees/p5`).
>
> Jalur Supabase: C#1 = 1, C#2 = 2, C#3 = 3. Jalur `ci` terkunci untuk runner.

## C#1 — Acuan Produksi, Acuan Packing
Folder: `acuan-produksi/**`, `acuan-packing/**`, `tests/p8a-*`.

1. **Jenis produk (PRD 174)**
   - Tambahkan pilihan **Jenis: Produk / Sub Produk** di kartu Informasi produk, memakai pola pilihan yang sudah ada di aplikasi.
   - Produk wajib punya minimal 1 Kemasan jual. Simpan Draf dan Aktifkan ditolak dengan pesan jelas bila kosong.
   - Sub Produk: bagian Kemasan jual disembunyikan.
   - Kolom jenis di daftar mengikuti pilihan ini; aturan label otomatis "dipakai resep lain" dibuang.
   - Data contoh: Minyak Bawang dan Bumbu Kencur = Produk; Adonan Wonton = Sub Produk.
   - **Wonton**: biarkan sebagai Produk dengan satu kemasan jual contoh "[Contoh] Plastik isi 10 pcs" (Acuan Packing baru: plastik + label). Keputusan final menyusul desain Penjualan ke Outlet.
2. **Hapus aman (PRD 178)**
   - Acuan Packing: Hapus ditolak bila dipakai di Kemasan jual, dengan pesan "Dipakai di N resep".
   - Acuan Produksi:
     - Hapus hanya untuk produk yang belum pernah dipakai.
     - Produk yang sudah dipakai: dialog menolak dan menawarkan **Nonaktifkan**.
     - Di prototipe, "pernah dipakai" = ada di data contoh Log/Rencana/Penjualan atau menjadi bahan resep lain.
     - Draf versi yang belum aktif bisa dibuang.
   - Semua lewat dialog konfirmasi. Tombol merusak paling kiri (U31).
3. **Atur satuan kemasan (PRD 179)**
   - Dropdown Satuan kemasan diberi pilihan terakhir "Atur satuan…", yang membuka popup seperti Atur kategori: tambah, ubah, hapus hanya bila tidak dipakai.
   - Pakai `_bersama/atur-kategori.tsx`. Kamu **boleh mengubah berkas itu** (hanya itu di `_bersama`) bila perlu properti judul/label, tanpa mengubah tampilan Bahan Baku dan Acuan Produksi.
4. **Istilah**
   - Cetak kartu resep: catatan "timbang sebelum dan sesudah" disesuaikan dengan "Berat sebelum diproses / Berat setelah diproses" (PRD 177).
   - Hapus kata "curah" di wilayahmu (PRD 175).

## C#2 — Rencana Produksi, Log Produksi
Folder: `rencana-produksi/**`, `log-produksi/**`, `tests/p8b-*`.

1. **HP**
   - Daftar dan detail Log tidak boleh membuat halaman bergeser ke samping di 360 px. Tabel lebar menggulir di dalam kotaknya sendiri.
   - Pagination: dikerjakan C#3 (butir C#3 nomor 3).
2. **Istilah**
   - "Takaran sebelum/setelah ditimbang" → **"Berat sebelum diproses" / "Berat setelah diproses"** di layar, ringkasan Selesai, dan cetak (PRD 177).
   - Semua "curah" → **"belum dikemas"** (PRD 175). Contoh:
     - kartu "Belum dikemas dari Log ini";
     - "Sisa belum dikemas";
     - "Sisa belum dikemas 4.800 g tetap di stok."
3. **Dibuang sebelum dikemas (PRD 176)**
   - Baris "Curah dibuang" di tabel packing dihapus.
   - Di bawah tabel ada satu isian "Dibuang sebelum dikemas" dengan satuan g. Bila diisi, Catatan QC wajib.
   - Angkanya tetap masuk waste gagal QC dan mengurangi sisa belum dikemas.
   - Keterangan isi per baris packing: "isi 150 g · total 750 g" (bukan "isi 750 g").
4. **Jenis produk (PRD 174)**
   - Log memakai jenis dari data contoh: Produk melewati packing; Sub Produk langsung Selesaikan Log.
   - Keterangan "tidak punya kemasan jual" diganti alasan jenis.
   - Wonton = Produk dengan kemasan "[Contoh] Plastik isi 10 pcs", sama dengan data C#1.
5. **Cetak Log (gambar 11)**
   - Ikuti pola cetak PO fase 1: kop, judul dokumen, identitas (nomor, produk, tanggal, PIC), lalu tabel Ringkasan tahap, Berat bahan menyusut, Waste, Modal aktual.
   - Buang dari cetakan: tombol Kembali, banner prototipe, penanda tahap, pesan berhasil.
   - Nama barang tidak boleh terpotong ("…"); bila panjang, teks turun baris.
   - Muat rapi di A4 tegak.

## C#3 — Komponen bersama, Beranda
Folder: `_bersama/**` (kecuali `atur-kategori.tsx` milik C#1 di putaran ini), Beranda CK, `tests/p8c-*` atau spec baru `tests/p8e3-*`.

1. **Isian angka dengan titik ribuan (gambar 06), bug fatal**
   - Masalah: dari "1.000", menghapus angka terakhir menghasilkan "1.00", bukan "100".
   - Perbaiki di komponen isian angka bersama yang dipakai fase 1 dan 2. Setiap ketikan atau hapusan memformat ulang dari digit saja; titik tidak bisa "dihapus sendirian"; posisi kursor tetap wajar (di belakang digit yang sama).
   - Desimal mengikuti aturan yang sudah ada (koma).
   - Cari semua isian angka yang memformat sendiri di luar komponen bersama (fase 1 dan 2), lalu arahkan ke komponen bersama. Bila ada di folder C#1/C#2, catat jalurnya di laporan dan jangan ubah; PM yang membagikannya.
   - Tes unit untuk fungsi format, plus satu tes layar: hapus dan sisip angka di tengah.
2. **Beranda: grafik "Pembelian 30 hari" telat muncul (gambar 02)**
   - Ukur dulu di Staging (pemuatan pertama, cache kosong): apa yang menunda, misalnya pustaka grafik dimuat belakangan, data, atau animasi.
   - Buat grafik tampil bersamaan dengan kartu lain. Selama memuat, tampilkan kerangka dengan tinggi tetap supaya tata letak tidak lompat.
   - Laporkan waktu sebelum dan sesudah.

3. **Pagination satu model di semua menu** (tambahan owner, gambar `01-pagination-*`)
   - Di HP 360 px, pagination fase 2 (`_bersama/tabel.tsx` `TabelCK`) turun jadi dua baris. Fase 1 (PO/Faktur/Opname, `purchase-order/daftar.tsx`) tetap satu baris karena jarak dan isiannya rapat (`gap-1 sm:gap-2`, `px-1`, pemilih `w-auto gap-1 px-1`).
   - Jadikan **satu komponen pagination bersama** di `_bersama/`, dengan ukuran rapat seperti fase 1. Pakai di `TabelCK`, daftar PO/Faktur, Daftar Stok, dan semua daftar lain yang punya pagination. Kamu boleh mengubah `purchase-order/daftar.tsx` dan `daftar-stok/tampilan.tsx` untuk penggantian ini.
   - Syaratnya:
     - di 360 px selalu **satu baris**;
     - di laptop selalu **di bawah tabel** (setelah semua baris);
     - tampilan fase 1 tidak berubah.
   - Tes terukur: di 360 px, tinggi baris pagination sama dengan satu tombol (tidak membungkus), untuk setiap menu daftar fase 1 dan 2.

## Semua agent
- Tampilan lain tidak berubah. Ikuti U1–U33.
- Uji wajib:
  - typecheck, lint, unit, build;
  - `test:e2e:cepat` untuk spec yang berubah di jalurmu;
  - cek 360 px tanpa geser samping untuk layar yang diubah.
- Tangkapan 360 + 1280 untuk layar yang berubah di `qa-screenshot/p8e<N>/`. QA dan DEV di `docs/modul/produksi-ck/QA-P8e<N>.md` / `DEV-P8e<N>.md`.
- Commit, push cabang, lapor singkat, lalu berhenti. PM yang menjalankan CI.
