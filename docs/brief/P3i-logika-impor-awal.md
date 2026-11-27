# Brief P3i — Logika impor data awal CK (gelombang 0)

> Dari PM, 27 Nov 2026. Untuk Codex **C#2**, **chat baru**. Baca `AGENTS.md` (terutama "Kerja paralel 3 agent") dulu.
> Cabang: `codex/p3i` dari `main`. Worktree: `.worktrees/p3i`.
> Paralel dengan C#1 (P3a fondasi layar) dan C#3 (P6c jalur Prod). Sampai P3a digabung, **jangan menjalankan Supabase lokal**: uji SQL lewat CI.

## Latar
Sebelum live, data induk CK diisi sekali dari berkas owner (PRD `docs/modul/produksi-ck/PRD.md`, US-1.6 dan keputusan 142, 143, 148, 149):
- **122 bahan** + satuan + harga modal awal dari tab `Stock Master-CK` berkas `CK Stock (4).xlsx`. Baris produk CK di baris 3–22 (SKU `CK6_xx`) dan baris di bawah judul "Item Lama" tidak diimpor. Angka acuan di tabel US-1.6: 74 ber-SKU, 48 tanpa SKU, 119 berharga HPP.
- **52 produk** dari tab `HPP Database`, hanya kolom fase 1 (`ck.produk` di `skema-fase1.md`). Penyaringan memakai daftar Old/Riset dan tiga produk usang, bukan awalan `CK-` (risiko R5: "Bumbu Kuah Creamy Kerry"). Produk kemasan ulang menunjuk produk induk.
- **28 supplier** dari `supplier-awal.csv` (Nama, Keterangan). Telepon boleh kosong hanya untuk hasil impor. Impor bisa diulang tanpa menggandakan (cocok per nama, tanpa membedakan huruf besar).
- Stok awal **tidak** diimpor; diisi lewat Stok Opname awal (keputusan 148).

Berkas sumber ada di laptop owner di `~/Documents/claude-project/SN-Sistem/data-sumber/` (boleh dibaca, **jangan disalin ke repo**, jangan mencetak isinya selain angka ringkasan dan nama kolom). Berkas di browser dibaca lewat dialog Impor di layar Bahan Baku (P3, gelombang 1, C#1); di sini hanya logikanya.

## Lingkup
1. **Logika murni TypeScript** di `packages/domain/src/impor/`: masukan berupa larik baris sel (hasil baca xlsx/csv), keluaran berupa daftar bahan, produk, dan supplier yang siap disimpan, ditambah **laporan**: baris yang dilewati beserta alasannya, peringatan (mis. harga bukan angka, satuan tak dikenal, nama kembar), dan nilai koreksi impor bila ada. Tidak ada yang hilang tanpa jejak.
2. **Satuan dan harga**: bentuk larik satuan sesuai kontrak `ck_simpan_bahan` (satuan dasar pertama, konversi bertingkat) dan harga modal awal per satuan dasar, memakai `units.ts` dan `decimal.ts` yang sudah ada.
3. **Fungsi database impor** lewat migrasi baru: simpan banyak bahan, produk, dan supplier sekaligus dalam satu transaksi, aman diulang (cocok per nama tanpa membedakan huruf besar; SKU kembar ditolak dengan kode galat P2b), hanya untuk Owner, dan mengembalikan ringkasan (dibuat, diperbarui, dilewati). Ikuti pola RPC dan galat P2b. Tes database untuk ulang-impor, nama beda huruf besar, SKU kembar, dan peran yang ditolak.
4. **Fixture fiktif** kecil yang meniru bentuk kolom ketiga sumber (bukan data asli) untuk tes unit.
5. **Cek lokal dengan berkas asli**: skrip yang membaca ketiga berkas sumber dari jalur di atas dan hanya mencetak angka ringkasan (jumlah bahan, ber-SKU, tanpa SKU, berharga, produk, supplier, dilewati per alasan). Angka harus cocok dengan PRD (122/74/48/119, 52, 28); bila tidak cocok, laporkan bedanya, jangan menebak. Pembacaan xlsx untuk skrip ini memakai Python standar (`zipfile` + `xml`) atau alat yang sudah ada, **tanpa menambah paket** (lockfile dipegang C#1 di gelombang 0).
6. **Tulis `DEV-P3i.md`**: kontrak fungsi untuk dialog Impor di P3 (masukan, keluaran, laporan, pemanggilan RPC), dan apa yang perlu C#1 pasang di gelombang 1 (pembaca xlsx di browser, pembaruan tipe `packages/db`).

## Wilayah berkas
Boleh: `packages/domain/src/impor/**`, `packages/domain/fixtures/impor/**`, `supabase/migrations/` (berkas migrasi baru untuk impor saja), `supabase/tests/` (tes impor, plus data uji P2b yang terdampak aturan telepon), migrasi baru yang mewajibkan Telepon pada `ck_simpan_supplier` untuk simpan manual sementara jalur impor tetap boleh kosong (keputusan 91 dan 149, tambahan PM 27 Nov), `scripts/ck/cek-impor*`, `docs/modul/produksi-ck/DEV-P3i.md`, `QA-P3i.md`.
Dilarang: `packages/db/**` (tipe diperbarui C#1 di gelombang 1), `packages/ui/**`, `apps/**`, `package.json`, `pnpm-lock.yaml`, `packages/domain/src/index.ts` (ekspor lewat jalur `@ssn/domain/impor` di `packages/domain/package.json` boleh bila perlu, sebut di DEV), `.github/**`, migrasi lama.

## Kriteria selesai
- [ ] `pnpm typecheck && pnpm lint && pnpm test` lolos, cakupan tes logika impor ≥ 90%. CI hijau di `codex/p3i`, termasuk tes database.
- [ ] Skrip cek lokal dengan berkas asli menghasilkan angka yang cocok dengan PRD, ditulis di `QA-P3i.md` (angka saja, tanpa isi data).
- [ ] Tidak ada data asli, alamat email, atau nomor telepon di repo.
- [ ] Diff hanya di wilayah berkas di atas. Laporan singkat, termasuk keputusan yang perlu owner bila ada kejanggalan di data sumber.

## Di luar lingkup
Dialog Impor di layar (P3), stok awal, resep dan riwayat produksi (fase 2).
