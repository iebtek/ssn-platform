# P3–P5 · Langkah 15 — Uji alur lengkap CK fase 1 (27 Nov 2026, diperbarui 28 Nov)

> P3, P4, P5, putaran B, perbaikan "Memuat…" dan putaran C sudah di `main` (CI hijau `85f0baa`). Putaran ini membuktikan fase 1 jalan **dari ujung ke ujung** dan memperbaiki yang rusak. Acuan: PRD `docs/modul/produksi-ck/PRD.md` bagian 7 "Fase 1 — Stok dan Pembelian" (istilah Sheet di sana dibaca sebagai tabel Postgres P2b: `Kartu_Stok` = buku stok, `Stok_Saldo` = saldo, `Riwayat_Harga_Bahan` = riwayat harga). Aturan UI U1–U28 tetap berlaku (`AGENTS.md`).
> Sudah selesai di putaran C, jangan dikerjakan ulang: grup menu "Contoh gaya" tersembunyi; Bahan Baku dan Supplier pindah ke grup **Data Utama** (breadcrumb Central Kitchen › Data Utama › …); status berikon bersama (`_bersama/status.tsx`); paging detail (`_bersama/paging-detail.tsx`); kerangka memuat + "Coba lagi" (`_bersama/muat.tsx`). Pola judul halaman detail diputuskan owner (U24): dikerjakan **C#1** saja (butir 6 di bawah).
> Peran di aplikasi: `owner`, `manager`, `inventory` boleh membuka CK dan melihat harga; `hrd`, `logistik` tidak boleh membuka CK. Hapus data induk hanya Owner/Manager; Hapus Draf dan Void boleh Inventory (PRD 99, 154).

## Cara mulai (semua)
- Cabangmu sendiri: C#1 `codex/p3`, C#2 `codex/p4`, C#3 `codex/p5`. `git fetch origin && git merge origin/main` (tanpa rebase).
- **C#2 dan C#3**: jangan mengubah blok kepala halaman (judul/status/nomor) di layarmu; itu milik C#1 (butir 6). Setelah C#1 push butir 6, `git fetch origin && git merge origin/codex/p3` sekali.
- Data uji dibuat sendiri di spec (lewat layar atau RPC), fiktif, diberi awalan agen, mis. `[C#2] Tepung Uji`. Jangan bergantung pada data spec lain.
- **Bug di wilayahmu: perbaiki.** Bug di wilayah agen lain: jangan diubah, tulis di laporan (layar, langkah, hasil, harapan) supaya PM meneruskan.
- Perubahan database hanya lewat migrasi baru di commit tersendiri, nama `20261128000<N>00_*` dengan N = nomor agen (1, 2, 3) agar tidak bentrok. Jalankan seluruh `pnpm exec supabase test db` bila ada migrasi.
- Tiap butir di bawah: tes otomatis (Playwright di 1280 px; pgTAP untuk aturan database). Catat lolos/gagal + bukti di `QA-<id>.md`.

## Butir awal: temuan owner di Staging 28 Nov (kerjakan lebih dulu, commit tersendiri)
Gambar: `docs/modul/produksi-ck/referensi-owner-tinjauan-28nov-b/`. Aturan U25–U28 di `P345-tinjauan-owner-27nov-b.md`.
- **C#1**: (a) U28 label Aktif di kanan toggle, form Bahan Baku dan Supplier (`1-*.png`); (b) U25 opsi kolom angka/uang rata kanan (sel **dan** judul) di komponen tabel bersama + terapkan di layar P3 (daftar Bahan Baku dll.). Push segera bersama butir 6 supaya C#2/C#3 bisa memakai opsi kolom itu.
- **C#2**: (a) U27 keterangan "Dipesan · Sudah diterima" di Faktur dari PO dan "Sisa …" di detail PO pindah ke baris kecil di bawah nama sesuai mockup `5b-mockup-dipesan-diterima.html`, tinggi baris tetap (`5-*.png`); (b) U26 hapus SKU di tabel barang PO/Faktur; (c) U25 semua kolom harga rata kanan di daftar/formulir/detail/cetak PO dan Faktur (`4-*.png`, mis. kolom Total di daftar Faktur).
- **C#3**: (a) hapus tulisan "Belum dihitung" di formulir Stok Opname; di detail tersimpan isian kosong tampil "—" (`2-*.png`); (b) U26 hapus SKU di tabel barang Stok Opname dan Stok Terbuang (`3-*.png`); (c) U25 kolom harga rata kanan di Daftar Stok dan Detail Stok.
- Tes: tambah/ubah tes Playwright untuk tiap butir (mis. sel dan judul kolom harga `text-align: right`; tidak ada teks SKU di baris tabel barang; tinggi baris Faktur dari PO sama dengan baris tanpa keterangan ±1 px; label Aktif sebaris dengan toggle).

