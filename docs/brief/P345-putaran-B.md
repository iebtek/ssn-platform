# P3–P5 · Putaran B — Komponen bersama di P4/P5 + CI lebih hemat (27 Nov 2026)

> Dikerjakan **C#1** di cabang `codex/p3` (lanjut). P3, P4, P5 sudah digabung ke `main` (owner approve 27 Nov). Aturan U1–U18 (`P345-tinjauan-owner-27nov.md`, `-b.md`) dan keputusan PRD 154–158 tetap berlaku.
> Acuan tampilan yang sudah disetujui owner: bagian **Peraga filter tanggal dan Select** di halaman `central-kitchen/contoh-komponen` (pratinjau `codex/p3`).

## Cara mulai
`git fetch origin && git merge origin/main` (tanpa rebase). C#2 dan C#3 tidak bekerja selama putaran ini, jadi kamu boleh menyentuh folder P4/P5 yang disebut di wilayah.

## Bagian 1 — U13/U14 di semua layar CK
1. Ganti **semua** `<select>` bawaan dengan `Pilihan` dari `_bersama/pilihan.tsx` (Baris per halaman 25/50/75/100, Kategori, Satuan, Supplier, Bahan, Alasan, dsb.). Berkas yang masih memakainya sekarang: `purchase-order/daftar.tsx`, `purchase-order/pembelian.tsx`, `daftar-stok/tampilan.tsx`, `stok-opname/layar.tsx`, `_bersama/dokumen.tsx`. Periksa ulang dengan `rg '<select|type="date"' apps/web/app/central-kitchen`. Hasil akhirnya harus kosong.
2. Filter tanggal di daftar PO, Faktur, Daftar Stok, Stok Opname, dan Stok Terbuang memakai `RentangTanggal`. Hapus salinan lokal `purchase-order/tanggal.tsx` dan `daftar-stok/tanggal.tsx` beserta impornya. Perilaku filter (rentang bawaan per layar, reset halaman ke 1, Hapus filter) tetap seperti sekarang.
3. Isian **satu tanggal** di formulir (tanggal PO, Faktur, Opname, Terbuang, `FormDokumen`) memakai pemilih satu tanggal bergaya kalender `RentangTanggal`: bulatan merah di tanggal terpilih, popover di laptop, dialog di HP. Buat `_bersama/pilih-tanggal.tsx` (ekspor `PilihTanggal`) yang memakai ulang kalendernya. Aturan tanggal yang sudah ada (mis. tidak boleh tanggal depan) tetap dicek.
4. `_bersama/dokumen.tsx`: dua isian "Dari tanggal / Sampai tanggal" di `DaftarDokumen` diganti satu tombol `RentangTanggal` di baris filter. Kolom Tanggal di `FormDokumen` memakai `PilihTanggal`. Bagian peraga di halaman contoh tetap.
5. Dropdown punya panah rata tengah vertikal dan tidak memunculkan pop-up bawaan browser, di 360 px dan 1280 px, terang dan gelap.

## Bagian 2 — CI lebih hemat (owner 27 Nov: 1 A, 2 A, 3 A)
Patokan sekarang: satu run ±14 menit, Playwright ±10 menit (±180 skenario: 3 proyek × terang/gelap).
1. **Cabang hanya menjalankan tes areanya** (`scripts/ci/checks.py` + `ci.yml`). Untuk ref `codex/*`, pilih berkas `tests/*.spec.ts` dari perubahan cabang terhadap `origin/main`:
   - Folder layar diubah → tes area itu, dipetakan di satu tabel yang mudah dibaca. Contoh: `purchase-order/`, `faktur-pembelian/` → `p4-*` dan `faktur`; `daftar-stok/`, `stok-opname/`, `stok-terbuang/` → `p5-*`; `bahan-baku/`, `supplier/` → `p3-*`.
   - Berkas tes yang diubah ikut dijalankan.
   - Selalu jalankan tes komponen bersama (`bersama-komponen`, `p3-peraga`); `contoh-komponen/` cukup memicu dua tes ini.
   - Perubahan bersama (`_bersama/`, `packages/**`, `playwright.config.ts`, `tests/` pembantu non-spec, `package.json`, `pnpm-lock.yaml`, `ci.yml`, `supabase/migrations/**`) → **seluruh** tes.
   - `main` tetap menjalankan seluruh tes.
   - Tambahkan uji unit untuk pemetaan ini di `scripts/ci/` (pola uji yang sudah ada).
2. **Cache.** Simpan browser Playwright (`~/.cache/ms-playwright`) dengan `actions/cache`, kunci = versi `@playwright/test`. Pustaka sistem tetap dipasang (`playwright install-deps`). Coba juga cache image Docker Supabase. Pertahankan **hanya bila terbukti lebih cepat**: tulis waktu sebelum dan sesudah di DEV-P3.md.
3. **Tema gelap hanya di `chromium-1280`.** Skenario `gelap` dilewati di `chromium-360` dan `webkit-360` (mis. `test.skip` berdasar nama proyek, dibuat satu fungsi pembantu yang dipakai semua spec). Tangkapan layar gelap 360 px yang sudah ada boleh tetap disimpan, tidak perlu dibuat ulang.
4. **Push ke `main` yang hanya mengubah dokumen** (`docs/**`, `*.md`) tidak menjalankan tes (pakai `paths-ignore` di pemicu `push`, atau langkah `scope` yang sama untuk `main`). Workflow "Migrasi ssn-staging" jangan diubah.
5. Jangan menambah job paralel atau sharding: menit GitHub terbatas.

