# P8r · Revisi prototipe fase 2 (model baru packing, dua kolom)

> Brief PM, 28 Nov 2026. Melanjutkan `P8-prototipe-fase2.md`. Owner sudah menyetujui mockup dan keputusan PRD 160–172, jadi sebagian isi P8 **diganti**. Bila P8 dan P8r bentrok, **P8r yang berlaku**.
>
> - C#1 = cabang `codex/p8a`, worktree `.worktrees/p3`. Pindah dari `codex/p7y`; cabang itu sudah di-push, jangan diubah.
> - C#2 = cabang `codex/p8b`, worktree `.worktrees/p4`.
> - C#3 = cabang `codex/p8c`, worktree `.worktrees/p5`.
>
> Sebelum mulai: `git fetch && git merge origin/main` di cabangmu.

## Acuan wajib
1. **Mockup yang disetujui owner**, versi dua kolom (tombol "Hanya dua kolom"): `docs/modul/produksi-ck/referensi-fase2-owner/1-mockup-packing-kemasan.html`.
   - Layar = **100% mockup**: isi kartu, urutan, label, kolom, dan tombol.
   - Bila mockup dan PRD berbeda, ikuti mockup dan catat di `DEV-P8x.md`.
   - Nomor layar di bawah merujuk ke nomor di mockup.
2. **PRD** `docs/modul/produksi-ck/PRD.md` keputusan **160–172**. Keputusan ini mengganti aturan lama berikut:
   - jenis "Dagang";
   - "Lanjutan packing";
   - baseline Tren/median;
   - QC olah;
   - Draf Log;
   - "HPP hanya Owner/Manager";
   - hasil real awal.
3. **Aturan UI** U1–U28 (`AGENTS.md`) ditambah aturan baru berikut:
   - **U29**: teks identitas di bawah judul detail berukuran 16 px. Diatur C#3 di `_bersama`; C#1 dan C#2 cukup memakai `KepalaDetail`.
   - **U30 tata letak dua kolom.**
     - Bila **area isi** (di luar menu samping) ≥ ±1.000 px: kartu isian di kiri, **kartu ringkasan di kanan** (±260–280 px) yang menempel saat digulir (`sticky`). Bilah bawah hanya berisi tombol.
     - Bila kurang dari itu (HP, tablet, jendela sempit): satu kolom. Kartu ringkasan tampil **di atas** (setelah judul), dan **satu angka terpenting tetap di bilah bawah** bersama tombol, memakai pola `Ringkasan` fase 1 (tombol dua per baris di HP).
     - Patokannya lebar area isi (container query), bukan lebar layar, supaya ikut berubah saat menu samping ditutup.
     - Halaman daftar dan cetak tetap lebar penuh.
     - Penjualan ke Outlet tetap satu kolom seperti PO.
   - **U31**: di bilah tombol bawah, tombol merusak (Hapus, Void) paling kiri, lalu tombol lain, dan tombol utama paling kanan.
   - Kolom yang dipindah jadi teks kecil di bawah nama (U27) mengikuti mockup dua kolom.

   Karena `_bersama/` terlarang untuk C#1 dan C#2, buat pembungkus dua kolom kecil di foldermu sendiri (mis. `_dua-kolom.tsx`) dengan perilaku persis seperti di atas. PM menyatukannya ke `_bersama` setelah digabung.
4. **Harga terlihat oleh semua peran CK** (Owner, Manager, Inventory; PRD 169). Yang dibatasi hanya: **Aktifkan resep**, **Acuan Baru**, serta ubah/buat **Acuan Packing** (keputusan PM, sama dengan Acuan Baru). Ketiganya hanya untuk Owner/Manager.

## Data contoh bersama (ganti data bersama P8)
Tulis sama persis di tiap `contoh.ts`. Semua nama berawalan `[Contoh]`.

- **Bahan Baku**:

  | Bahan | Satuan | Harga modal | Catatan |
  |---|---|---|---|
  | Kulit Ayam | g | Rp32/g | menyusut |
  | Minyak Goreng | ml | Rp18/ml | |
  | Bawang Putih | g | Rp20/g | menyusut |
  | Kencur | g | | |
  | Garam | g | | |
  | Tepung Tapioka | g | | |
  | Daging Ayam | g | | |
  | Kulit Pangsit | lembar | | |
  | Botol 150 ml | pcs | Rp2.500 | |
  | Botol 250 ml | pcs | Rp3.000 | |
  | Segel Botol | pcs | Rp300 | |
  | Label Roll 10×15 | pcs | Rp200 | |
  | Pouch 250 g | pcs | Rp800 | |
  | Plastik Vakum 250 g | pcs | | |
  | Kerupuk Kemasan | pcs | | **Bisa dijual ke Outlet** (PRD 164), harga jual Outlet Rp12.000 |

  Harga yang kosong bebas, asal masuk akal.
