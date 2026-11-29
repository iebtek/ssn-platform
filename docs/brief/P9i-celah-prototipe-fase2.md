# P9i — Tutup celah prototipe fase 2 sebelum uji owner

> Dibuat PM 29 Nov 2026 (owner 2 A). Untuk **C#2**, cabang `codex/p9i` dari `origin/main` (`.worktrees/p4`, jalur 2). Dasar: `docs/modul/produksi-ck/AUDIT-FASE2-PROTOTIPE.md` (celah 1, 3, 4) dan PRD keputusan yang disebut. Prototipe tetap memakai data contoh, kecuali Pembeli yang sudah tersambung database.

## Lingkup
1. **Celah 1 · Pembeli di Nota dan WhatsApp memakai master** (PRD 186, 192, 198):
   - Pilihan Pembeli, filter, dan penerima Kirim ke WA di Penjualan mengambil **master Pembeli aktif** dari database (fungsi baca yang sudah dipakai menu Pembeli).
   - Pembeli nonaktif tidak bisa dipilih di Nota baru, tetapi tetap tampil di Nota lama.
   - Nomor WA diambil dari master, bukan data contoh.
   - Data Nota lain tetap contoh.
2. **Celah 3 · Koreksi Log lengkap** (PRD 167, 172; §7 baris 1198–1201):
   - Berat sebelum proses berupa isian angka.
   - Koreksi berat atau tahap masak bisa diperagakan untuk semua jenis produk, bukan hanya Sub Produk.
   - Peringatan minus bahan packing ditampilkan dari hitungan domain P9a (`packages/domain/src/produksi/log.ts`). Simpan tetap boleh, sesuai aturan "minus boleh dengan peringatan".
3. **Celah 4 · Hasil sampingan dan Gagal QC bisa ditelusuri** (PRD 163, 171, 194):
   - Hasil sampingan (mis. kulit sisa produksi Minyak Bawang) bisa dicatat jumlahnya di Log dengan modal Rp0.
   - Dari Log, dokumen Stok Terbuang otomatis Gagal QC bisa dibuka rinciannya (data contoh), dan rincian itu menautkan balik ke Log.

## Aturan tampilan
- Pakai komponen dan pola yang sudah ada di layar fase 2 (U1–U32, `AGENTS.md` "Contoh dulu sebelum menata"). Sebut komponen asal di DEV.
- **Bila suatu celah butuh tata letak baru yang belum ada contohnya, berhenti dan lapor ke PM** (PM membuat mockup untuk owner dulu). Jangan mengarang.

## Wilayah berkas
`apps/web/app/central-kitchen/{penjualan-ke-outlet,log-produksi}/**`, `tests/p9i-*` + tes yang sudah ada untuk dua layar itu bila harapannya berubah karena aturan di atas, `docs/modul/produksi-ck/DEV-P9i.md`, `QA-P9i.md`, serta update status butir terkait di `AUDIT-FASE2-PROTOTIPE.md`. **Jangan menyentuh `_bersama/**`** (dipakai C#3 di P9j), `packages/domain/src/**`, atau migrasi. Bila perlu fungsi bersama baru, salin lokal ke layarmu dan sebut di DEV.

## Kriteria selesai
Ketiga celah bisa diperagakan di 360 dan 1280 (terang). Tes Playwright untuk alur Pembeli → Nota → WA, koreksi Log + peringatan minus, dan hasil sampingan + tautan Gagal QC dua arah lolos. Typecheck, lint, dan build lolos. Commit, push, lapor singkat, berhenti.