## C#2 — Alur Pembelian (`tests/alur-pembelian.spec.ts`)
1. Bahan baru dengan satuan beli `sak` = 25.000 g → PO 2 sak + 1 bahan lain → Simpan final lewat popup; nomor terbit saat pertama disimpan.
2. Faktur dari PO: terima sebagian (1 sak) → status PO **Diproses**; Faktur Draf tidak mengubah status; terima sisanya → **Diterima**; Sisa tidak pernah negatif; Simpan nonaktif dengan petunjuk bila semua Diterima 0 atau melebihi.
3. Faktur final menambah stok `Qty × konversi` (2 sak → 50.000 g) dan tercatat di buku stok (kolom Masuk) serta riwayat harga.
4. Harga modal rata-rata tertimbang (keputusan 124) dengan 3 kasus: saldo positif, saldo 0/minus, Faktur bertanggal mundur (peringatan satu baris). **Void Faktur** → harga modal dan stok seolah Faktur tidak pernah ada, status PO kembali.
5. Void Faktur yang membuat stok minus pada tanggal mana pun ditolak dengan pesan jelas (134).
6. Faktur tanpa PO: alur yang sama untuk stok dan harga.
7. Cetak PO A4: logo, tanpa diskon/pajak/sisa tagihan, baris kosong tidak ditulis "-" (119).
8. Dua penyimpanan PO bersamaan menghasilkan nomor berbeda (cukup tes database yang sudah ada bila sudah mencakup; sebut di QA).

Wilayah: `apps/web/app/central-kitchen/{purchase-order,faktur-pembelian}/**`, `tests/alur-pembelian.spec.ts`, `tests/p4-*.spec.ts`, `supabase/migrations/20261128000200_*`, `supabase/tests/p4_*`, `docs/modul/produksi-ck/{DEV,QA}-P4.md`, `qa-screenshot/p4/`.

## C#3 — Alur Stok (`tests/alur-stok.spec.ts`)
1. Daftar Stok satu periode: `Akhir = Awal + Masuk − Keluar + Selisih Opname` untuk barang yang mendapat Faktur, Terbuang, dan Opname; angka rincian (Faktur, Terbuang, Selisih Hitung, Telat Input) cocok dengan dokumen.
2. Skenario Telat Input (tabel 6.4): Opname −10 g, lalu Faktur +20 g bertanggal **sebelum** opname → saldo tetap = fisik, Telat Input −20, Selisih Opname −30 = Selisih Hitung −10 + Telat Input −20; Detail Dokumen opname menampilkan ketiganya. Dua opname +5 lalu −3 dalam satu periode → Selisih Hitung +2.
3. Opname per satuan `1 sak + 2 kg + 3 g` tersimpan **27.003 g** beserta rincian; dibuka lagi isiannya sama; baris kosong = belum dihitung.
4. Stok Terbuang manual: foto wajib saat Simpan final (157), stok minus ditolak per baris pada tanggal dokumen atau sesudahnya, Draf tetap boleh; Void Terbuang mengurangi Terbuang dan Keluar, bukan menambah Masuk (129, 146).
5. Detail Stok: Stok Sekarang, harga modal per satuan dalam satu baris, Pergerakan Stok dengan Stok Setelah, ikon mata membuka dokumen rujukan (130).
6. **Aturan buku besar**: tes database yang memastikan saldo = jumlah perubahan di buku stok untuk semua barang setelah seluruh alur di atas (termasuk Void).
7. Barang di bawah Min muncul di peringatan / status Menipis; minus tampil status Minus. Email stok menipis **tidak** dikerjakan (keputusan 153).