- **Acuan Packing**:
  - Botol 150 ml = botol 150 ml + segel + label → modal Rp3.000.
  - Botol 250 ml = botol 250 ml + segel + label → Rp3.500.
  - Refill Pouch 250 g = pouch + label → Rp1.000.
  - Plastik Vakum 250 g = plastik vakum.
- **Produk Produksi**:
  - **Minyak Bawang**:
    - bahan per batch: Kulit Ayam 3.000 g, Minyak Goreng 4.000 ml, Bawang Putih 600 g;
    - biaya tambahan 10%;
    - hasil standar 4.500 g per batch;
    - toleransi waste 5%;
    - Kemasan jual: Botol 150 ml isi 150 g, Botol 250 ml isi 250 g, Refill Pouch 250 g isi 250 g.
    - Modal per 100 g = Rp4.400. Modal per kemasan: Rp9.600, Rp14.500, Rp12.000.
  - **Bumbu Kencur**: 25.000 g per batch. Kemasan jual: Plastik Vakum 250 g isi 250 g.
  - **Adonan Wonton**: 24.000 g per batch. Berlabel **Sub Produk** karena dipakai Wonton.
  - **Wonton**: 400 pcs per batch. Sumber: Adonan Wonton 6.000 g + Kulit Pangsit.
- **Produk kemasan** (otomatis dari Kemasan jual): "Minyak Bawang Botol 150 ml", "Minyak Bawang Botol 250 ml", "Minyak Bawang Refill 250 g", "Bumbu Kencur Plastik Vakum 250 g".
- **Harga jual Outlet**:
  - Minyak Bawang Botol 150 ml Rp18.000, Botol 250 ml Rp28.000, Refill 250 g Rp24.000;
  - Bumbu Kencur 250 g Rp35.000;
  - Wonton Rp1.500/pcs;
  - Kerupuk Kemasan Rp12.000.
- **Outlet**: Outlet Contoh 1, 2, 3.

## C#1 — Acuan Produksi, Acuan Packing, Cetak kartu resep
Folder: `acuan-produksi/**`, `acuan-packing/**` (baru).

1. **Acuan Packing** (mockup layar 1, dua kolom).
   - **Daftar**: nama packing, satuan, jumlah bahan, modal packing, status. Tombol tambah hanya untuk Owner/Manager.
   - **Form**:
     - Informasi: nama packing maks 40, satuan kemasan, status pakai sakelar + lencana.
     - Komposisi: Bahan Baku, jumlah, satuan, subtotal, dengan modal satuan kecil di bawah nama. Penambahan bahan lewat "Atur Bahan".
     - Kartu kanan "Modal packing": rincian per bahan, garis, lalu Modal per <satuan>.
     - Tanpa info produk (PRD 170).
2. **Acuan Produksi** (mockup layar 2, dua kolom). Mengganti form P8a lama.
   - **Informasi produk**: nama maks 30, kategori, satuan hasil, status sakelar.
   - **Bahan masak**:
     - Sumber = Bahan Baku **dan Produk** (PRD 162), dengan keterangan jenis + modal satuan kecil.
     - Kolom takaran, satuan, Menyusut (centang, PRD 172), subtotal.
     - Isian Biaya tambahan (gas, tenaga) %.
   - **Hasil**: Hasil standar per batch, Toleransi waste.
   - **Kemasan jual**: pilih Acuan Packing + isi per kemasan, dengan "di stok: <nama produk kemasan>" kecil, dan modal per kemasan.
   - Kartu kanan "Modal resep": bahan masak, biaya tambahan, total per batch, hasil standar, **modal per 100 g/100 ml** (per pcs untuk barang satuan), versi aktif, dan selisihnya.
   - Bilah bawah (U31): **Hapus · Cetak kartu resep · Simpan Draf · Aktifkan**.
   - Dari P8 tetap berlaku:
     - pensil Draf;
     - dialog Aktifkan dengan alasan;
     - tolak bahan tanpa harga;
     - tolak resep berputar atau lebih dari 3 tingkat;
     - Riwayat versi baca saja di bawah.
   - Dihapus: hasil real awal beserta peringatannya, dan HPP per porsi.
   - **Acuan Baru** membuat Produk (jenis Produksi) sekaligus Draf versi 1, dengan nama kembar ditolak. Produk yang dipakai sebagai Sumber acuan lain tampil berlabel **Sub Produk**.
3. **Cetak kartu resep** (mockup layar 3): A4 tanpa harga. Isinya:
   - hasil standar, kategori, toleransi;
   - bahan untuk 1, 2, dan 3 batch, dengan catatan "timbang sebelum dan sesudah" untuk bahan menyusut;
   - kemasan jual beserta bahan packing;
   - catatan resep;
   - tanda tangan.

   Ikuti pola cetak PO fase 1.
