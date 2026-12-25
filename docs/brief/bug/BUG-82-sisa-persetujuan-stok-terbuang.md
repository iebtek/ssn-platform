# BUG-82 · Sisa persetujuan Stok Terbuang CK

**Tujuan:** rincian Stok Terbuang sama dengan mockup yang disetujui, dan sisa tinjauan P132 tuntas.

Status: tampungan. Owner 24 Des 2026 (187 A): P132 digabung ke Staging dulu, bagian ini menyusul. Dikerjakan bersama paket revisi CK berikutnya.

## Hasil diminta
1. Riwayat di rincian menampilkan peran pelaku di tiap baris, sesuai mockup.
2. Rincian Menunggu persetujuan menampilkan pengingat "Periksa kembali stok tersedia", sesuai mockup.
3. Bila versi daftar dan rincian berbeda, rincian ikut disegarkan sekali, bukan hanya daftar (`stok-opname/layar.tsx`, `versiBerbeda`).
4. Tes tambahan: Perbaiki dengan foto pengganti, dan popup Setujui berisi info Telat Input di 360x520.
5. Bukti layar di `QA-P132.md` diambil ulang, termasuk popup Ajukan, popup Setujui, rincian Ditolak, dan daftar berstatus baru, terang dan gelap.
6. `docs/modul/hrd/DEV-P133.md` baris 19: nomor migrasi P132 dikembalikan ke catatan aslinya.

## Batas
- Draf yang pernah ditolak tetap tidak bisa dihapus (Owner 186 A). Tulis sebagai keputusan di DEV-P132.
- Hak akses dan aturan stok tidak berubah.

## Acuan
Mockup: `docs/modul/central-kitchen/referensi-persetujuan-terbuang/`. Brief asal: `docs/brief/P132-persetujuan-stok-terbuang-ck.md`.
