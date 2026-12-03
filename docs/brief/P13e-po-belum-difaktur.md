# P13e: kartu "PO belum difakturkan" di Faktur Pembelian

> Dibuat PM 3 Des 2026 dari permintaan owner (grilling Q1–Q10, mockup revisi 1 disetujui). Untuk **C#1**. Cabang `codex/p13e` dari `origin/codex/p13-gabung` (sudah berisi P13a–d, termasuk komponen `KartuRingkasHariIni`). Keputusan: **PRD 210**. Owner minta tampilan dan fungsi **sama dengan mockup**.

## Acuan (wajib dibuka dulu)
- Mockup `docs/modul/produksi-ck/referensi-po-belum-difaktur/mockup-po-belum-difaktur.html` (bagian 1 laptop tertutup + dibuka, bagian 2 HP tertutup/dibuka/kosong/kosong + lebih dari 10 hari; Terang/Gelap). Revisi owner: `uji-owner-umur-kolom-sendiri.png` (Umur kolom sendiri, tombol cukup "Lanjutkan").
- Pola yang ditiru: kartu Opname hari ini (`stok-opname/kartu-opname-hari-ini.tsx`) dan Produksi hari ini (`log-produksi/kartu-produksi.tsx`): komponen `_bersama/kartu-ringkas-hari-ini.tsx` apa adanya, tabel `Table` dengan latar netral (tidak ikut gradasi), lencana `_bersama/status.tsx` (Menunggu kuning, Diproses biru).
- Aturan status PO: `ck.status_po` di `supabase/migrations/20261126000500_ck_dokumen.sql` (Menunggu = belum ada Faktur Diterima, Diproses = sebagian baris PO sudah diterima).
- Alur yang sudah ada: Faktur dari PO = `/central-kitchen/faktur-pembelian/?po=<id>`; buka Draf = `?id=<id faktur>`.

## Wilayah berkas
`apps/web/app/central-kitchen/faktur-pembelian/**`, `purchase-order/daftar.tsx` + `purchase-order/filter.tsx` (hanya untuk kartu di mode Faktur dan saringan status lewat alamat), file baru di `purchase-order/` untuk kartu, `supabase/migrations/20261203000700_*` (hanya fungsi **baca**), `supabase/tests/p13e_*`, `tests/p13e-*`, `docs/modul/produksi-ck/DEV-P13e.md`, `QA-P13e.md`, `qa-screenshot/p13e/`. Jangan mengubah `_bersama/kartu-ringkas-hari-ini.tsx`; bila perlu, catat di DEV.

## Lingkup
1. **Data** (satu permintaan): RPC baca `public.ck_po_belum_difaktur(p_tanggal date default null) returns jsonb` (null = hari ini Asia/Jakarta), akses peran CK seperti RPC CK lain (`AKSES_DITOLAK` untuk peran lain; ingat menambah argumen di loop `supabase/tests/undangan.test.sql`). Isi: `{tanggal, baris:[{id, nomor, tanggal, supplier, status, umur, barang_diterima, barang_total, draf_faktur_id}], lebih_lama}`. `barang_diterima` = jumlah baris PO yang qty-nya sudah terpenuhi Faktur Diterima (aturan sama dengan `ck.status_po`). `draf_faktur_id` = Draf Faktur terbaru untuk PO itu. `lebih_lama` = jumlah PO Menunggu/Diproses bertanggal sebelum jendela 10 hari.
2. **Kartu** di atas daftar Faktur Pembelian (mode Faktur saja; daftar Purchase Order tidak berubah):
   - Tertutup: ikon + "PO belum difakturkan" · "10 hari terakhir", angka besar "N PO" (tanpa persen), segmen + legenda: lama (merah), ada draf faktur (abu), diterima sebagian (biru), menunggu (kuning). Tiap PO tepat satu segmen dengan urutan itu. Tanpa tombol di kepala kartu, hanya ⌄. Kunci penyimpanan sendiri.
   - Dibuka laptop: Nomor PO · Supplier (dipotong …) · Tanggal · **Umur** (lencana jam abu "N hari"/"hari ini"; > 7 hari lencana merah ikon segitiga) · Barang "x dari y diterima" · Status (lencana) · tombol tautan rata kanan **Buat faktur** (ikon +) atau **Lanjutkan** (ikon panah) bila ada Draf faktur. Urut tanggal paling lama dulu. Maks 5 baris lalu bergulir di dalam kartu.
   - HP: tiap PO tiga baris (nomor + status; supplier · tanggal · x dari y diterima; umur atau "Lama · N hari" merah + tombol di kanan). Maks 4 lalu bergulir.
   - Baris kaki "+N PO lebih dari 10 hari belum difakturkan · **Lihat**" hanya bila N > 0, juga saat kartu kosong. Lihat membuka daftar Purchase Order tersaring status Menunggu + Diproses (tambahkan dukungan saringan status lewat alamat di daftar PO bila belum ada).
   - Kosong: "Semua PO sudah difakturkan".
3. Buat faktur → form Faktur dari PO (alur `?po=` yang ada). Lanjutkan → Draf faktur itu dalam mode ubah. Kartu dimuat ulang saat halaman dibuka dan setelah Faktur disimpan/di-Void/dihapus. Saat koneksi galat: **satu** kotak galat saja di halaman (pelajaran P13b).

## Uji
- SQL `supabase/tests/p13e_*`: jendela 10 hari (batas hari ke-10 dan ke-11), Menunggu/Diproses masuk, Draf/Void/Diterima tidak, `barang_diterima` dengan faktur sebagian, `draf_faktur_id`, `lebih_lama`, peran di luar CK ditolak. Seluruh `supabase test db` lulus.
- Unit: pembagian segmen (Lama menang atas Draf, Draf atas Diproses).
- Playwright (Chromium 360/1280, WebKit 360): kartu tertutup bawaan → buka → baris dan tombol benar; Buat faktur membuka form terisi dari PO; Lanjutkan membuka Draf; setelah Faktur Diterima, PO hilang/berubah segmen; Lihat membuka daftar PO tersaring; kosong; Purchase Order tanpa kartu; satu alert saat galat. Tes nilai CSS: latar baris tabel = latar kartu netral, kartu tertutup satu baris pada 1280, axe kontras terang/gelap.
- **Banding tampilan wajib** `qa-screenshot/p13e/banding-<keadaan>-<360|1280>-<terang|gelap>.png` (layar asli di samping potongan mockup): laptop tertutup + dibuka, HP tertutup + dibuka + kosong.

## Kriteria selesai
Semua uji lulus, `DEV-P13e.md` (+ "Sisa untuk PM") dan `QA-P13e.md`. Commit, push `codex/p13e`, lapor singkat, berhenti.
