# Brief P2a — Aturan hitung stok dan harga modal (TypeScript murni)

> Dari PM, 26 Nov 2026. Untuk Codex **C#1**, **chat baru**. Baca `AGENTS.md` dulu.
> Cabang: `codex/p2a` dari `main`. Worktree: `.worktrees/p2a`.
> Berjalan paralel dengan C#2 (P1: login, peran, Staging di `codex/p1`). Aturan anti-tabrakan di bagian "Batas berkas" **wajib** diikuti.

## Latar
P2 di peta jalan dipecah dua supaya bisa dikerjakan paralel dengan P1 tanpa tabrakan:
- **P2a (brief ini):** semua aturan hitung stok dan harga Fase 1 ditulis sebagai fungsi TypeScript murni di `packages/domain`, dengan tes unit dan **kumpulan contoh kasus** (fixture). Tidak ada database atau layar.
- **P2b (nanti, setelah P1 digabung):** skema Postgres, migrasi, RLS, dan fungsi database. Fungsi database P2b wajib lolos **contoh kasus yang sama** dari P2a, jadi pekerjaan ini tidak dibuang.

Sumber aturan: `docs/modul/produksi-ck/PRD.md` bagian 6.3, 6.4, dan keputusan 120, 121, 124, 125, 126, 129–134, 144, 146, dan 148. Bila brief ini bentrok dengan PRD, PRD yang menang. Berhenti dan tanya.

## Batas berkas (anti-tabrakan dengan C#2)
- **Boleh diubah:** `packages/domain/**` dan dua berkas laporan baru, `docs/modul/produksi-ck/DEV-P2a.md` dan `docs/modul/produksi-ck/QA-P2a.md`.
- **Jangan diubah:** `apps/**`, `packages/ui/**`, `packages/db/**`, `supabase/**`, `.github/**`, `tests/**`, `wrangler.jsonc`, `package.json` di akar, `pnpm-lock.yaml`, `DEV.md`, dan `QA.md`.
- Jangan menambah paket npm. Vitest sudah ada.
- Fungsi yang sudah dipakai layar (`formatNumber`, `formatRupiah`, `parseNonNegativeNumber`, `invoiceSubtotal`, `stockBalance`) tetap ada dengan bentuk pemanggilan yang sama.
- Bila ternyata perlu mengubah berkas di luar batas, berhenti dan tanya PM.

## Lingkup

### 1. Satuan dan konversi
- Tiap barang punya satu **satuan dasar** (g, ml, pcs, lembar) dan daftar satuan lain beserta isinya dalam satuan dasar (mis. 1 kg = 1.000 g, 1 sak = 25.000 g). Buat model untuk jumlah satuan berapa pun, karena PRD 6.3 menyebut dua tingkat dan keputusan 133 mencontohkan tiga.
- Fungsi konversi: jumlah dalam satuan apa pun → satuan dasar (mis. "2 kg → 2.000 g", keputusan 125).
- Opname per satuan (keputusan 133): rincian per satuan, diurutkan dari yang terbesar sampai terkecil, dijumlah ke satuan dasar. Isian kosong dihitung 0. Baris yang semua isiannya kosong berarti "belum dihitung", bukan 0.
- Harga modal untuk semua satuan dalam satu baris (keputusan 130), mis. `Rp16/g · Rp16.000/kg · Rp400.000/sak`, memakai format keputusan 126.

### 2. Harga faktur dan harga modal rata-rata tertimbang (keputusan 124, US-2.1)
- Harga faktur per satuan dasar = nominal ÷ jumlah dalam satuan dasar. Bisa juga dari harga satuan yang diisi langsung.
- Saat Faktur final: `harga_baru = (saldo_lama × harga_lama + jumlah_masuk × harga_faktur) ÷ (saldo_lama + jumlah_masuk)`. Bila saldo lama ≤ 0 atau barang belum punya harga, harga baru = harga faktur.
- Hanya Faktur final yang mengubah harga modal. Opname dan Stok Terbuang hanya mengubah jumlah.
- **Putar ulang:** Void Faktur dan Faktur bertanggal mundur dihitung ulang dengan memutar seluruh mutasi berurutan: tanggal, lalu opname awal, lalu nomor dokumen. Hasil Void sama persis dengan keadaan seandainya Faktur itu tidak pernah ada. Faktur mundur menghasilkan satu peringatan.
- Riwayat harga per Faktur: harga faktur, harga modal sebelum dan sesudahnya, selisih, dan persen naik.