4. **Fungsi murni + tes unit**:
   - modal per batch = Σ(takaran × harga) × (1 + biaya tambahan);
   - modal per 100 g = modal per batch ÷ hasil standar × 100;
   - modal per kemasan = isi × modal per g + modal packing.

   Tes memakai angka Minyak Bawang di atas.

## C#2 — Rencana Produksi dan Log Produksi bertahap
Folder: `rencana-produksi/**`, `log-produksi/**`.

1. **Rencana Produksi** (mockup layar 4, dua kolom).
   - Tanggal produksi.
   - Produk dimasak: produk, dengan "± perkiraan hasil · status Log" kecil di bawah nama; batch; PIC teks bebas maks 40 (PRD 161); prioritas.
   - Baris yang Log-nya sudah Dimasak atau lebih terkunci.
   - Total kebutuhan bahan: stok tersedia, dibutuhkan, kurang (merah).
   - Kartu kanan "Ringkasan rencana": produk, total batch, sudah dimasak, bahan kurang + lencana.
   - Bilah bawah: Void · Batal · Simpan.
   - Aturan P8 tetap berlaku: tanggal lampau ditolak, batch < 1 ditolak, Void dengan konfirmasi.
2. **Log Produksi** (layar 5) menjadi satu menu; Daftar Log dihapus (PRD 168).
   - Daftar berisi filter tanggal dan status, Cari, dan tombol "Di luar rencana".
   - Baris dari Rencana yang belum dicatat tampil berstatus **Belum dicatat**.
   - Kolom: nomor, tanggal masak, produk, batch, hasil, QC, status, aksi.
   - Status berwarna + ikon: Belum dicatat (netral, jam), Dimasak (biru, api), Dipacking (kuning, kotak), Selesai (hijau), Void (merah).
3. **Form Log per status** (layar 6–11), semuanya di satu halaman dengan penanda tahap Dimasak › Dipacking › Selesai.
   - **Catat hasil masak** (layar 6):
     - Kebutuhan bahan: Stok tersedia, Takaran sebelum ditimbang (resep × batch), Takaran setelah ditimbang (hanya bisa diisi untuk bahan menyusut), Susut %.
     - Stok minus tetap boleh disimpan, dengan peringatan (PRD 134).
     - Hasil masak: tanggal, batch, hasil real, PIC.
     - Catatan.
     - Kartu kanan "Hasil vs standar": standar, real, kurang, modal per 100 g aktual, lencana toleransi.
   - **Dimasak → Packing ke-1** (layar 7):
     - Kartu Hasil masak baca saja.
     - Packing: tanggal, PIC, tabel Acuan Packing (dari Kemasan jual produk itu) dengan kolom Dipacking, Tidak lolos QC, dan Masuk stok, plus "isi … g" kecil.
     - Ada baris "Curah dibuang".
     - Catatan QC wajib bila ada yang tidak lolos.
     - Kartu kanan "Curah dari Log ini": hasil masak, packing, sisa curah, lencana QC.
     - Yang tidak lolos otomatis menjadi Stok Terbuang "Gagal QC" bertanggal packing (cukup ditampilkan sebagai pesan di prototipe).
   - **Dipacking** (layar 8): bilah bawah **Tambah packing · Selesaikan Log**.
   - **Packing ke-2** (layar 9): jumlah melebihi sisa curah ditolak dengan pesan berangka (PRD 167).
   - **Dialog Selesaikan Log** (layar 10).
   - **Selesai** (layar 11, baca saja):
     - Ringkasan tahap;
     - Susut bahan;
     - Modal aktual;
     - kartu kanan "Waste" dengan lencana toleransi;
     - bilah bawah **Void · Cetak**.
   - Dibuang dari P8b: Draf Log, Lanjutan packing, QC olah, baseline Real awal/Tren.
4. **Fungsi murni + tes unit**:
   - waste = maks(0, standar × batch − hasil real) + gagal QC (dalam satuan dasar, termasuk curah dibuang), lalu persen terhadap standar dan tanda di atas toleransi;
   - sisa curah;
   - susut %;
   - modal per 100 g aktual = (Σ bahan × (1 + biaya tambahan)) ÷ hasil real × 100.

   Tes memakai angka mockup: 2 batch, real 8.700 g, gagal QC 2 × 150 g → waste 600 g · 6,7%.

## C#3 — Menu, Penjualan ke Outlet, antrean U29/U31/U32
Folder: `penjualan-ke-outlet/**`, hapus `daftar-log/**`.

