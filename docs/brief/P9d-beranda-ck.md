# P9d — Beranda Central Kitchen (papan tugas pagi)

> Dibuat PM 29 Nov 2026 (owner 3 A). Dasar: PRD 201, 202. Satu agent: C#3, cabang `codex/p9d` (`.worktrees/p5`, jalur 3) dari `origin/main` terbaru.
> **Acuan tampilan = 100% mockup** `docs/modul/produksi-ck/referensi-beranda-ck/mockup-beranda-ck.html` (revisi 6, disetujui owner). Gambar revisi owner di folder yang sama (`01-…` sampai `11-…`). Baca bagian "Komponen library" dan "Catatan untuk agent" di mockup.
> Wilayah: `apps/web/app/central-kitchen/page.tsx` dan berkas baru di `apps/web/app/central-kitchen/beranda/**`, `packages/domain/src/opname-jadwal.ts` (+ tes, satu baris ekspor), migrasi baru **khusus fungsi baca Beranda**, `supabase/tests/` untuk fungsi itu, `tests/p9d-*`. Jangan mengubah `apps/web/app/gaya/**` (template asli tetap utuh untuk halaman `/gaya`); salin/pakai komponennya.

## Komponen (wajib pakai yang sudah ada)
- Kartu angka = pola `gaya/b/section-cards.tsx` (gradien, `CardAction` + `Badge`, `CardFooter` dua baris), daftar = pola `gaya/b/recent.tsx`, grafik = `@ssn/ui/components/chart` + pola titik `gaya/b/area-graph.tsx`, rentang = `@ssn/ui/components/toggle-group`, kosong = komponen `Empty`, status = komponen `Status` fase 1.
- Aturan AGENTS.md "Contoh dulu sebelum menata": jangan mengarang posisi. Di DEV sebut komponen asal tiap kartu.
- Perilaku yang owner minta khusus (jangan hilang):
  - Judul kartu angka dan kedua baris kaki **satu baris** (`truncate`/`line-clamp-1`), dengan tinggi kaki tetap, supaya angka dan garis kaki semua kartu sejajar.
  - Kaki semua kartu menempel di dasar kartu (`mt-auto`), kartu sebaris sama tinggi, tanpa ruang kosong di bawah kaki.
  - Daftar maksimal **5 baris (laptop) / 4 baris (HP)**. Lebih dari itu bergulir di dalam kartu, dengan pudar di bawah dan teks "N item · gulir untuk melihat semua" di kaki.
  - Tanpa tombol di kartu, hanya tautan ("Buka Purchase Order →" dst.).
  - Mode terang dan gelap sama-sama dicek.

## Data
| Kartu | Sumber sekarang |
|---|---|
| Perlu dibeli · bagian "di bawah Min atau minus" | **Data asli** (`stok_saldo.status_stok`) |
| Perlu dibeli · bagian "kurang untuk rencana" | Contoh dari prototipe Rencana (fungsi `@ssn/domain` P9a3 + `rencana-produksi/contoh.ts`), diberi label `[Contoh]` sampai database fase 2 |
| Produksi hari ini + belum dikemas | Contoh dari prototipe Log (`log-produksi/sesi.ts`), label `[Contoh]` |
| Opname hari ini + terlewat (PRD 201) | **Data asli**: `bahan.frekuensi_opname` + Stok Opname final. Fungsi murni `packages/domain/src/opname-jadwal.ts` (jatuh tanggal X? jadwal terakhir sebelum X? terlewat?) dengan contoh kasus Harian, Senin+Jumat, Mingguan, bulanan, dan aturan "hilang saat jadwal berikutnya tiba". Format jadwal mengikuti `bahan-baku/jadwal.tsx`. |
| Telat Input 7 hari | **Data asli** (penyesuaian Telat Input di kartu stok, per dokumen) |
| Nilai stok + pembanding 7 hari lalu | **Data asli** (saldo × harga modal; minus dihitung 0) |
| Harga bahan naik 30 hari | **Data asli** (`riwayat_harga_bahan`) |
| Pembelian di grafik Penjualan vs pembelian | **Data asli** (Faktur final); Penjualan = contoh prototipe Penjualan, label `[Contoh]` |
| Penjualan bulan ini, Waste 7 hari + Waste per produk, Produksi bulan ini | Contoh prototipe, label `[Contoh]` |

- **Satu panggilan** untuk semua data asli: fungsi baca `public.ck_beranda()` *(nama usulan)*, `security definer`, cek peran CK, `GRANT` eksplisit, tanpa menulis apa pun. Grafik dimuat belakangan (`lazy`, pola Beranda sekarang). Lalu disegarkan diam-diam seperti menu lain (pola `cache-ck.ts`).
- Target: buka Beranda ≤ 2 dtk di HP 4G. Ukur seperti P6k, dan sebut angkanya di QA.
- Hapus grafik contoh lama dari Beranda CK (Barang per kategori, PO vs tanpa PO, Pembelian 30 hari, Faktur terakhir).

## Kriteria selesai
- Tampilan cocok dengan mockup di 360 dan 1280, terang dan gelap. Tangkapan disimpan di `qa-screenshot/p9d/`.
- Tes:
  - Contoh kasus `opname-jadwal`.
  - Fungsi baca menolak peran non-CK.
  - Beranda menampilkan data asli dari seed (stok minus/di bawah Min, opname sudah/terlewat, Telat Input).
  - Daftar > 5 baris bergulir, dan kaki kartu sejajar (cek posisi garis kaki sama).
- `pnpm --filter @ssn/domain test`, typecheck, lint, build, dan Playwright wilayahmu lolos. DEV-P9d dan QA-P9d ditulis. Commit, push, lapor singkat.
