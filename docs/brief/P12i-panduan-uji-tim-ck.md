# P12i: perbarui panduan uji tim CK (langkah 17) sesuai aplikasi terbaru

> Dibuat PM 2 Des 2026 (owner 1 A, 3 A: uji tim mulai 3 Des). Untuk C#3. Cabang `codex/p12i` dari `origin/main` (sudah memuat P12e/g/h). Dokumen saja, tanpa kode aplikasi.

## Lingkup
1. Tulis ulang `docs/modul/produksi-ck/PANDUAN-UJI-TIM-CK.md` (draf 28 Nov, baru fase 1) agar mencakup **fase 1 + fase 2** sesuai layar di `main` sekarang: Data Utama (Bahan Baku + Import, Supplier, Pembeli), Pembelian (PO → Faktur, Cetak, Kirim ke WA), Stok (Inventori Stok, Opname per varian + Belum dikemas, Stok Terbuang), Produksi (Acuan Produksi/Packing, Rencana, Log masak + packing Layak/Tidak layak, Beranda), Penjualan (Final, Nota A4 / Surat Jalan, Kirim ke WA), dan tombol seragam P12h.
2. Susun **per peran sesuai hak di PRD** (Owner, Manager, PPIC, Inventory): bagian umum semua peran, lalu alur harian tiap peran, lalu cek "tidak boleh" (tombol yang memang tidak muncul untuk peran itu). Cek hak dari kode/PRD, bukan menebak.
3. Gaya: bahasa awam, klik demi klik, kotak centang `- [ ]`, satu alur satu hari CK yang angkanya bisa dicocokkan (mis. beli 2 sak → masak → packing → jual → stok akhir sekian). Data latihan berawalan `[Uji]`. Waktu per orang ±60 menit di HP sendiri.
4. Tangkapan layar HP (360) untuk langkah yang membingungkan saja (±10–15 gambar) di `docs/modul/produksi-ck/panduan-uji/`, ditautkan dari panduan. Ambil dari Staging/lokal dengan data `[Uji]`, tanpa data pribadi.
5. Pertahankan bagian "Sebelum mulai (Owner)" dan "Cara melapor masalah"; perbarui link Staging dan daftar peran (tambah PPIC).
6. Bila menemukan layar yang tidak sesuai PRD saat menyusun, **jangan perbaiki kode**: catat di bagian "Temuan untuk PM" di `DEV-P12i.md`.

## Kriteria selesai
- Panduan baru + gambar, `DEV-P12i.md` (sumber hak per peran yang dipakai, temuan). Commit, push `codex/p12i`, lapor singkat, berhenti.
