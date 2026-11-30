# P11e: Sambung layar Harga Produk + Penjualan ke Outlet ke database

> Dibuat PM 30 Nov 2026. Untuk **C#3**, cabang `codex/p11e` (`.worktrees/p5`, jalur 3).
> Acuan: kontrak RPC dan view di `DEV-P11b.md` (milikmu), `skema-fase2.md` bagian 9, aturan harga P9a3. Layar = prototipe yang sudah owner setujui, **tidak diubah tampilannya**.

## Dasar cabang
- Buat dari `origin/codex/p11-gabung` (P11a + P11b, sedang CI). Setelah P11a/P11b masuk `main`, rebase ke `origin/main` sebelum lapor selesai.
- **C#2 sedang P10i** (kartu HP) di `penjualan-ke-outlet/page.tsx` (pemilih barang dan rincian Nota). Jangan ubah markup/kelas tabel di sana; ganti sumber data saja. Bila P10i sudah di `main` saat kamu selesai, rebase dan pertahankan kartu HP P10i.

## Lingkup
1. **Harga Produk**: baca `ck_harga_produk` (berkelompok induk → varian, Bahan Baku terakhir), ubah harga lewat `ck_ubah_harga_jual` (Owner saja). Tampilan riwayat harga ditunda (menunggu bahasan audit T4). Modal dan margin hanya untuk peran yang boleh.
2. **Penjualan ke Outlet**: daftar `ck_penjualan`, rincian `ck_penjualan_baris` + `ck_riwayat_status` (PJ), Simpan Draf / Final / Void / Hapus Draf lewat RPC P11b.
   - Tampilkan `harga_diperbarui` (info "Harga diperbarui") dan `peringatan` stok minus memakai komponen info/peringatan yang sudah ada di prototipe atau fase 1 (mis. `InfoTelatInput`, peringatan stok minus P7f). Bila prototipe tidak punya tempatnya, tulis di "Sisa untuk PM", jangan buat desain baru.
   - Pembeli dari `ck.pembeli` aktif; cetak dan WA Nota memakai snapshot dari database.
   - Hak per peran: Inventory tidak bisa mengubah harga baris; Owner/Manager bisa (tanda harga diubah).
3. **Data Pembeli**: Hapus Pembeli yang pernah dipakai menampilkan pesan galat RPC (pola galat fase 1).
4. Lencana "Prototipe" **tetap** (dihapus serentak setelah gelombang 3).

## Di luar lingkup
- Kolom Terjual dan tautan Nota di Inventori Stok (P11f).
- Rencana, Log, Acuan.

## Tes
- Playwright Chromium 360/1280 dengan database lokal: ubah Harga Jual (Owner), ditolak untuk Manager/Inventory; Nota Draf → Final → saldo turun; Void; harga master berubah → info "Harga diperbarui"; override harga Owner/Manager tetap saat Inventory melanjutkan; stok minus → peringatan; Pembeli terpakai tidak bisa dihapus; akun di luar CK tanpa akses harga.
- Typecheck, lint, unit, build lulus.

## Wilayah berkas
- `apps/web/app/central-kitchen/harga-produk/`, `penjualan-ke-outlet/`, `data-pembeli/` (pesan hapus saja), `packages/db` bila perlu, `tests/`, `docs/modul/produksi-ck/DEV-P11e.md`, `QA-P11e.md`.

## Kriteria selesai
- Dua layar memakai data database tanpa perubahan tampilan.
- Commit, push, lapor singkat, berhenti.
