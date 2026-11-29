# P9g — Audit prototipe fase 2 terhadap PRD (hanya laporan)

> Dibuat PM 29 Nov 2026 (owner 1 A). Untuk **C#2**, cabang `codex/p9g` dari `origin/main` (`.worktrees/p4`, jalur 2). Pola sama dengan **P7a** (`AUDIT-FASE1.md`). **Tanpa mengubah kode.**

## Tujuan
Sebelum owner menguji prototipe fase 2 di Staging, dan sebelum PM memfinalkan `skema-fase2.md`, pastikan setiap aturan fase 2 di PRD sudah tampil di prototipe. Bila belum, catat sebagai celah. Celah yang ditemukan sekarang lebih murah daripada yang ditemukan owner atau tim saat uji.

## Sumber
- `docs/modul/produksi-ck/PRD.md` bagian 7 **"Fase 2 — Produksi dan Penjualan CK"** (±baris 1132–1216), bagian 6.3–6.4, skenario fase 2 di bagian 8, dan keputusan owner bagian 9 nomor **155–202**. Keputusan yang lebih baru mengalahkan yang lama; sebut bila ada yang bentrok.
- Aturan hitung P9a (`packages/domain/src/produksi/*`, `penjualan.ts`), `docs/modul/produksi-ck/skema-fase2.md` (DRAF), `docs/brief/antrean-fase2-minor.md`.
- Layar prototipe: `apps/web/app/central-kitchen/` → `acuan-produksi`, `acuan-packing`, `rencana-produksi`, `log-produksi`, `penjualan-ke-outlet`, `harga-produk`, `data-pembeli`, serta bagian fase 2 di `daftar-stok`.
- Aturan tampilan yang berlaku: U1–U32 (keputusan tampilan lama di PRD tidak berlaku, lihat "Cara membaca dokumen ini").

## Isi `docs/modul/produksi-ck/AUDIT-FASE2-PROTOTIPE.md`
1. Tabel per butir: butir PRD (kutip singkat + nomor baris/keputusan), layar, status (**Ada di prototipe / Sebagian / Belum ada / Menunggu database / Sengaja ditunda**), bukti (berkas + baris, nama tes, atau langkah coba di jalur 2), dan catatan.
   - "Menunggu database" hanya untuk perilaku yang memang tidak bisa diperagakan dengan data contoh (mis. stok benar-benar terpotong), dan prototipe sudah menunjukkan tempatnya.
   - "Sengaja ditunda" hanya bila ada keputusan owner tertulis.
2. Bagian khusus **"Masukan untuk skema database fase 2"**: aturan PRD yang belum tercermin di `skema-fase2.md` (kolom, tabel, RPC, atau hak peran yang kurang).
3. Ringkasan di atas: jumlah butir per status, lalu daftar celah yang perlu dikerjakan sebelum owner menguji, diurutkan dari risiko terbesar. Tiap celah diberi usulan perbaikan satu baris dan besarnya (kecil/sedang/besar).

## Wilayah berkas
Hanya `docs/modul/produksi-ck/AUDIT-FASE2-PROTOTIPE.md`. Dilarang mengubah kode, tes, migrasi, atau berkas lain.

## Kriteria selesai
Semua butir PRD fase 2 dan keputusan 155–202 tercantum dengan status dan bukti. Matikan Supabase jalur 2 bila dinyalakan, commit, push `codex/p9g`, lapor singkat (jumlah per status + 5 celah teratas + jumlah masukan skema), lalu berhenti.
