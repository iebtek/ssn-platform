# P9a — Aturan hitung fase 2 di `packages/domain` + contoh kasus

> Dibuat PM 29 Nov 2026 (owner 5 A). Dikerjakan sambil owner mengecek prototipe fase 2 di Staging dan PM menyusun rancangan database fase 2 (`docs/modul/produksi-ck/skema-fase2.md`, menyusul).
> Pola sama dengan **P2a** untuk fase 1: aturan bisnis ditulis sebagai TypeScript murni di `packages/domain`, dengan contoh kasus JSON di `packages/domain/fixtures/` (format `rules.json`: `name`, `source`, `fn`, `args`, `expected`). Saat integrasi database nanti, **fungsi database wajib lolos contoh kasus yang sama**, jadi angka di sini menjadi patokan.
> Tiga agent paralel, wilayah berkas terpisah. Semua cabang dari `origin/main` terbaru.

## Aturan umum (semua agent)

1. **Sumber aturan**: PRD 160–199 (`docs/modul/produksi-ck/PRD.md` bagian 9), PRD 6.1 dan 6.3 bila tidak bertentangan dengan 160–199. Bila PRD dan prototipe berbeda, PRD yang menang. Laporkan perbedaannya di DEV.
2. **Angka pasti**: pakai `Fraction` / `Decimal` dari `#domain/decimal`, bukan `number` biasa. Jumlah dalam satuan dasar (3 angka pecahan), harga modal tanpa pembulatan, dan pembulatan hanya saat tampil, sama dengan DEV-P2a "Ketelitian".
3. **Contoh kasus**: tiap aturan punya minimal satu contoh normal dan satu contoh tepi (nol, kosong, minus, batas). `source` menyebut nomor PRD. Angka contoh memakai data contoh prototipe (`*/contoh.ts`), atau data impor awal bila ada, supaya owner bisa mencocokkan dengan layar.
4. **Prototipe ikut memakai `packages/domain`**: fungsi hitung lokal di prototipe (wilayahmu) diganti dengan impor dari `@ssn/domain`, dan **tampilan tidak berubah**. Angka di layar harus sama dengan sebelumnya, kecuali yang terbukti salah menurut PRD (laporkan).
5. **`packages/domain/src/index.ts`**: tiap agent hanya menambah satu baris ekspor modulnya sendiri. Bentrok baris ini diselesaikan PM saat gabung.
6. Cakupan tes `packages/domain` tetap ≥ 90% baris (`pnpm --filter @ssn/domain test`).
7. Tanpa migrasi database, tanpa tabel baru, dan tanpa perubahan tampilan. Tes browser cukup yang sudah ada untuk wilayahmu dan harus tetap lolos.
8. DEV dan QA: `docs/modul/produksi-ck/DEV-P9a<n>.md` dan `QA-P9a<n>.md`. Di DEV tulis daftar fungsi, keputusan teknis, dan perbedaan PRD dengan prototipe yang ditemukan.

## Keputusan PM untuk hitungan (berlaku ketiga agent)

| Hal | Aturan |
|---|---|
| Harga modal stok produk | Produk (belum dikemas), varian kemasan, dan Sub Produk punya harga modal **rata-rata tertimbang**, sama seperti bahan (pakai `blend` / `weightedCost` yang sudah ada). Masuk dari Log memakai modal aktual. |
| Modal standar (Acuan) | `(Σ takaran × harga modal sumber) × (1 + biaya tambahan %) ÷ hasil standar`. Sumber Bahan Baku = harga modal bahan. Sumber Sub Produk = modal standar versi Aktif-nya, dihitung ulang (maksimal 3 tingkat, putaran ditolak dengan pesan), sama seperti prototipe `nilaiResep`. |
| Modal aktual (Log) | `(Σ berat sebelum diproses × harga modal stok saat Simpan) × (1 + biaya tambahan %) ÷ hasil real`. Bila hasil real 0, modal "-" (tidak dibagi nol). |
| Modal kemasan | `isi × modal per satuan belum dikemas + Σ (komposisi bahan packing × harga modal bahan)`, tanpa biaya tambahan untuk packing (PRD 165). Saat packing di Log, stok belum dikemas keluar dinilai **harga modal rata-rata stok belum dikemas** saat itu. |
| Hasil sampingan | Masuk stok Sub Produk dengan modal Rp0 (PRD 163). |
| Kolom Daftar Stok | Masuk dari Log (hasil masak, varian hasil packing, hasil sampingan) = **Hasil Produksi**. Keluar bahan masak, bahan packing, dan belum dikemas yang dipacking = **Pakai Produksi**. Gagal QC = **Terbuang** (dokumen Stok Terbuang otomatis "Gagal QC"). Penjualan = **Terjual** (PRD 158). |
| Stok minus | Log Produksi, Gagal QC, dan Penjualan Final **tidak ditolak** bila stok jadi minus. Fungsi mengembalikan daftar peringatan berisi barang, saldo sebelum, dan saldo sesudah (PRD 6.3 keputusan 134, PRD 182). |
| Ubah angka tersimpan | Menghasilkan baris **selisih** (koreksi), bukan mengganti baris lama. Void menghasilkan baris berlawanan (PRD 6.3, 167). |