## Wilayah
`apps/web/app/central-kitchen/**`, `tests/**`, `scripts/ci/**`, `.github/workflows/ci.yml` (hanya job `check`), `playwright.config.ts`, `docs/modul/produksi-ck/{DEV,QA}-P3.md`, `qa-screenshot/p3/`. Jangan mengubah migrasi atau `packages/db`. Bila perlu, berhenti dan tanya PM.

## Kriteria selesai
- `rg '<select|type="date"' apps/web/app/central-kitchen` kosong. Tidak ada `purchase-order/tanggal.tsx` dan `daftar-stok/tanggal.tsx`.
- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` lolos. Playwright **seluruh** tes lolos lokal sekali (perubahan menyentuh banyak area).
- Tangkapan layar hanya untuk layar yang berubah: daftar dan formulir dengan filter/pemilih tanggal, 360 px dan 1280 px.
- DEV-P3.md: pemetaan tes cabang, hasil cache (waktu sebelum dan sesudah), perkiraan jumlah skenario sebelum dan sesudah.
- Push `codex/p3`, laporan singkat, berhenti.

## Revisi owner setelah pratinjau putaran B (27 Nov)
Gambar: `docs/modul/produksi-ck/referensi-owner-putaran-b/`.
1. **Filter tanggal di HP belum rapi** (`1-*.png`). Teks rentang di tombol turun 2 baris dan baris filter berantakan ("Reset" sendirian di baris baru).
   - Tombol `RentangTanggal` tidak boleh turun baris (`whitespace-nowrap`). Di 360 px pakai format ringkas: "5–12 Nov 2026" untuk bulan yang sama, "28 Okt – 3 Nov 2026" untuk bulan berbeda. Laptop tetap format penuh.
   - Baris filter di HP: Cari + Kolom di baris pertama. Tanggal, Supplier/Status, dan Reset di baris kedua yang rapi (satu baris geser horizontal atau wrap sejajar), tinggi tombol sama.
   - Berlaku di semua daftar CK yang memakai pola ini.
2. **Daftar Stok: jarak Satuan ke Min terlalu jauh** (`2-*.png`). Kolom teks pendek (Jenis, Kategori, Satuan) selebar isinya. Kolom angka (Min, Awal, Akhir) lebar tetap yang cukup untuk angka. Sisa lebar tabel jatuh ke kolom **Nama Barang**, bukan ke Satuan. Jarak antarkolom terasa sama.
3. **Tombol hapus barang di formulir PO** (`3a-*.png` sekarang, `3b-*.png` acuan Faktur).
   - Daftar **Barang Dipesan** di PO memakai tata letak yang sama dengan **Barang Diterima** di Faktur: tabel satu baris per barang, ikon tempat sampah di ujung kanan baris, sejajar dengan isian. Tidak lagi kartu "Barang 1" dengan tombol "Hapus" bergaris.
   - Ikon tempat sampah **merah** (token warna destruktif) di PO dan Faktur, juga di formulir lain yang memakai ikon hapus baris (Opname, Terbuang).
   - Di HP tetap mengikuti pola Faktur di HP.

## Revisi owner ke-2 (27 Nov)
1. **U19** (`4-tabel-mepet-kanan.png`; mockup disetujui owner: `4b-mockup-jarak-tabel.html`): detail Faktur tersimpan, kolom Total (Rp) menempel ke tepi kanan tabel. Terapkan jarak tepi ±16 px dan antarkolom ±12 px **di satu tempat** (komponen tabel bersama: `_bersama/tabel.tsx` atau pembungkus di atas `packages/ui` Table; boleh mengubah `packages/ui/src/components/table.tsx` bila itu cara paling sederhana). Lepaskan padding khusus per layar yang bentrok. Periksa semua tabel CK: Bahan Baku, Supplier, PO, Faktur (isi dan baca saja), Daftar Stok, Opname, Terbuang, Contoh Komponen, di 360 dan 1280 px.
2. Di gambar yang sama, Satuan "Pack" terpotong jadi "Pac". Lebar kolom Satuan cukup untuk satuan terpanjang yang dipakai, atau teks turun baris.
3. **U20**: "2 ml" di bawah Diterima tampil padahal satuan = satuan dasar. Sembunyikan teks konversi bila satuan sama, di semua formulir dan detail.
4. Isian Tanggal di detail tersimpan masih putih seperti bisa diisi. Samakan dengan isian baca saja lain (abu, U11).
5. Tambahkan satu tes Playwright bersama yang memeriksa jarak tepi (sel pertama dan terakhir ≥ 12 px dari tepi tabel) untuk beberapa tabel CK, supaya tidak terulang.

## ~~Revisi owner ke-3~~ DIBATALKAN owner (27 Nov): versi 08b00bd sudah sesuai, jangan dikerjakan
Gambar `5a-*.png`, `5b-*.png` (masih mepet), `5c-acuan-mockup.png` (acuan), mockup `4b-mockup-jarak-tabel.html`. Ukuran PM di pratinjau 08b00bd: tepi sudah 16 px, tetapi antarkolom 12 px dan isian terasa rapat.
1. Ukuran mengikuti CSS mockup `.baru`: tepi kiri/kanan **16 px**, antarkolom **18 px** (kanan 6 + kiri 12), padding vertikal sel **10 px**, tinggi kepala ±44 px. Ubah konstanta di `_bersama/tabel-dasar.tsx` saja, lalu sesuaikan `tests/cek-jarak-tabel.ts` (tepi ≥ 16, antarkolom ≥ 18).
2. Kotak baca saja **Satuan** di detail Faktur warnanya lebih gelap dan teksnya di atas, tidak sama dengan kotak Harga/Diterima/Sisa/Total. Samakan: warna abu sama, teks rata tengah vertikal, tinggi sama.
3. Bandingkan berdampingan dengan mockup di 1280 px (buka berkas mockup di Playwright, tangkap layar keduanya) dan lampirkan di QA-P3.md.
