# STATUS — SSN Platform

> **Keputusan owner 29 Nov: LIVE fase 1 + fase 2 sekaligus** (fase 1 sendirian membuat saldo bahan salah karena pemakaian masak belum tercatat). Urutan: owner cek prototipe fase 2 di Staging → PM rancang database fase 2 → 3 agent sambung database → uji tim CK fase 1+2 (langkah 17) → rilis. Target ±2–4 hari kerja, bergantung jeda tinjauan.
>
> Terakhir diperbarui: 28 Nov 2026 malam (langkah 1–15b selesai di `main`; 16 berjalan; berikutnya 17 uji tim CK). Fase 2 berjalan paralel: prototipe P8 + revisi P8r (baris 20).

## Serah terima sesi PM (29 Nov 2026, ±16.50 WIB)
- ✅ Digabung ke `main` (CI cabang hijau, urutan serah terima 14.40): `p8e3b`, `p8g1` (+ perbaikan axe label tombol Status), `p8e1`, `p8g2` (berisi p8e2), `p8g3` (berisi P8f). Migrasi Staging hijau sampai `ck.pembeli`. CI `main` hijau di `93c41a6`.
- ✅ **P6r** digabung (owner 1 B, 2 A): jalur CI kedua `ci2`; Cadangan, Jalur Prod, Uji pulih pindah ke runner laptop (variabel `CADANGAN_RUNNER=github` untuk kembali). Alasan: job server GitHub ditolak (pembayaran/batas belanja), cadangan 28–29 Nov gagal. Cadangan Staging manual dari laptop ✅ 29 Nov 16.48 (run 46249109088).
- **Dua runner laptop**: `laptop-owner` (`~/actions-runner`, `.env` `SSN_JALUR_RUNNER=ci`) dan `laptop-owner-2` (`~/actions-runner-2`, `ci2`), label `ssn`. Folder pnpm per runner (`f77907c`), `uji-bersamaan` terima `ci2` (`93c41a6`). Docker Desktop memori 10 GB (cadangan setelan `settings-store.json.bak-20261129`). Bila antrean lama padahal runner menganggur: restart `svc.sh stop/start` di kedua folder (koneksi broker sempat macet setelah Docker restart).
- Panel `alat-pm/pantau-codex.py`: bagian CI (main, Runner 1/2, antre, terakhir); kolom CI agent membaca cabang worktree.
- **Pantau**: cadangan terjadwal pertama di laptop 02.07 WIB 30 Nov (laptop harus menyala, tercolok, tidak tidur; panduan `docs/panduan/runner-laptop.md`). Tes goyah WebKit-360 di Daftar Stok (`p5-stok` "Detail Stok", `alur-stok`) muncul 2× → kandidat tugas stabilisasi.
- **P8h berjalan** (brief `docs/brief/P8h-filter-kop-wa-tes-stabil.md`): P8h1 dan P8h2 CI hijau, owner cek Staging → revisi (PRD 195–198: kartu resep 1 batch + kemasan cukup varian, Acuan Packing Hapus di mode Ubah + Cetak tanpa harga, Kirim ke WA laptop lewat WhatsApp Web). C#1 `codex/p8h1` dan C#2 `codex/p8h2` mengerjakan revisi; C#3 `codex/p8h3` stabilkan tes WebKit Daftar Stok. Gabung setelah CI hijau + owner OK.
- Tulisan login Google "to continue to …supabase.co": owner 2 C (29 Nov) biarkan dulu. Opsi bila diangkat lagi: verifikasi merek Google (gratis, perlu halaman Kebijakan Privasi) atau domain kustom Supabase (berbayar).
- Menyusul: kelompok varian Daftar Stok menunggu database fase 2; owner OK semua prototipe → PM rancang database fase 2.
- Agent: C#1 `.worktrees/p3`, C#2 `.worktrees/p4`, C#3 `.worktrees/p5`. Kredit Codex sering habis — kabari owner.

## Keputusan yang berlaku
- 26 Nov 2026 (owner): peran final **Owner, Manager, HRD, Logistik, Inventory** (PPIC dihapus, tugasnya ke Inventory). Area kerja: Team Outlet/CK tanpa login (seperti Prod), Central Kitchen dan Head Office lewat login Gmail sesuai peran. Undangan tanpa email otomatis; Owner mengabari lewat WA.
Ringkasan di `docs/kajian-stack.md` bagian 0 dan 10.12. Urutan modul: CK → Inventory Outlet → POS + Promo → Shopee/TikTok → HRD.

## Catatan
- PRD CK di `docs/modul/produksi-ck/PRD.md` adalah salinan dari SN-Sistem: aturan bisnis berlaku, keputusan tampilan lama tidak berlaku, bagian Apps Script akan ditulis ulang.
- Temuan tinjauan P0 (tes WebKit, `preview.css`) sudah beres di P0b/P0c.
- Catatan kecil tinjauan P0e Tambahan 1 (tidak menghalangi): kotak isian Faktur 32 px sedangkan tombol 36 px; diseragamkan saat Faktur asli dibangun (P4).
- Catatan kecil tinjauan P0c (tidak menghalangi): Dashboard Head Office hanya punya satu angka per kartu grup; logo di mode terang juga beralas putih (tampak kotak tipis di menu samping abu muda).
- Belum dicek: apakah R2 wajib kartu; apakah salinan malam dihitung aktivitas sehingga project gratis tidak dijeda saat libur panjang.
