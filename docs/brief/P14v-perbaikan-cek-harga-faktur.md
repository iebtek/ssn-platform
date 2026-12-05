# P14v: perbaikan uji Staging P14b — Cek harga dan Faktur dari PO

> Dibuat PM 5 Des 2026 dari uji owner di Staging. Perbaikan atas pekerjaan yang sudah disetujui; hanya ke Staging. Cabang `codex/p14v` dari `origin/main`. Gambar acuan: `docs/modul/finance/referensi-feedback-p14v/`.

## 1. Tombol kembali di Cek harga
`Kembali ke Faktur Pembelian` di layar Cek harga membawa ke daftar. Seharusnya kembali ke **detail Faktur yang sama** (`?id=<faktur>`), dengan label "Kembali ke FP-…" mengikuti pola Kembali CK. Bila dibuka dari daftar langsung, tetap ke detail Faktur itu. [cek-harga-tombol-kembali.png](../modul/finance/referensi-feedback-p14v/cek-harga-tombol-kembali.png)

## 2. Breadcrumb sampai Cek harga
Breadcrumb sekarang berhenti di `Central Kitchen › Pembelian › Faktur Pembelian`. Seharusnya `… › Faktur Pembelian › FP-… › Cek harga` (dua tingkat terakhir mengikuti pola breadcrumb detail CK yang ada; tingkat FP-… bisa diklik ke detail). [cek-harga-breadcrumb.png](../modul/finance/referensi-feedback-p14v/cek-harga-breadcrumb.png)

## 3. Mode Contoh tidak tampak seperti rusak
Di Staging mode Contoh selalu mengembalikan nota contoh (Kencur, Lengkuas, …) yang tidak cocok dengan barang Faktur uji, sehingga semua baris "Tidak terbaca" dan kotak kuning "Nota belum terbaca" — owner mengira AI rusak. [cek-harga-contoh-tidak-terbaca.png](../modul/finance/referensi-feedback-p14v/cek-harga-contoh-tidak-terbaca.png)
- Mode Contoh membangun hasil dari **baris Faktur itu sendiri** (nama dan jumlah sama, harga beberapa baris dinaikkan mis. +12% supaya selisih dan "Perlu cek harga" bisa dicoba), dengan `yakin` dan total konsisten. Tetap berlabel **Contoh** dan tidak memanggil AI.
- Kotak status pada mode Contoh menulis jelas: "Mode Contoh: hasil baca dibuat otomatis, bukan dari foto. AI sungguhan aktif setelah kunci AI dipasang." Kalimat "Nota belum terbaca" hanya untuk kegagalan baca sungguhan.

## 4. Faktur dari PO: barang tidak aktif
Membuat Faktur dari `PO-20261127-004` gagal dengan "Pilih barang yang masih aktif." tanpa tahu barang mana (ada baris PO yang barangnya sudah nonaktif/dihapus, atau berupa produk). [faktur-dari-po-barang-tidak-aktif.png](../modul/finance/referensi-feedback-p14v/faktur-dari-po-barang-tidak-aktif.png)
- Saat PO dipilih, baris yang barangnya tidak aktif langsung **ditandai di baris itu** (pola sorotan galat baris CK) dengan pesan "Barang ini sudah tidak aktif. Hapus baris atau aktifkan barang di Bahan Baku."; tombol Simpan tetap menolak sampai baris itu dihapus.
- Pesan galat server menyebut nama barang (mis. "Kemiri sudah tidak aktif. Hapus barisnya dulu."), tanpa mengubah aturan izin. Cek juga form PO dan Penerimaan yang memakai pesan sama.
- Periksa data Staging PO itu (tanpa mengubahnya) untuk memastikan penyebabnya memang barang nonaktif, bukan bug P14b; tulis temuannya di DEV.

## Uji
SQL bila ada perubahan RPC; Playwright Chromium 360/1280 + WebKit 360 (1 worker): Kembali ke detail, breadcrumb, mode Contoh menghasilkan selisih dari baris Faktur, PO dengan barang nonaktif menandai baris dan pesan menyebut nama. Tangkapan Cek harga 1280 + 360 → `docs/modul/finance/qa-screenshot/p14v/`.

## Kriteria selesai
Semua uji lulus, typecheck/lint/build, `docs/modul/finance/DEV-P14v.md` + `QA-P14v.md`. Commit, push `codex/p14v`, lapor singkat, berhenti.