## C#1 — P9a1 Acuan: modal resep, kemasan, dan validasi aktifkan
Cabang `codex/p9a1` (`.worktrees/p3`, jalur 1).
Wilayah: `packages/domain/src/produksi/acuan.ts` (+ tes), `packages/domain/fixtures/produksi-acuan.json`, `apps/web/app/central-kitchen/acuan-produksi/**`, `acuan-packing/**`.

1. Modal standar per versi: modal bahan, biaya tambahan, modal per batch, modal per satuan dasar, dan modal per 100 g / 100 ml / per pcs untuk tampilan (PRD 171 `skalaModal`).
2. Sub Produk sebagai sumber: hitung ulang maksimal 3 tingkat, tolak putaran dan resep > 3 tingkat dengan pesan, dan tolak sumber tanpa versi Aktif.
3. Modal packing per Acuan Packing, modal per kemasan jual, dan nama stok varian `"<Produk> <Nama packing>"` (PRD 170).
4. Harga beku saat Aktifkan: versi Diganti memakai harga yang dibekukan, versi Aktif dan Draf memakai harga sekarang (prototipe `bekukanHarga`).
5. Validasi **Aktifkan**, dengan pesan berbahasa Indonesia seperti di layar:
   - Bahan tanpa harga ditolak, dan pesannya menyebut nama bahannya.
   - Alasan perubahan wajib diisi.
   - Jenis Produk wajib punya ≥ 1 Kemasan jual; Sub Produk tidak boleh punya Kemasan jual (PRD 174).
   - Hasil standar harus > 0.
   - Toleransi waste awalnya 5%.
   - Muncul peringatan, tanpa memblokir, bila hasil standar > hasil real awal.
6. Aturan versi: satu Aktif per produk, Aktifkan mengubah Aktif lama menjadi Diganti, dan Draf diambil dari salinan Aktif (prototipe `ambilDraf`).
7. Hapus aman (PRD 178): fungsi menerima jumlah pemakaian, lalu mengizinkan hapus atau mengembalikan pesan "Dipakai di N resep" / arahan Nonaktifkan.

## C#2 — P9a2 Log Produksi: mutasi stok, packing, QC, dan waste
Cabang `codex/p9a2` (`.worktrees/p4`, jalur 2).
Wilayah: `packages/domain/src/produksi/log.ts` (+ tes), `packages/domain/fixtures/produksi-log.json`, `apps/web/app/central-kitchen/log-produksi/**`.

Inti: fungsi yang menerima keadaan Log (resep versi yang dipakai, batch, berat per bahan, hasil real, hasil sampingan, daftar packing bertanggal, gagal QC, harga modal dan saldo stok saat itu) lalu mengembalikan **daftar mutasi kartu stok** (barang, tanggal, masuk/keluar, kolom Daftar Stok, nilai modal), dokumen Stok Terbuang otomatis, dan peringatan.

1. **Simpan hasil masak** (status Dimasak):
   - Bahan masak keluar sebesar berat sebelum diproses, dengan bawaan resep × batch yang bisa dikoreksi per bahan (PRD 172, 177).
   - Hasil real masuk ke stok belum dikemas produk.
   - Hasil sampingan masuk ke stoknya dengan modal Rp0.
   - Modal aktual dihitung.
2. **Packing** (boleh beberapa kali, tiap kali bertanggal; status Dipacking):
   - Belum dikemas keluar sebesar isi × jumlah.
   - Varian masuk sebesar jumlah, dengan modal kemasan.
   - Bahan packing keluar sebesar komposisi × jumlah.
   - Total isi tidak boleh melebihi sisa belum dikemas Log itu.
