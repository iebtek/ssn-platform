# P11d: Sambung layar Rencana Produksi + Log Produksi ke database, dan dokumen Gagal QC di Stok Terbuang

> Dibuat PM 30 Nov 2026. Untuk **C#2**, cabang `codex/p11d` (`.worktrees/p4`, jalur 2).
> Acuan: `skema-fase2.md` bagian 9 (final, butir 9.2c–g), kontrak RPC `DEV-P9l.md` dan perluasannya di `DEV-P11a.md`. Layar = prototipe yang sudah owner setujui, **tidak diubah tampilannya**.

## Dasar cabang
- Buat dari `origin/codex/p10i` (milikmu, kartu HP di `form-rencana.tsx`/`form-log.tsx`, sedang menunggu uji owner). Setelah P10i masuk `main`, rebase ke `origin/main` sebelum lapor selesai.
- Pertahankan kartu HP dan cetak P10i; ganti sumber data saja.

## Lingkup
1. **Rencana Produksi** membaca/menulis lewat `ck_rencana`, `ck_simpan_rencana`, `ck_void_rencana`, menggantikan data contoh:
   - Daftar, rincian (sisa dan Total Kebutuhan Bahan dari server), Simpan Draf/Simpan, Void sebagian per baris dengan alasan, pelaku, dan waktu Void (9.2e).
   - Produk dan varian dari Acuan aktif di database.
2. **Log Produksi** membaca/menulis lewat `ck_log_produksi`, `ck_simpan_log_masak`, `ck_simpan_packing`, `ck_selesaikan_log`, `ck_void_log`:
   - Log dari Rencana dan di luar Rencana, Ubah hasil masak (koreksi 9.2f), kejadian Packing dengan Gagal QC (catatan + foto QC 1–3 memakai unggah foto privat Stok Terbuang yang sudah ada), Selesaikan, Void.
   - "Lebih dari standar" tampil terpisah dari Waste (9.2c, `lebih_dari_standar`).
   - Peringatan stok minus dan Telat Input memakai komponen yang sudah ada (mis. `InfoTelatInput`, peringatan minus P7f). Bila prototipe tidak punya tempatnya, tulis di "Sisa untuk PM", jangan buat desain baru.
3. **Stok Terbuang**: dokumen Gagal QC otomatis tampil di daftar dengan tautan balik ke Log (`log_rujukan_id`, `log_rujukan_nomor`, 9.2d). Dokumen ini baca saja di Stok Terbuang; koreksi/Void hanya lewat Log.
4. Hak per peran mengikuti skema bagian 1. Pesan galat RPC memakai pola galat fase 1. Pola sambung data sama dengan layar fase 1 (paket `@ssn/db`, sesi data, muat ulang di latar).
5. Lencana "Prototipe" **tetap** (dihapus serentak setelah gelombang 3).

## Di luar lingkup
- Acuan (P11c), Penjualan/Harga (P11e), Inventori Stok dan Beranda (P11f).
- Mengisi `ck.aturan_stok_produksi.mulai` (cut-off hari-H).
- Migrasi baru hanya bila kontrak P11a kurang; stempel `20261201001500`–`001900`, sertakan pgTAP, dan tulis alasannya di DEV.

## Tes
- Playwright Chromium 360/1280 dengan database lokal: Rencana Draf → Simpan → Void sebagian; Log dari Rencana sampai Selesai dengan saldo bahan turun dan saldo hasil naik; Ubah hasil masak; Packing dengan Gagal QC → dokumen muncul di Stok Terbuang dengan tautan ke Log; Void Log membalik semuanya; stok minus → peringatan; akses per peran (Owner, Manager, Inventory sesuai hak; akun di luar CK ditolak).
- Tes lama yang bergantung pada data contoh Rencana/Log dipindah ke fixture database atau dicatat di QA dengan alasannya.
- Typecheck, lint, unit, build lulus.

## Wilayah berkas
- `apps/web/app/central-kitchen/rencana-produksi/`, `log-produksi/`, `stok-terbuang/` (daftar dan tautan Gagal QC saja), `packages/db` bila perlu, `supabase/` hanya bila perlu (lihat di atas), `tests/`, `docs/modul/produksi-ck/DEV-P11d.md`, `QA-P11d.md`.

## Kriteria selesai
- Dua layar memakai data database tanpa perubahan tampilan; dokumen Gagal QC tampil di Stok Terbuang.
- Commit, push, lapor singkat, berhenti.
