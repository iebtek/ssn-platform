# P14z: Cek harga — ubah harga di tabel, selisih rupiah, Faktur tanpa nota, bilah menempel di dasar layar

> Dibuat PM 5 Des 2026 dari uji owner di Staging (grilling 5 Des, PRD Finance Q4b + Q7b, mockup ACC owner 1 A). Hanya ke Staging. Cabang `codex/p14z` dari `origin/codex/p14y` (P14y belum di `main`; keduanya digabung bersama).
> **Acuan visual wajib: `docs/modul/finance/referensi-mockup/mockup-cek-harga-v2.html` (7 layar).** Buka di browser (Playwright) sebelum mulai dan buat tangkapan banding berdampingan mockup vs aplikasi. Tangkapan owner: `docs/modul/finance/referensi-uji-staging-5des/`.

## 1. Ubah harga langsung di tabel (layar 1–4)
- **Hapus dialog/bottom sheet** Ubah harga dan Setujui di `layar-cek-harga.tsx`.
- Tabel Cek harga mendapat kolom **Harga dipakai** (isian `InputAngka` per baris, Rp/satuan). Bawaan: harga nota; bila baris tidak terbaca atau Faktur tanpa nota: harga PO (atau harga Faktur bila tanpa PO).
- Satu isian **Alasan** di bawah tabel (dengan jarak dari tepi kotak tabel seperti mockup), wajib bila ada Harga dipakai yang beda dari harga nota (Faktur tanpa nota: beda dari harga PO/Faktur).
- HP: isian Harga dipakai di tiap kartu barang (layar 4), Alasan di bawah kartu.
- Bilah bawah (`BilahAksi`): ringkasan **Total dipakai**, tombol **Setujui harga PO** (semua baris pakai harga PO; Faktur tanpa PO: "Setujui harga Faktur") dan **Simpan harga**. RPC tetap `ck_putuskan_harga_nota` (atau penerusnya) dengan aturan izin sama: Owner, Manager, Purchasing.
- Label "AI kurang yakin, cek manual" dan tanda **Cek manual** dari P14y tetap.

## 2. Selisih dalam rupiah
Kolom **Selisih (Rp)** per baris = (Harga dipakai − Harga PO) × jumlah diterima, ikut berubah saat isian diketik; "cocok" bila 0. Baris Total = jumlah selisih. Tidak ada persen lagi di Cek harga, kartu Perlu cek harga, ringkasan, dan HP. Perbarui `ringkasan_cek` bila memuat persen.

## 3. Ubah harga saat Faktur sudah Siap dibayar (layar 3, PRD Q7b)
- Tombol **Cek harga** di detail Faktur juga muncul untuk Faktur **Siap dibayar** (Owner, Manager, Purchasing).
- Selama Faktur belum dibayar, harga bisa diubah dari kolom Harga dipakai. Bilah Batal / Simpan harga baru muncul setelah ada angka diubah. Status tetap Siap dibayar.
- RPC menerima status `siap_bayar` (selain `perlu_cek`) dan menolak status lunas/dibayar (siapkan pengecekan untuk P14c). Tiap simpan dicatat di `ck.faktur_cek_harga` (siapa, kapan, harga lama → baru per baris, alasan), harga modal dihitung ulang mulai Faktur itu (`putar_ulang_harga_faktur`), total Faktur dihitung ulang.

## 4. Faktur tanpa nota (layar 5–7, PRD Q4b)
- Form Faktur (dari PO maupun tanpa PO): pilihan **Ada nota / Tidak ada nota**. Tidak ada nota → isian **Alasan tidak ada nota** (teks bebas, wajib) dan **Foto barang diterima** (wajib, min 1, pola unggah foto nota yang ada, penyimpanan privat yang sama aturannya). Simpan Final menolak bila keduanya kosong; aturan "foto nota wajib" berlaku hanya untuk Ada nota. Server menegakkan hal yang sama.
- Setelah Final tanpa nota: AI **tidak** dijalankan. Faktur dari PO yang semua harganya sama dengan PO → langsung **Siap dibayar**; harga beda dari PO atau Faktur tanpa PO → **Perlu cek harga**.
- Cek harga tanpa nota (layar 6): foto barang di samping tabel, kolom Harga nota "Tanpa nota", subjudul memuat alasan. Faktur tanpa PO memakai kolom "Harga Faktur" di tempat Harga PO.
- Label **Tanpa nota** di status daftar Faktur, detail, dan Cek harga; filter **Tanpa nota** di daftar Faktur; kartu **Tanpa nota · <bulan>** berisi jumlah Faktur tanpa nota per supplier bulan berjalan, hanya untuk Owner dan Purchasing, mengikuti pola kartu ringkas Faktur Pembelian yang ada (layar 7).

## 5. Bilah tombol menempel di dasar layar (semua layar)
- Penyebab di Cek harga: pembungkus `<article className="grid …">` membuat `mt-auto` `BilahAksi` tidak bekerja. Ikuti pola layar yang benar (Supplier `supplier/page.tsx`, Bahan Baku `bahan-baku/form.tsx`, PO `isian-pembelian.tsx`: `flex flex-1 flex-col`).
- Tambah **tes penjaga Playwright** yang membuka semua layar yang memakai `BilahAksi` (CK, Finance, HRD yang sudah ada di `main`) dengan isi pendek, di Chromium 360 dan 1280, dan memastikan tepi bawah bilah = tepi bawah area gulir (selisih ≤ 1 px). Daftar layar diambil dari kode supaya layar baru otomatis ikut. Bila ada layar lain yang gagal, perbaiki di cabang ini dan sebut di DEV.

## Uji
- Domain/unit: hitung selisih rupiah, bawaan Harga dipakai (nota / PO / Faktur), aturan Alasan wajib.
- SQL: RPC simpan harga untuk `perlu_cek` dan `siap_bayar`, tolak lunas, tolak peran Inventory/Finance, riwayat tercatat, harga modal diputar ulang; Faktur tanpa nota: Final tanpa alasan/foto barang ditolak, AI tidak diantrekan, status sesuai aturan bagian 4.
- Playwright Chromium 360/1280 + WebKit 360 (1 worker): ubah harga di tabel lalu Simpan; Setujui harga PO; ubah saat Siap dibayar; Faktur tanpa nota dari PO (harga sama → Siap dibayar) dan tanpa PO (→ Perlu cek harga); filter dan kartu Tanpa nota; tes penjaga bilah bagian 5.
- Tangkapan banding mockup vs aplikasi layar 1–7 (1280, plus 360 untuk layar 4 dan 5) → `docs/modul/finance/qa-screenshot/p14z/`.

## Kriteria selesai
Semua uji lulus, typecheck/lint/build, `docs/modul/finance/DEV-P14z.md` + `QA-P14z.md`. Commit, push `codex/p14z`, lapor singkat, berhenti.
