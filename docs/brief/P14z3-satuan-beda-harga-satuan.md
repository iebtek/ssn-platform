# P14z3: Satuan beda antara PO, Faktur, dan nota + Penyesuaian Harga Satuan

> Dibuat PM 6 Des 2026 dari uji owner (nota telur FP-20261206-002: PO per butir, nota per kg) dan grilling 6 Des (1 A, 2 A, mockup ACC 1 A). Hanya ke Staging. Cabang `codex/p14z3` dari `origin/main` **setelah P14z2 digabung**.
> **Acuan visual wajib: `docs/modul/finance/referensi-mockup/mockup-satuan-beda.html` (layar A–E).** Buat tangkapan banding berdampingan mockup vs aplikasi. Aturan bisnis: `docs/modul/finance/PRD.md` Q9e, Q7d.

## Fakta yang sudah ada (jangan dibuat ulang)
- `ck.bahan_satuan`: maks 3 satuan per bahan, urutan 1 = satuan pokok (`konversi_ke_dasar = 1`). Stok selalu dalam satuan pokok.
- `ck.faktur_baris` sudah menyimpan `satuan`, `konversi`, `qty_diterima`, `qty_dasar`, `harga_satuan`, `harga_per_dasar`. Form PO/Faktur (`purchase-order/isian-pembelian.tsx`) sudah punya pilihan Satuan dari daftar satuan bahan.

## 1. Isi sebenarnya saat terima barang (layar B, C; owner 2 A)
- Di form Faktur, bila satuan baris ≠ satuan pokok, tampil sub-baris **Isi sebenarnya** (laptop: baris kecil di bawah barang; HP: isian di kartu barang): angka dalam satuan pokok, **boleh dikosongkan**, dengan teks "perkiraan N <pokok> (jumlah × konversi)".
- Diisi → `qty_dasar` = isi sebenarnya dan `konversi` baris = isi ÷ jumlah diterima (berlaku untuk Faktur itu saja, tidak mengubah Bahan Baku). Dikosongkan → konversi tetap dari Bahan Baku.
- Harga Beli per satuan Faktur dari PO dihitung dari harga per satuan pokok PO × konversi baris (contoh Rp1.000/butir × 15,8 = Rp15.800/kg), tampil dengan teks kecil asal hitungannya.
- Sisa PO dihitung dalam satuan pokok (160 − 158 = 2 butir) dan ditampilkan dengan satuan pokok.
- Stok, harga modal rata-rata tertimbang, dan Stok Terbuang/Opname memakai `qty_dasar` (cek semua pemakai `konversi`/`qty_dasar` di RPC Faktur, Void Faktur, putar ulang harga).
- Validasi: isi sebenarnya > 0, maks 3 desimal; server menegakkan hal yang sama.

## 2. Cek harga dengan satuan beda (layar D, E; owner 1 A)
- Harga PO di Cek harga ditampilkan **dalam satuan Faktur**: harga per satuan pokok PO × konversi baris Faktur, dengan teks kecil asal hitungan ("Rp1.000/butir × 15,8"). Selisih dari PO dihitung dari angka ini.
- Baris yang satuan Faktur-nya beda dari satuan PO (tapi sama dengan nota) **tidak** ditandai "satuan beda"; cukup tanda biru "Satuan kg · isi sebenarnya 158 butir" (bila diisi).
- Satuan nota **belum terdaftar** di bahan (mis. "ikat"): tanda "Satuan nota beda (ikat)" + isian "1 ikat = [ ] <satuan Faktur>" + tombol **Tambah satuan ikat** (Owner, Manager, Purchasing). Menyimpan satuan baru ke `ck.bahan_satuan` (konversi ke satuan pokok dihitung dari isian); bila bahan sudah punya 3 satuan, tampil pesan jelas dan tombol nonaktif. Setelah ditambah: Harga nota baris itu dikonversi ke satuan Faktur (7.000/ikat ÷ 0,5 = 14.000/kg) dan menjadi bawaan Penyesuaian Harga Satuan; nota berikutnya cocok otomatis. Faktur lama tidak berubah.
- Pencocokan nota (P14z2 bagian 9) memakai satuan terdaftar bahan: nota "kg" untuk bahan yang punya satuan kg → cocok tanpa tanda satuan beda; harga nota dikonversi ke satuan Faktur bila beda.

## 3. Penyesuaian Harga Satuan (semua layar Cek harga, laptop dan HP)
- Judul kolom **Penyesuaian Harga Satuan** (HP: label "Penyesuaian Harga Satuan · per <satuan>").
- Di dalam kotak isian tertulis satuannya di kanan angka (mis. "25.200 /kg").
- Di bawah kotak teks kecil **"= Rp<harga × jumlah Diterima>"**, ikut berubah saat diketik.
- Baris Total: kolom Harga PO "Rp… · total PO", kolom Penyesuaian "Rp… · total bayar". Tidak ada lagi angka satuan dan total tercampur tanpa label.
- Tombol tetap **Pakai Harga PO** / **Pakai Penyesuaian Harga** (owner 6 Des).

## Uji
- Domain/unit: konversi isi sebenarnya (jumlah × konversi, override per baris), harga PO ke satuan Faktur, harga nota ke satuan Faktur setelah satuan baru ditambah, subtotal per baris.
- SQL: Faktur dengan isi sebenarnya → stok +158 butir, harga modal per butir benar, sisa PO 2 butir, Void Faktur mengembalikan 158 butir; tambah satuan dari Cek harga (izin per peran, maks 3 satuan, konversi ke pokok benar); putar ulang harga modal memakai `qty_dasar`.
- Playwright Chromium 360/1280 + WebKit 360 (1 worker): terima telur per kg dengan isi sebenarnya → Cek harga harga PO per kg + selisih rupiah; tambah satuan ikat → harga nota dikonversi; label "/kg" + "= Rp…" di bawah isian, Total berlabel.
- Tangkapan banding layar A–E (1280, plus 360 untuk C dan E) → `docs/modul/finance/qa-screenshot/p14z3/`.

## Kriteria selesai
Semua uji lulus, typecheck/lint/build, `docs/modul/finance/DEV-P14z3.md` + `QA-P14z3.md`. Commit, push `codex/p14z3`, lapor singkat, berhenti.
