# P8g — Filter berikon, rencana packing, kelompok varian, Kirim ke WA

> Brief PM, 29 Nov 2026. Keputusan: PRD **189–192**. Mockup wajib (100%):
> - `docs/modul/produksi-ck/referensi-owner-p8g/mockup-kelompok-varian.html` (PRD 189)
> - `docs/modul/produksi-ck/referensi-owner-p8g/mockup-filter-cetak-wa.html` (PRD 190–192)
>
> Gambar owner: `referensi-owner-p8g/01-filter-status-ikon.png`, `02-cetak-rencana-packing.png`.
> Fase 2 masih prototipe (data contoh). Fase 1 memakai database; tampilan yang diubah tidak boleh mengubah data atau RPC.

## C#1 — P8g1 Filter Status berikon (PRD 190)
Cabang `codex/p8g1` dari `origin/main` (`.worktrees/p3`, jalur 1).
Wilayah: `_bersama/filter.tsx`, `_bersama/bilah-filter.tsx` (atau komponen filter tempat pilihan status dibuat), pemakai filter status di halaman daftar fase 1 dan 2 hanya bila perlu meneruskan properti, `tests/p8g1-*`.

1. Pilihan filter Status menampilkan komponen `Status` (`_bersama/status.tsx`) yang sama dengan kolom tabel: ikon dan warna, kotak centang, jumlah baris per status di kanan, serta "Hapus filter" di bawah bila ada yang dipilih. Persis mockup layar 1.
2. Tombol filter setelah dipilih tetap mengikuti pola sekarang (mis. "2 dipilih").
3. Berlaku di semua filter status: PO, Faktur, Daftar Stok, Stok Opname, Stok Terbuang, Bahan Baku, Supplier, Acuan Produksi, Acuan Packing, Rencana, Log, Penjualan, Pembeli (bila sudah ada di main).
4. Status yang belum punya ikon di `status.tsx` (mis. Dimasak, Dipacking, Selesai): tambahkan pasangan ikon dan warna yang konsisten. Laporkan daftar yang ditambahkan.
5. Jangan ubah `kop-cetak.tsx`, `penjualan-ke-outlet/**`, atau berkas lain yang sedang dikerjakan C#3 di P8f.

## C#2 — P8g2 Rencana packing per varian + cetak Rencana (PRD 191)
Cabang `codex/p8g2` **dari `origin/codex/p8e2`** (`.worktrees/p4`, jalur 2). Akan di-rebase/merge setelah P8e2 digabung.
Wilayah: `rencana-produksi/**`, `log-produksi/**`, `tests/p8b-*`, `tests/p8g2-*`.

1. **Form Rencana** (mockup layar 2a):
   - di bawah tiap Produk tampil baris Kemasan jual-nya (dari data contoh Acuan Produksi) dengan isian jumlah kemasan, memakai `InputAngka` bersama;
   - keterangan per baris: "isi 150 g" dan "botol · total 4.500 g";
   - baris "Sisa belum dikemas ± N" per produk;
   - total isi melebihi hasil standar (batch × hasil standar) ditolak saat Simpan dengan pesan jelas;
   - Sub Produk tanpa baris packing;
   - Total Kebutuhan Bahan dipisah **Bahan masak** dan **Bahan packing**; bahan packing = komposisi Acuan Packing × jumlah kemasan;
   - Ringkasan Rencana menambah "Kemasan direncanakan".
2. **Log dari Rencana**: baris packing terisi awal dari rencana packing, tetap bisa diubah.
3. **Cetak Rencana Produksi** (mockup layar 2b): tombol Cetak di detail Rencana. Ikuti pola cetak Log P8e2. Isi:
   - kop (sementara pakai kop yang dipakai cetak Log; diganti kop Snara Food bersama setelah P8f digabung);
   - Tanggal produksi, Dibuat oleh, Dicetak;
   - tabel Produk: tiap varian satu baris menjorok di bawah produknya, ditambah baris Sisa belum dikemas;
   - Kebutuhan bahan: kelompok Bahan masak dan Bahan packing, kolom Butuh, Satuan, Stok CK, Cek (☐ + "kurang N" bila kurang);
   - tanda tangan Disiapkan · Diperiksa;
   - tanpa harga, A4 tegak, nama tidak terpotong.
4. Ganti isian angka yang memformat sendiri di `rencana-produksi/**` dan `log-produksi/**` dengan `InputAngka` bersama (jalur tercatat di `docs/modul/produksi-ck/QA-P8e3.md`), bila ada.

## C#3 — P8g3 Kelompok varian + Kirim ke WA (PRD 189, 192)
Mulai **setelah P8f selesai**. Cabang `codex/p8g3` dari `origin/codex/p8f` (`.worktrees/p5`, jalur 3).
Wilayah: `harga-produk/**`, `penjualan-ke-outlet/**`, `purchase-order/cetak.tsx` dan tombol Tindakan PO, `_bersama/` (komponen baru), `tests/p8g3-*`.

1. **Kelompok varian** (PRD 189, mockup kelompok layar 0–3):
   - Harga Produk: baris kelompok abu (nama produk + jenis · kategori · jumlah varian), varian menjorok dengan nama kemasan saja, kolom Kategori dihapus dari tabel, Bahan Baku dikumpulkan di kelompok terakhir "Bahan Baku";
   - dialog Atur Barang di Penjualan: baris kelompok tidak bisa dicentang; form dan Nota tetap nama lengkap;
   - pencarian cocok ke nama produk atau kemasan, judul kelompok selalu ikut tampil;
   - kelompok terpotong halaman mengulang judul "(lanjutan)";
   - buat sebagai kemampuan `TabelCK` bersama (mis. properti `kelompok`), supaya Daftar Stok bisa memakainya saat integrasi database fase 2.
   - **Daftar Stok tidak diubah sekarang**: produk dan varian di Daftar Stok baru ada setelah database fase 2.
2. **Kirim ke WA** (PRD 192, mockup layar 3–5):
   - komponen bersama di `_bersama/` (dialog + pembuat PDF dari tampilan cetak yang sama dengan Cetak);
   - pustaka PDF dimuat hanya saat tombol ditekan (tidak menambah muatan awal halaman);
   - HP: `navigator.share` dengan berkas PDF + teks; laptop: `navigator.share` bila `canShare({files})`, bila tidak unduh PDF lalu buka `https://wa.me/<nomor>?text=<pesan>` di tab baru; nomor dinormalkan ke format 62;
   - pasang di **PO** (penerima Supplier) dan **Nota Penjualan** (penerima Pembeli contoh). Rencana Produksi dipasang setelah P8g2 digabung (PM menjadwalkan);
   - pesan bawaan persis mockup, bisa diubah; nama berkas `PO-CK-0031.pdf`, `Nota-PJ-....pdf`.
   - Tes: tombol muncul untuk status yang boleh dicetak; dialog berisi nomor dan pesan; PDF terbentuk (ukuran > 0); jalur cadangan `wa.me` dipakai bila share tidak didukung.

## Semua agent
- Tampilan lain tidak berubah. Ikuti U1–U33.
- Uji wajib:
  - typecheck, lint, unit, build;
  - `test:e2e:cepat` untuk spec yang berubah di jalurmu;
  - cek 360 px tanpa geser samping.
- Tangkapan 360 + 1280 di `qa-screenshot/p8g<N>/`. QA/DEV di `docs/modul/produksi-ck/QA-P8g<N>.md` / `DEV-P8g<N>.md`.
- Commit, push cabang, lapor singkat, berhenti. PM yang menjalankan CI.
