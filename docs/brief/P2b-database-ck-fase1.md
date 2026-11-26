# Brief P2b — Database CK Fase 1: tabel, RLS, dan fungsi stok

> Dari PM, 26 Nov 2026. Untuk Codex, **chat baru**. Baca `AGENTS.md` dulu.
> Cabang: `codex/p2b` dari `main` **setelah P1 digabung** (butuh `peran_saya()` dan `boleh_lihat_harga()`). Worktree: `.worktrees/p2b`.

## Latar
P2a sudah menulis semua rumus stok dan harga Fase 1 sebagai TypeScript di `packages/domain`, lengkap dengan 81 contoh kasus di `packages/domain/fixtures/`. P2b memindahkan aturan yang sama ke database: tabel, aturan akses (RLS), dan fungsi tulis yang menjalankan aturan stok dalam satu transaksi. Belum ada layar baru.

Acuan utama: **`docs/modul/produksi-ck/skema-fase1.md`** (skema, hak per peran, fungsi, dan aturan urutan simpan). Aturan bisnis tetap dari PRD. Bila skema bentrok dengan PRD atau fixture P2a, berhenti dan tanya.

## Lingkup
1. **Migrasi** di `supabase/migrations/` untuk semua tabel di bagian 3 skema, termasuk constraint (unik, cek, kunci asing), indeks untuk daftar dan pencarian, dan `GRANT` eksplisit.
2. **Baca lewat view**: view untuk Daftar Stok (rekap per periode, keputusan 146), Detail Stok (pergerakan dengan Stok Setelah, keputusan 130), daftar dan detail dokumen, serta data induk. Kolom harga bernilai kosong (`null`) untuk peran tanpa hak harga. Tabel `ck` tidak bisa dibaca langsung lewat API.
3. **Fungsi tulis** di bagian 4 skema. Peran diperiksa di dalam fungsi, dan semua langkah satu dokumen berjalan dalam satu transaksi. Galat memakai kode yang bisa diterjemahkan layar (mis. `STOK_MINUS`, `SKU_KEMBAR`, `MASIH_DIPAKAI`) beserta detail per baris.
4. **Kunci dan urutan simpan** sesuai skema bagian 4: kunci baris `stok_saldo` per barang secara berurutan. Buktikan dengan tes dua penyimpanan bersamaan untuk barang yang sama (hasil akhir tetap benar dan tidak ada deadlock).
5. **Kesetaraan dengan P2a**: jalankan **semua** kasus di `packages/domain/fixtures/*.json` terhadap fungsi database, lalu cocokkan saldo, baris buku stok, Telat Input, harga modal, riwayat harga, dan galat. Kasus yang `skip` tetap dilewati. **Jangan mengubah fixture.** Bila database dan fixture berbeda, laporkan ke PM.
6. **Tes akses per peran** (pgTAP atau setara) untuk kelima peran (Owner, Manager, HRD, Logistik, Inventory), akun tanpa undangan, dan akun dicabut. Wajib membuktikan bahwa HRD dan Logistik tidak bisa membaca data CK maupun memanggil fungsi CK, dan peran tanpa hak harga tidak menerima harga beli, harga modal, nilai PO/Faktur, atau riwayat harga **dari view maupun fungsi**.
7. Perbarui `packages/db` (tipe hasil `supabase gen types` dan fungsi klien tipis untuk view dan RPC). Belum ada perubahan layar.
8. CI menjalankan migrasi dari database kosong, tes database, dan tes kesetaraan fixture.

## Kriteria selesai
- [ ] `pnpm install --frozen-lockfile && pnpm typecheck && pnpm lint && pnpm test && pnpm build` lolos. CI hijau di `codex/p2b`.
- [ ] Semua kasus fixture P2a (selain `skip`) lolos terhadap database, dengan jumlah kasus dilaporkan.
- [ ] Tes akses per peran lolos, termasuk bukti HRD dan Logistik ditolak di semua view dan fungsi CK.
- [ ] Tes dua penyimpanan bersamaan lolos.
- [ ] `kartu_stok` terbukti hanya bisa ditambah (update dan delete ditolak, termasuk lewat fungsi).
- [ ] `DEV.md` dan `QA.md` diperbarui untuk P2b: daftar tabel, view, fungsi, kode galat, dan penyimpangan dari skema beserta alasannya.
- [ ] Tidak ada perubahan tampilan, jadi tidak perlu pratinjau lokal. Migrasi baru tayang di `ssn-staging` lewat workflow P1 setelah PM menggabungnya.

## Di luar lingkup
Layar Bahan Baku, Supplier, PO, Faktur, Opname, dan Terbuang (P3–P5), impor Excel, email stok menipis, Fase 2, `ssn-prod`.