C#3 juga mendapat **izin khusus** mengubah berkas di luar foldernya:
- `apps/web/app/gaya/workspaces.ts`;
- `apps/web/app/central-kitchen/_bersama/kepala-detail.tsx`;
- `apps/web/app/central-kitchen/purchase-order/pembelian.tsx`;
- berkas bilah tombol fase 1 bila U31 perlu;
- tes lama yang terdampak.

1. **Menu grup Produksi** (PRD 168): Acuan Produksi, Acuan Packing, Rencana Produksi, Log Produksi.
   - Hapus "Daftar Log" beserta foldernya.
   - Acuan Packing boleh mengarah ke "Segera hadir" sampai cabang C#1 digabung.
2. **Penjualan ke Outlet**: pertahankan pola P8c, dengan perubahan:
   - Barang yang bisa dipilih: produk Produksi, Sub Produk, produk kemasan, dan **Bahan Baku bertanda "Bisa dijual ke Outlet"** (PRD 164). Jenis "Dagang" dihapus.
   - Harga awal dari harga jual Outlet di data contoh.
   - Bilah bawah mengikuti U31 (Hapus/Void paling kiri).
   - Tetap satu kolom seperti PO.
3. **U29**: teks identitas `KepalaDetail` jadi 16 px (`text-base`) di semua layar detail fase 1 dan 2.
4. **U31**: periksa semua bilah tombol bawah fase 1 (PO, Faktur, Opname, Stok Terbuang, Bahan Baku, Supplier). Hapus/Void harus paling kiri di kelompok tombol. Ubah hanya yang belum sesuai.
5. **U32 Faktur, konversi muat di kolom** (gambar `referensi-fase2-owner/3-faktur-konversi-muat.png`, fase 1 tetap satu kolom):
   - Teks konversi di sel Diterima (mis. "= 1.000 gram") tidak boleh menimpa atau mendorong kolom sebelah, juga untuk angka 7 digit dan nama satuan panjang seperti "= 1.476.000 Dus (2.000pcs)".
   - Utamakan tetap satu baris (U21) dengan lebar kolom yang cukup. Bila tetap tidak muat, teks boleh turun ke bawah kotak isian, rata kanan.
   - Tambahkan cek terukur di tes: teks konversi berada di dalam sel, di 360 dan 1280 px.
6. Yang sudah ada di P8c (Daftar Stok, menu profil) tetap; jangan diulang.

## Wilayah berkas
- C#1: `acuan-produksi/**`, `acuan-packing/**`, `tests/p8a-*`, `DEV-P8a.md`, `QA-P8a.md`, `qa-screenshot/p8a/`.
- C#2: `rencana-produksi/**`, `log-produksi/**`, `tests/p8b-*`, `DEV-P8b.md`, `QA-P8b.md`, `qa-screenshot/p8b/`.
- C#3: wilayah P8c + izin khusus di bagian C#3 di atas, `tests/p8c-*`, `DEV-P8c.md`, `QA-P8c.md`, `qa-screenshot/p8c/`.
- Aturan prototipe P8 butir 1, 7, dan 8 tetap berlaku: data contoh saja, tanpa database, dan jangan menebak.

## Tes (ramping)
Satu spec per agent:
- alur utama bisa diklik sampai pesan berhasil;
- **Inventory** tidak melihat tombol Aktifkan, Acuan Baru, dan tambah Acuan Packing, **tetapi melihat harga**;
- axe lolos;
- tanpa gulir horizontal di 360;
- **U30**: di 1280 kartu ringkasan berada di kanan kolom isian; di viewport 820 kartu ringkasan berada di atas, dan bilah bawah memuat satu angka. Atur viewport di dalam spec, tanpa mengubah konfigurasi Playwright.

## Kriteria selesai
1. `pnpm typecheck && pnpm lint && pnpm test && pnpm build` lolos. Spec sendiri lolos di chromium-360 dan chromium-1280.
2. Semua layar sesuai mockup dua kolom di 1280. Di 360 dan 820 satu kolom sesuai U30, terang dan gelap.
3. Tangkapan 360 + 1280 (terang) tiap layar utama di `qa-screenshot/p8x/`. `QA-P8x.md` berisi "yang perlu owner nilai". `DEV-P8x.md` berisi keputusan kecil dan "Pertanyaan untuk PM".
4. Push cabang, laporan singkat, berhenti. CI cabang dijalankan PM setelah owner OK.

## Di luar lingkup
- Database, RPC, impor resep Excel.
- **Hasil sampingan** (PRD 163): belum ada di mockup, dibuat saat integrasi dengan mockup sendiri.
- Tanda "Bisa dijual ke Outlet" dan harga jual di form Bahan Baku fase 1 (perlu database, saat integrasi).
- Menyatukan pembungkus dua kolom ke `_bersama` (PM, setelah digabung).