Wilayah: `apps/web/app/central-kitchen/{daftar-stok,stok-opname,stok-terbuang}/**`, `tests/alur-stok.spec.ts`, `tests/p5-*.spec.ts`, `supabase/migrations/20261128000300_*`, `supabase/tests/p5_*`, `docs/modul/produksi-ck/{DEV,QA}-P5.md`, `qa-screenshot/p5/`.

## C#1 — Akses per peran dan layar (`tests/akses-peran-ck.spec.ts`)
1. Matriks per peran (Owner, Manager, Inventory, HRD, Logistik) untuk semua menu CK (termasuk grup Data Utama dan menu kecil breadcrumb grup): menu terlihat atau tidak; tombol Hapus data induk hanya Owner/Manager dan ditolak database untuk Inventory; Hapus Draf dan Void boleh Inventory; HRD/Logistik ditolak di layar **dan** di RPC/view (respons jaringan tidak memuat data CK).
2. Harga beli, harga modal, nilai PO/Faktur: diperiksa di **respons jaringan** untuk peran yang tidak boleh lihat harga (keputusan 80); untuk peran CK saat ini semua boleh, jadi uji dengan HRD/Logistik dan catat di QA bahwa belum ada peran CK tanpa harga.
3. Data induk: SKU bahan dan semua satuan unik, kembar ditolak dengan pesan yang menyebut pemakainya (94); nama Supplier kembar ditolak (95); satuan dasar terkunci setelah dipakai; Hapus ditolak selama masih dipakai (99).
4. Semua layar CK di **360, 768, dan 1280 px**: tanpa gulir horizontal halaman (tabel boleh bergulir di dalam pembungkusnya), tombol utama ≥ 44 px di HP. Tangkapan layar hanya untuk yang gagal lalu diperbaiki.
5. Galat koneksi: matikan jaringan sesaat (`page.route` abort) di satu daftar dan satu detail tiap grup menu (Data Utama, Pembelian, Stok) → kotak "Coba lagi" tampil, klik → data tampil; tidak ada data yang hilang dari isian yang belum disimpan.
6. **U24 · Kepala halaman detail** (owner 1 A, mockup `docs/modul/produksi-ck/referensi-owner-tinjauan-28nov/mockup-judul-detail.html`, aturan di `P345-tinjauan-owner-27nov-b.md`): buat satu komponen kepala halaman bersama di `_bersama/` (tautan Kembali, judul, status U23, baris nomor/identitas) dan pakai di semua layar detail/formulir CK: Bahan Baku, Supplier, Purchase Order, Faktur Pembelian, Stok Opname, Stok Terbuang, Detail Stok. Kerjakan ini **paling awal** dan push segera supaya C#2/C#3 bisa menggabungnya. Di layar P4/P5, ubah **hanya blok kepala halaman**; sesuaikan pemeriksaan judul di spec mana pun (mis. `tests/p5-stok.spec.ts` "Detail Stok Opname"). Tes: judul tidak memuat "Buat/Ubah/Detail" kecuali "Detail Stok", status tampil di samping judul, nomor tampil di bawah; satu baris di 360 px. Tangkapan terang 360/1280 + gelap 1280 untuk PO dan Stok Opname.

Wilayah: `apps/web/app/central-kitchen/{_bersama,bahan-baku,supplier}/**`, `tests/akses-peran-ck.spec.ts`, `tests/p3-*.spec.ts`, `supabase/migrations/20261128000100_*`, `supabase/tests/p3_*`, `docs/modul/produksi-ck/{DEV,QA}-P3.md`, `qa-screenshot/p3/`. Untuk butir 6 boleh mengubah blok kepala halaman di layar P4/P5 (`purchase-order/pembelian.tsx`, `stok-opname/layar.tsx`, `daftar-stok/page.tsx`). Selain itu, bila perlu mengubah layar P4/P5 atau kerangka menu (`_kerangka/`) untuk butir 1 dan 4, tulis di laporan, jangan diubah.

## Kriteria selesai (semua)
- Semua butir bagianmu punya tes dan lolos, atau ditulis jujur sebagai gagal + alasan.
- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` + Playwright spec bagianmu lolos lokal.
- Matikan Supabase lokal jalurmu, push cabang, laporan singkat: butir lolos, bug yang diperbaiki, bug untuk agen lain, migrasi (bila ada). Berhenti.