### 3. Saldo stok, opname patokan, dan Telat Input (6.3, 6.4, keputusan 144, 146, 148)
- Jenis mutasi Fase 1: Faktur (masuk), Stok Terbuang (keluar), Stok Opname (saldo menjadi hasil fisik), dan Void dari masing-masing. Draf tidak mengubah stok. Rancang supaya jenis Fase 2 (Pakai Produksi, Hasil Produksi, Terjual, Koreksi Pemakaian) bisa ditambah tanpa mengubah aturan yang ada.
- Opname final **pertama** sebuah barang yang belum punya mutasi dicatat sebagai **Awal** (keputusan 148). Dokumen di hari yang sama dengan opname awal tetap menambah atau mengurangi stok.
- Opname berikutnya menjadi **patokan**. Dokumen yang bertanggal sama dengan atau sebelum opname, tetapi disimpan setelah opname final, menghasilkan penyesuaian **Telat Input** di tanggal opname. Hasilnya, saldo di tanggal opname tetap sama dengan hasil fisik.
- Kedelapan baris tabel 6.4 dan tabel "Telat Input tetap 0" wajib menjadi contoh kasus. Baris 7 dan 8 (Fase 2) cukup ditandai dilewati dengan alasannya.
- Void opname patokan memindahkan Telat Input ke opname final berikutnya bila ada. Bila tidak ada, penyesuaian itu hilang (baris 6).
- Contoh keputusan 144 wajib lolos: fisik 90 g (sistem 100, selisih −10), lalu Faktur +20 g bertanggal sebelum opname. Hasilnya: penyesuaian −20, saldo tetap 90, Selisih Opname total −30.

### 4. Larangan stok minus (keputusan 134)
- Pemeriksaan untuk Simpan final Stok Terbuang manual dan Void Faktur: tolak bila saldo **pada tanggal dokumen atau tanggal sesudahnya** menjadi minus. Pemeriksaan ini juga berlaku sebelum penyesuaian di hari yang sama.
- Galat per baris menyebut stok tersedia dan jumlah yang diminta, dalam satuan dasar dan satuan yang dipilih. Untuk Void Faktur, pesannya: "Stok <bahan> akan minus. Catat koreksinya dulu."
- Simpan Draf tidak diperiksa. Void yang mengembalikan stok selalu boleh.

### 5. Rekap Daftar Stok per periode (keputusan 146)
- Per barang untuk rentang tanggal: Awal, Masuk (Faktur), Keluar (Terbuang), Selisih Opname (Selisih Hitung + Telat Input), dan Akhir, dengan `Akhir = Awal + Masuk − Keluar + Selisih Opname`. Rincian selalu pas dijumlah ke totalnya.
- Void Stok Terbuang mengurangi kolom Keluar, dan Void Faktur mengurangi Masuk (keputusan 129).
- Status stok terhadap Min: "Di bawah Min" atau "Normal". Max sudah dihapus (keputusan 89, menggantikan 6.3).

### 6. Purchase Order dari Faktur (keputusan 120, 121)
- `Sisa = Dipesan − Sudah diterima − Diterima ini`. Sisa tidak pernah minus: jumlah yang melebihi sisa menjadi galat.
- Status PO hanya dari Faktur final: Menunggu, Diproses, atau Diterima, ditambah Draf dan Void. Faktur Draf tidak mengubah status.
- Syarat tombol Simpan aktif: minimal satu baris "Diterima" > 0 dan tidak ada yang melebihi sisa.

### 7. Angka dan ketelitian
- Format sesuai keputusan 126, memakai fungsi format yang sudah ada. Nol tidak pernah tampil `-0`.
- Hindari galat pecahan komputer (mis. 0,1 + 0,2). Usulkan aturan ketelitian di `DEV-P2a.md`: jumlah dalam satuan dasar sampai 3 desimal, harga modal disimpan lebih teliti dari tampilan, pembulatan hanya saat tampil. Postgres P2b akan memakai aturan yang sama.

### 8. Contoh kasus bersama (fixture)
- Simpan semua contoh kasus bagian 2–6 sebagai berkas data di `packages/domain/fixtures/` (JSON). Isinya: mutasi masuk, urutan simpan, dan hasil yang diharapkan.
- Tes Vitest membaca berkas ini. Di P2b, tes fungsi database akan membaca berkas yang sama.
- Tiap kasus diberi rujukan sumbernya (mis. "PRD 6.4 baris 3", "keputusan 124").

## Kriteria selesai
- [ ] `pnpm install --frozen-lockfile && pnpm typecheck && pnpm lint && pnpm test && pnpm build` lolos. CI hijau di `codex/p2a`.
- [ ] Semua contoh kasus bagian 2–6 ada di fixture dan lolos. Tiap baris tabel 6.4 punya kasus atau alasan dilewati.
- [ ] Contoh keputusan 144 dan rumus keputusan 124 (termasuk Void = seolah tidak pernah ada) lolos.
- [ ] Cakupan tes baris `packages/domain` ≥ 90% (laporkan angkanya).
- [ ] `git diff --stat main...codex/p2a` hanya menyentuh berkas yang diizinkan di "Batas berkas".
- [ ] `DEV-P2a.md`: daftar fungsi, aturan ketelitian, dan keputusan kecil beserta alasannya. Pertanyaan atau celah di PRD ditulis bernomor, bukan ditebak.
- [ ] `QA-P2a.md`: tiap kriteria → lolos/gagal + bukti.
- [ ] Tidak ada layar yang berubah, jadi tidak perlu pratinjau lokal. Laporkan saja hasilnya ke owner dan PM.

## Di luar lingkup
Database, migrasi, RLS, layar, impor Excel, aturan Fase 2 (produksi, penjualan, sub-resep, HPP), login.
