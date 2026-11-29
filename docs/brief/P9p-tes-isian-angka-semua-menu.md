# P9p — Tes perilaku isian angka di semua menu CK

> Dibuat PM 30 Nov 2026. Owner: "pastikan tidak kejadian di menu-menu lainnya", menyusul evaluasi isian angka Acuan (lihat P9o). Untuk **C#2**, cabang `codex/p9p` dari `origin/main` (`.worktrees/p4`, jalur 2). Gambar owner: `docs/modul/produksi-ck/referensi-owner-fase2-minor/10-angka-ribuan-terpotong-acuan.png`, `11-huruf-masuk-isian-angka-acuan.png`.

## Latar
Isian angka Acuan Produksi/Packing menerima huruf, dan "25.000" yang dihapus satu nol menjadi "25.00" lalu modal tampil "—". P9o (C#1) mengalihkan isian itu ke `InputAngka` dan menambah tes penjaga statis.

Hasil cek kode PM: menu lain sudah memakai `InputAngka`, langsung atau lewat pembungkus `bahan-baku/angka.tsx` / `rencana-produksi/tampilan.tsx` `Angka`. Brief ini **membuktikannya lewat perilaku nyata di browser**, supaya pembungkus yang salah setelan (mis. tanpa `ketat`) juga ketahuan.

## Lingkup (hanya tes, tanpa mengubah kode aplikasi)
1. Buat `tests/isian-angka-semua-menu.spec.ts`, Chromium 360 dan 1280.
2. Ambil **minimal satu isian angka per form** di menu berikut:
   - Bahan Baku: harga/konversi
   - Purchase Order: jumlah dan harga baris
   - Faktur Pembelian: jumlah dan harga baris
   - Stok Opname: jumlah fisik
   - Stok Terbuang: jumlah
   - Rencana Produksi: jumlah
   - Log Produksi: hasil/jumlah
   - Penjualan ke Outlet: jumlah dan harga baris
   - Harga Produk: harga jual (sebagai Owner)
   - Dialog lain yang punya isian angka
   - **Acuan Produksi dan Acuan Packing tidak termasuk**, karena dicakup tes P9o. Cukup tambahkan ke daftar tes ini sebagai `test.fixme` dengan catatan "aktif setelah P9o digabung".
3. Untuk tiap isian, cek:
   - (a) ketik "25000" → tampil "25.000";
   - (b) dari "25.000", hapus satu 0 di akhir → tampil "2.500";
   - (c) ketik huruf "abc" dan spasi → isi tidak berubah;
   - (d) tempel "12a" → isi tidak berubah;
   - (e) ketik koma desimal "12,5" bila isian menerima desimal → tampil "12,5". Bila isian bilangan bulat, koma ditolak.
   - Tanda minus ditolak, kecuali isian yang memang boleh negatif. Sebut isian itu di QA.
4. Daftar isian ditulis sebagai tabel data di atas tes (menu, peran, langkah buka form, label isian), supaya menu baru tinggal ditambah satu baris.
5. **Bila ada isian yang gagal**: jangan perbaiki kode aplikasinya. Tandai tesnya `test.fail` dengan catatan, lalu laporkan ke PM berkas:baris dan gejalanya. Wilayah berkas aplikasi milik agent lain.

## Wilayah berkas
`tests/isian-angka-semua-menu.spec.ts`, `docs/modul/produksi-ck/QA-P9p.md`. Tidak menyentuh `apps/`.

## Kriteria selesai
- Tes jalan di 360/1280.
- QA berisi tabel isian per menu dengan hasil (a)–(e), lulus atau gagal.
- Typecheck dan lint lolos.
- Commit, push, lapor singkat (jumlah isian dites, yang gagal bila ada), berhenti.
