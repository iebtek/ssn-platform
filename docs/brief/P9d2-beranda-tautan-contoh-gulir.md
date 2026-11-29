# P9d2 — Beranda CK: satu tautan "Perlu dibeli" + contoh untuk uji gulir

> Dibuat PM 29 Nov 2026 (owner 1 A, 2 A, 3 A setelah cek Staging). Untuk **C#3 setelah P9j selesai** (wilayah `page.tsx`/`beranda/**` sama), cabang `codex/p9d2` dari `origin/main` terbaru (`.worktrees/p5`, jalur 3). Gambar owner: `docs/modul/produksi-ck/referensi-beranda-ck/12-dua-tautan-perlu-dibeli.png`. Mengubah mockup revisi 6 pada dua hal berikut, sisanya tetap.

## Lingkup
1. **Kartu "Stok perlu dibeli"**: kaki cukup **satu tautan "Buka Purchase Order →"**. Tautan "Buka Daftar Stok →" dihapus dari kartu ini. Kartu lain tidak berubah.
2. **Contoh untuk uji gulir** (data [Contoh], hilang otomatis saat integrasi fase 2):
   - Perlu dibeli · bagian "kurang untuk rencana": **6 bahan [Contoh]**, sehingga bersama data asli di bawah Min totalnya > 5.
   - Produksi hari ini: **6 produk [Contoh]**.
   - Nama dan angka masuk akal untuk dapur CK. Pakai sumber contoh yang sudah ada (`rencana-produksi/contoh.ts`, `log-produksi/sesi.ts`) bila memungkinkan, dan jangan mengubah layar lain.
3. **Grafik Penjualan vs pembelian** (owner 1 A, 2 A; gambar `13-grafik-turun-di-bawah-nol.png`):
   - Garis turun di bawah nol dan ada gelombang di tanggal tanpa data, akibat lengkung `type="natural"` pada data jarang. Ganti dengan `type="monotone"` (tidak melewati titik data) **khusus grafik ini**, dan jangan ubah `gaya/**`.
   - Penjualan [Contoh] untuk grafik disebar ke 90 hari terakhir (nilai harian masuk akal), supaya total 7 hari / 30 hari / 3 bulan berbeda. Sumber contoh boleh lokal di `beranda/**`. Prototipe Penjualan tidak diubah.
   - Tes: total dan selisih berubah saat rentang diganti, dan tidak ada titik grafik < 0.
4. Tes: daftar dua kartu itu bergulir (> 5 baris laptop, > 4 HP), teks "N item · gulir untuk melihat semua" tampil, kartu Perlu dibeli hanya punya satu tautan. Garis kaki semua kartu tetap sejajar.

## Kriteria selesai
Typecheck, lint, build, `tests/p9d-*` + `gaya.spec` + `p8e3` lolos di 360/1280 terang dan gelap. Tangkapan baru di `qa-screenshot/p9d/`. Commit, push, lapor singkat, berhenti.
