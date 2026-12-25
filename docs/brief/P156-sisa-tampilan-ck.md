# P156 · Sisa tampilan CK: halaman kosong dan persetujuan Stok Terbuang (cabang `codex/p156`)

**Tujuan:** dua sisa tampilan Central Kitchen yang sudah ditampung sesuai Hub dan mockup. Owner 25 Des 2026 (1 A), sampai Staging. Tanpa perubahan hak akses, aturan stok, atau data; tanpa migrasi.

## Butir (satu commit per butir)
1. **BUG-78:** `docs/brief/bug/BUG-78-halaman-kosong-ck-belum-ikut-hub.md` (Hasil diminta seluruhnya).
2. **BUG-82:** `docs/brief/bug/BUG-82-sisa-persetujuan-stok-terbuang.md` butir 1–6 dan bagian Batas. Bila satu butir ternyata butuh migrasi atau mengubah aturan, jangan dikerjakan; laporkan ke PM.

Nomor baris pada kartu bisa sudah bergeser; cek kode sekarang. Sebagian mungkin sudah dibereskan tugas lain (P143, P147): jangan diulang, sebutkan.

## Cara uji Owner
Laptop dan HP: cari kata yang tidak ada di Inventori Stok dan rincian Opname (muncul ilustrasi dan tombol Hapus pencarian dan filter). Buka rincian Stok Terbuang Menunggu persetujuan: ada peran pelaku di riwayat dan pengingat periksa stok.

## Selesai bila
typecheck, lint, tes unit, build, tes browser terkait 360 dan 1280 lulus; DEV-P156 dan QA-P156 di `docs/modul/central-kitchen/`; push.