3. **QC per kemasan** (PRD 171, 176, 194):
   - Kemasan tidak lolos menjadi Stok Terbuang otomatis "Gagal QC" bertanggal packing.
   - "Terbuang karena gagal QC (g)" menjadi Stok Terbuang dari stok belum dikemas.
   - Status QC: Lolos / Lolos sebagian / Tidak lolos.
   - Catatan QC dan minimal 1 foto wajib bila ada yang gagal. Fungsi validasi hanya menerima jumlah foto.
4. **Waste** (PRD 171): `max(0, hasil standar × batch − hasil real) + gagal QC dalam satuan dasar` (isi × kemasan gagal + terbuang belum dikemas).
   - Persen dihitung terhadap hasil standar × batch.
   - Di atas toleransi produk, catatan wajib diisi.
   - Hasil standar 0 menghasilkan "-", tanpa galat.
5. **Susut** bahan menyusut: `(sebelum − sesudah) ÷ sebelum`. Angka ini hanya informasi dan tidak mengubah potongan stok.
6. **Status**:
   - Produk: Dimasak → Dipacking → Selesai.
   - Sub Produk: Dimasak → Selesai, tanpa packing (PRD 174).
   - Tentukan dan uji kapan Selesaikan diizinkan.
7. **Ubah dan Void**: mengubah angka tersimpan menghasilkan mutasi selisih, dan Void menghasilkan mutasi berlawanan untuk semua mutasi Log itu, termasuk Stok Terbuang otomatis menjadi Void.
8. Ikuti `stock.ts` (`replayStock`) bila cocok. Jenis mutasi baru boleh ditambah di modul sendiri. Jangan mengubah perilaku mutasi fase 1; bila perlu, laporkan.

## C#3 — P9a3 Rencana Produksi dan Penjualan
Cabang `codex/p9a3` (`.worktrees/p5`, jalur 3).
Wilayah: `packages/domain/src/produksi/rencana.ts`, `packages/domain/src/penjualan.ts` (+ tes), `packages/domain/fixtures/produksi-rencana.json`, `penjualan.json`, `apps/web/app/central-kitchen/rencana-produksi/**`, `penjualan-ke-outlet/**`, `harga-produk/**`.

1. **Rencana** (PRD 160, 161, 191, 6.1):
   - Tanggal sebelum hari ini ditolak, batch < 1 ditolak, dan PIC maksimal 40 karakter.
   - Produk yang dipilih hanya yang berjenis Produk/Sub Produk dan punya versi Aktif.
   - Packing per varian: total isi ≤ batch × hasil standar, dan sisanya tampil sebagai "Sisa belum dikemas". Sub Produk tidak punya baris packing.
   - **Total kebutuhan bahan** = bahan masak (takaran × batch, satu tingkat; Sub Produk dihitung sebagai barang stoknya sendiri, tidak ditelusuri) + bahan packing (komposisi × jumlah kemasan), dipisah dua kelompok, dengan kolom stok CK dan selisih kurang.
   - Status rencana: Draf → Aktif → Selesai otomatis bila semua Log-nya Selesai. Rencana terkunci oleh Log tersimpan.
2. **Penjualan** (PRD 180–187, 199):
   - Barang yang boleh dijual: varian Kemasan jual dan Bahan Baku "Bisa dijual ke Outlet". Sub Produk dan produk belum dikemas ditolak.
   - Harga baris bawaan = Harga Jual barang.
   - `bolehUbahHargaJual(peran)` hanya Owner. `bolehUbahHargaBaris(peran)` Owner dan Manager. Untuk Inventory, harga baris selalu mengikuti Harga Jual, dan fungsi menolak harga berbeda.
   - Subtotal, total, dan pembulatan rupiah mengikuti tampilan Nota prototipe.
   - Final menghasilkan mutasi keluar "Terjual" per barang dalam satuan dasar, dengan peringatan bila stok jadi minus (tidak ditolak, PRD 182). Void menghasilkan mutasi berlawanan.
   - Barang tanpa Harga Jual: Final ditolak dengan pesan yang sama seperti layar sekarang.

## Kriteria selesai (semua)
- `pnpm --filter @ssn/domain test` dan `typecheck` lolos, cakupan ≥ 90%.
- Contoh kasus JSON lengkap per aturan di atas, masing-masing dengan `source` PRD.
- Prototipe wilayahmu memakai fungsi `@ssn/domain`, angka layar sama, dan tes browser wilayahmu lolos (360 + 1280; WebKit lewat CI).
- DEV dan QA ditulis. Commit dan push cabang, lalu lapor singkat ke PM. Jangan menggabung ke `main`.
