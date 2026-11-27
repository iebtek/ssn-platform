# P3–P5 · Tambahan 5 — Tinjauan owner ketiga (27 Nov 2026)

> Lanjutan `P345-tinjauan-owner-27nov-b.md` (aturan U1–U18 tetap berlaku). Gambar acuan: `docs/modul/produksi-ck/referensi-owner-tinjauan-27nov-c/`. PRD: keputusan 156–158.
> Putaran ini hanya **C#2 (P4)** dan **C#3 (P5)**. Dropdown bawaan browser di P4/P5 (poin owner 2, `p5-2-*.png`) **tidak** dikerjakan sekarang: menunggu P3 digabung, lalu C#1 memasang `Pilihan`/`RentangTanggal` di P4/P5 (putaran B).

## Cara mulai (keduanya)
Lanjut di cabangmu sendiri: `git fetch origin && git merge origin/main` (tanpa rebase). Migrasi di commit tersendiri. Jalankan **seluruh** `pnpm exec supabase test db` bila ada migrasi. Setelah selesai, matikan Supabase lokal jalurmu (AGENTS.md).

## C#2 — P4 Pembelian
1. **Hapus Salin teks** (`p4-1-*.png`, keputusan 156). Detail PO final: tombol **Tindakan ▾ dihapus** karena isinya kosong. Bar bawah PO final = Void, Cetak, Buat Faktur Pembelian (yang terakhir hanya Menunggu/Diproses). Hapus kode, tes, dan teks yang hanya dipakai Salin teks.

Wilayah: `apps/web/app/central-kitchen/purchase-order/**`, `tests/p4-*.spec.ts`, `docs/modul/produksi-ck/{DEV,QA}-P4.md`, `qa-screenshot/p4/`.

## C#3 — P5 Stok
1. **Tabel Daftar Stok lebih rapat** (`p5-3-*.png`): tinggi baris ±40 px di 1280 px (padding sel vertikal ±7 px), kepala grup tetap terbaca. Terapkan juga di tabel daftar Stok Opname dan Stok Terbuang bila sama renggangnya.
2. **Menu Kolom rincian per grup** (keputusan 158, acuan interaktif `mockup-kolom-daftar-stok.html`, buka di browser):
   - Bagian **Kolom**: Jenis, Kategori, Satuan, Min, Awal, Akhir, Status (centang per kolom, dua kolom).
   - Bagian **Rincian**: satu sakelar per grup dengan daftar subkolom di bawah namanya: Masuk (Faktur, Hasil Produksi), Keluar (Terjual, Terbuang, Pakai Produksi), Selisih Opname (Selisih Hitung, Telat Input), plus tautan "Tampilkan semua / Sembunyikan semua".
   - Tanda **▸/▾** di judul grup tabel membuka/menutup rincian grup itu (status sama dengan sakelar). Kolom Total grup selalu tampil.
   - Bawaan: semua rincian tertutup. Pilihan boleh diingat per perangkat (localStorage, dibungkus try/catch).
3. **Label ganda di Stok Terbuang** (`p5-5-*.png`): di 1280 px label "Satuan" dan "Alasan" hanya di kepala tabel; label di dalam sel hanya untuk tampilan HP (kartu) atau `sr-only`. Cek pola yang sama di Stok Opname.
4. **Jumlah dobel** (`p5-6-*.png`): teks konversi tampil **hanya bila satuan berbeda dari satuan dasar**, di bawah kotak isian, format `= 4.000 gram`. Bila satuan = dasar, tidak ada teks tambahan. Berlaku Stok Terbuang dan Stok Opname.
5. **Foto wajib Stok Terbuang** (keputusan 157):
   - Tepat **1 foto per baris**. Kolom baru `ck.stok_terbuang_baris.foto_path text`. Draf boleh tanpa foto; **Simpan Final ditolak** bila ada baris tanpa foto, dicek di layar **dan** di fungsi database (pesan galat yang jelas, sebut barangnya).
   - Penyimpanan: bucket Supabase Storage **privat** `ck-terbuang-foto` (dibuat di migrasi), jalur `<terbuang_id>/<baris_id>.jpg`. Kebijakan `storage.objects`: baca/tulis/hapus hanya untuk peran yang boleh membuka CK (`public.boleh_buka_ck()`), dan hanya di bucket itu. Batas ukuran file bucket 2 MB, tipe `image/jpeg`.
   - Di layar: tombol "Ambil/Pilih foto" per baris (`<input type="file" accept="image/*">`, di HP muncul kamera atau galeri). Foto **dikecilkan di perangkat** sebelum diunggah: sisi terpanjang 1280 px, JPEG kualitas ±0,7 (target ±150 KB). Tampilkan gambar kecil + tombol ganti; detail tersimpan menampilkan gambar kecil yang bisa diklik untuk diperbesar (dialog), pakai URL bertanda tangan (signed URL).
   - Hapus Draf: setelah RPC berhasil, layar menghapus foto draf itu dari Storage. Void: foto tetap disimpan.
   - CI: langkah `supabase start` di `.github/workflows/ci.yml` mengecualikan `storage-api` dan `imgproxy`. **Boleh** (khusus putaran ini) menghapus `storage-api` dari daftar `-x` bila migrasi atau tes memerlukannya; sebut di DEV-P5. `supabase/config.jsonc` tidak perlu diubah kecuali benar-benar perlu.
   - Tes: pgTAP untuk kebijakan bucket (peran non-CK ditolak) dan penolakan Simpan Final tanpa foto; Playwright alur unggah foto dengan berkas contoh kecil di `tests/` (fiktif).
   - Migrasi: `20261127000700_ck_p5_foto_terbuang.sql`.

Wilayah: `apps/web/app/central-kitchen/{daftar-stok,stok-opname,stok-terbuang}/**`, `supabase/migrations/20261127000700_*`, `supabase/tests/p5_*`, `tests/p5-*.spec.ts`, berkas contoh foto di `tests/`, `.github/workflows/ci.yml` (hanya baris `-x` di atas), `docs/modul/produksi-ck/{DEV,QA}-P5.md`, `qa-screenshot/p5/`. Bila perlu mengubah `_bersama/`, berhenti dan tanya PM.

## Kriteria selesai (keduanya)
- Semua poin di atas, U1–U18 tetap terpenuhi, 360 px dan 1280 px.
- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` + Playwright layar yang berubah lolos lokal; tangkapan layar hanya layar yang berubah.
- Push cabang, laporan singkat (sebut commit migrasi bila ada), berhenti.
