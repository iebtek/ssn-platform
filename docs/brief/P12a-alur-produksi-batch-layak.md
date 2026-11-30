# P12a: Alur produksi — progres batch Rencana, Layak/Tidak layak saat masak dan packing, kartu Beranda

> Dibuat PM 1 Des 2026 dari uji Staging owner (temuan 2, 3, 5, 6). Untuk **C#1**, cabang `codex/p12a` dari `origin/main` (`.worktrees/p3`).
> Acuan visual (WAJIB, 100%): `docs/modul/produksi-ck/referensi-uji-staging-1des/mockup/Masak-Laptop.dc.html`, `Packing-Laptop.dc.html`, `Packing-HP.dc.html` (buka di browser). Tangkapan owner: `docs/modul/produksi-ck/referensi-uji-staging-1des/`.
> Komponen/kelas mengikuti layar Log yang ada (Isian, Angka, KartuRingkasan, Status).

## Keputusan owner (1 Des 2026)
| # | Keputusan |
|---|---|
| 2 | Log boleh **Selesai** walau batch < Rencana. Baris Rencana menampilkan **"5/10 batch"** dan Rencana tetap **Aktif** sampai seluruh batch tercatat di Log (bisa beberapa Log) **atau** sisa batch di-Void dengan alasan. Sekarang `ck.status_rencana_produksi` menandai Selesai hanya karena tiap baris punya Log Selesai — perbaiki. |
| 3 | Packing: kolom **"Layak jual"** (masuk stok) dan **"Tidak layak"** (dibuang ke Stok Terbuang) diisi terpisah; "Total dikemas" = jumlah keduanya (otomatis); "Memakai" = total × isi. Ganti arti lama (Tidak lolos = bagian dari Dipacking, PRD 138) — perbarui PRD 138 + skenario 76–78 seperlunya. **Total Layak + Tidak layak + Terbuang sebelum dikemas tidak boleh melebihi sisa hasil masak**: galat sebelum simpan (pesan seperti mockup HP) dan ditolak juga di RPC. "Terbuang karena gagal QC (g)" diganti label **"Terbuang sebelum dikemas (g)"**. |
| masak | Tahap masak menambah isian **"Tidak layak (g)"** (≤ hasil real). Hasil real = semua hasil masak; Tidak layak → Stok Terbuang otomatis (alasan "Tidak layak", rujukan Log, tanggal masak); masuk Belum dikemas (atau stok Sub Produk) = hasil real − tidak layak. Catatan wajib + 1–3 foto bila > 0 (pakai alur foto QC yang ada). |
| 5 | Kartu Beranda "Produksi hari ini": batch dari **Log (dimasak)** dibanding Rencana — "dimasak X dari rencana Y batch". |
| 6 | Label kartu: "x/y selesai · sedang dimasak N · sedang dipacking N". Uji skenario owner: Rencana bertanggal besok/kemarin vs Log hari ini — pastikan kartu tidak menampilkan 0 padahal ada Log hari ini. |

Istilah di semua layar/cetak/Stok Terbuang: **Layak jual / Tidak layak** (bukan QC lolos/tidak lolos). Status lencana tetap memakai `_bersama/status.tsx`.

## Teknis (PM)
- Migrasi mulai `20261202000100`. Data lama: konversi `tidak_lolos` lama → Layak = jumlah − tidak_lolos, Tidak layak = tidak_lolos (tanpa mengubah stok yang sudah tercatat). Sertakan pgTAP untuk status Rencana per batch, validasi melebihi hasil masak, Tidak layak masak → Stok Terbuang + saldo.
- HPP aktual memakai hasil layak (real − tidak layak). Waste/selisih standar tetap dari hasil real.
- Void Log / koreksi masak ikut membatalkan/memperbarui Stok Terbuang otomatisnya.

## Tes
- Spec layar Log + Rencana (Chromium 360/1280 + WebKit 360) termasuk skenario owner: Rencana 10 batch, Log 5 batch, hasil 950 g, packing 8 layak + 2 tidak layak (100 g) → ditolak; 7 + 2 → sisa 50 g.
- Perbarui tes P8b/P11d/P11l/P11o yang memakai arti lama.

## Wilayah berkas
- `apps/web/app/central-kitchen/log-produksi/`, `rencana-produksi/`, `central-kitchen/page.tsx` (kartu), `stok-terbuang/` (label alasan), `supabase/`, `packages/domain` bila perlu, `docs/modul/produksi-ck/PRD.md` (keputusan 138 + skenario), DEV/QA-P12a.

## Kriteria selesai
- Typecheck/lint/unit/pgTAP/build lulus; spec terkait lulus. Commit, push, lapor singkat, berhenti.
