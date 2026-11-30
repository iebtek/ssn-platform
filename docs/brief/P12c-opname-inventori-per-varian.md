# P12c: Stok Opname dan Inventori — bahan multi-satuan, produk per varian + Belum dikemas

> Dibuat PM 1 Des 2026 dari uji Staging owner (temuan 8). Untuk **C#3**, cabang `codex/p12c` dari `origin/main` (`.worktrees/p5`).
> Acuan visual (WAJIB, 100%): `docs/modul/produksi-ck/referensi-uji-staging-1des/mockup/Opname-Laptop.dc.html`, `Opname-HP.dc.html`, `Inventori.dc.html`. Ikon status dari `_bersama/status.tsx`, hapus = ikon tempat sampah (Trash2).

## Keputusan owner (1 Des 2026)
1. **Stok Opname — Bahan**: mencentang bahan menambah baris bahan + **satu baris anak per satuan** (mis. sak 25 kg, pack 1 kg, gram). Petugas mengisi berapa saja per satuan; sistem menjumlah ke satuan dasar. Stok sistem, total fisik, dan selisih tampil **sekali** di baris bahan (satuan hanya cara hitung, satu stok).
2. **Stok Opname — Produk**: mencentang produk menambah baris produk (judul + total setara, informasi) + baris anak **Belum dikemas** (satuan hasil) + **semua varian kemasan aktif**. Tiap baris anak punya stok sistem, fisik, selisih, catatan sendiri (stok terpisah).
3. Varian/satuan disusun **ke bawah (baris)** agar 3, 5, 10+ tetap muat; di HP satu kartu per barang (mockup HP).
4. Isian kosong = belum dihitung (tidak mengubah stok); 0 = habis. Hapus 1 barang menghapus semua baris anaknya.
5. **Inventori Stok**: baris induk produk = **total setara** (belum dikemas + varian × isi); **Belum dikemas** jadi baris anak sendiri sejajar varian, dengan lencana "Menunggu packing" (ikon Package, warna kuning, seperti status lain).
6. Ikut menyesuaikan: detail + cetak + Void Stok Opname, Detail Stok, Beranda (target "Opname hari ini" menghitung 1 per barang; nilai stok), Stok Terbuang manual (pilih varian atau Belum dikemas). Penjualan, packing Log, PO/Faktur tidak berubah.

## Teknis (PM)
- Varian produk sudah punya saldo sendiri; Belum dikemas = saldo induk. Simpan opname per baris anak (bahan: satu baris opname bahan dengan jumlah dasar hasil penjumlahan + rincian per satuan untuk ditampilkan ulang; produk: satu baris opname per varian/induk). Migrasi (bila perlu) mulai `20261202000500`; pgTAP untuk penjumlahan satuan bahan, opname per varian, Void yang membuat minus tetap ditolak (keputusan 134).
- Opname awal hari-H (runbook `docs/rilis/runbook-impor-prod.md` langkah 5) ikut format baru — perbarui runbook.

## Tes
- Spec Stok Opname: 1 bahan 3 satuan + 1 produk 5 varian (Chromium 360/1280 + WebKit 360), angka sesuai mockup (60,5 kg; selisih −2,5 kg; produk setara 10.200 → 9.780 g). Inventori menampilkan baris Belum dikemas + varian.

## Wilayah berkas
- `apps/web/app/central-kitchen/stok-opname/`, `inventori-stok/`, `stok-terbuang/` (pilihan barang), kartu opname di `central-kitchen/page.tsx` (koordinasi: C#1 mengubah kartu Produksi di file yang sama — ubah hanya kartu Opname), `supabase/`, runbook, DEV/QA-P12c. Cetak Stok Opname memakai format P12b; bila P12b belum digabung, cukup susunan tabel baru.

## Kriteria selesai
- Typecheck/lint/unit/pgTAP/build lulus; spec terkait lulus. Commit, push, lapor singkat, berhenti.
