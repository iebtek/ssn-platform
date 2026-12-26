# P169-B · Samakan tampilan tahap 2: unggah berkas, Keterangan dan pesan galat (cabang `codex/p169-b`)

**Tujuan:** isian unggah, Keterangan dan pesan galat tampil sama di semua layar, sesuai mockup dan Design Hub. Owner `LOCK P169` 27 Des 2026.

Kartu Owner P169 dibagi dua agent. Brief ini hanya **unggah, Keterangan dan galat**. Tombol saringan, Kolom, Cari dan baris panel ada di `P169` (agent lain, sedang jalan bersamaan): jangan disentuh. Di berkas yang sama, ubah hanya elemen wilayahmu dan jangan memformat ulang baris lain.

## Bacaan
- `AGENTS.md`, `CLAUDE.md`, `docs/panduan/design-system/`.
- `docs/brief/P165-penyelarasan-tampilan.md` (nilai wajib).
- Di laptop saja, jangan disalin ke repo: `/Users/iebtek/Documents/claude-project/audit-gaya-26des/AUDIT-ISIAN.md` (komponen 06, 07, 31, 32 dan tabel unggah) dan `/Users/iebtek/Documents/claude-project/acuan-popup-buat-pengajuan/index.html`. Audit dibuat sebelum P164–P168, jadi cocokkan dulu dengan kode dan browser sekarang.

## Diminta
1. **Unggah foto/berkas:** tombol "Pilih foto" atau "Pilih berkas" + status + daftar berkas yang bisa dihapus, bukan tombol bawaan browser. Pakai ulang pola yang sudah ada (`_bersama/pilih-berkas.tsx` dan popup Pengajuan di `outlet/pengajuan-saya/formulir.tsx`). Periksa semua pemakai `type="file"`: impor Acuan Produksi, Bahan Baku dan Omzet; Foto Nota; Foto QC; Foto Stok Terbuang; QRIS Supplier; Broadcast; CheckPoint; Data Karyawan (form pengajuan); Maintenance; Bayar Supplier; foto Produk. Kartu kamera yang sekaligus pratinjau (CheckPoint, Absen) dan tombol potret tetap bentuknya; samakan fokus dan huruf saja.
2. **Keterangan / textarea:** minimal tinggi 92, padding 9px 11px, ada contoh tulisan sesuai konteks isiannya ("Contoh: ..."), tanpa nama orang atau data asli. Fokus sama dengan isian lain. Dialog alasan pendek boleh tetap mengikuti jumlah baris; sebut mana saja di QA.
3. **Pesan galat** yang sudah ada tampil tepat di bawah isian yang salah, terhubung lewat `aria-describedby` dan `aria-invalid`, terbaca di mode gelap. Galat simpan/muat yang bukan milik satu isian tetap di tempat sekarang. **Tidak menambah aturan validasi atau mengubah bunyi pesan.**
4. **Design Hub** diperbarui untuk ketiga pola.

## Tidak boleh berubah
Aturan bisnis, hak akses, database, migrasi, server. Perilaku unggah: kamera atau galeri, satu atau banyak berkas, batas jumlah, tipe dan ukuran, pengecilan foto, unggah ulang, dan antrean luring harus persis seperti sekarang. Bila penyeragaman tidak bisa dilakukan tanpa mengubah perilaku di suatu layar, biarkan layar itu dan laporkan.

## Tes yang boleh diubah
Hanya asersi yang menguji tampilan lama: label atau tombol pemicu unggah, tinggi textarea, dan letak pesan galat. Sebut tiap asersi yang diubah (lama ke baru) di laporan. Tes perilaku unggah dan validasi tidak boleh dilonggarkan atau dihapus.

## Cara uji Owner (Staging, HP dan laptop)
1. Broadcast atau Maintenance: pilih foto/berkas, hapus satu, kirim seperti biasa.
2. Buka satu isian Keterangan (mis. Data Pembeli): ada contoh tulisan.
3. Isi satu formulir dengan salah: pesan muncul di bawah isian yang salah.

## Bukti
- Tes Playwright mengukur pada elemennya (tombol unggah dan daftar berkas, hapus berkas, tinggi textarea, placeholder, hubungan galat) di 360 dan 1280. Tunggu animasi selesai sebelum mengukur popup atau laci.
- Jalankan typecheck, lint, tes, build (`scripts/lokal/jalur.mjs`, jalur sendiri) dan tes layar yang disentuh. Matikan Supabase sesudahnya.
- Tangkapan 360 dan 1280, terang dan gelap, data buatan, di `docs/modul/ui/qa-screenshot/p169-b/`; tes hanya menulis ke `docs/` bila `SSN_TANGKAPAN=1`.
- `docs/modul/ui/DEV-P169-B.md` dan `QA-P169-B.md`: hanya yang benar-benar terbukti. Layar yang belum dibuka disebut satu per satu. Jangan menulis Owner sudah mengukur atau menguji apa pun.
