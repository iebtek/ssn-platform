# P13a: jadwal opname produk (Belum dikemas) + sumber data "Opname hari ini" + Beranda

> Dibuat PM 3 Des 2026 dari temuan uji tim CK (owner grilling Q1–Q19, mockup disetujui). Untuk **C#1**. Cabang `codex/p13a` dari `origin/main`. Keputusan: **PRD 206, 207** (baca juga PRD 201, 200).
> Berjalan paralel dengan P13b (C#2, layar Stok Opname) dan P13c (C#3, Log Produksi). C#2 memakai **kontrak data di bagian 3** apa adanya, jadi nama dan bentuknya jangan diubah tanpa tanya PM.

## Acuan (wajib dibuka dulu)
- Mockup `docs/modul/produksi-ck/referensi-opname-hari-ini/mockup-opname-hari-ini.html`: **bagian 4** (Acuan Produksi: baris jadwal + dialog) dan **bagian 5** (Beranda). Tampilan baris jadwal dan dialog = 100% mockup.
- Dialog yang ditiru: `apps/web/app/central-kitchen/bahan-baku/jadwal.tsx` (`Frekuensi`).
- Aturan hitung yang sudah ada: `packages/domain/src/opname-jadwal.ts`, `apps/web/app/central-kitchen/beranda/data.ts` (`susunOpname`), migrasi `20261201002100_ck_beranda_fase2.sql` (CTE `jadwal`).

## Wilayah berkas
`supabase/migrations/` (migrasi baru, timestamp `20261203000100` dst.), `supabase/tests/p13a_*`, `packages/domain/src/opname-jadwal.ts` (+ tes), `packages/db` (tipe hasil generate), `apps/web/app/central-kitchen/acuan-produksi/**`, `apps/web/app/central-kitchen/bahan-baku/jadwal.tsx` (boleh dipecah jadi dialog bersama, perilaku Bahan Baku **tidak berubah**), `apps/web/app/central-kitchen/_bersama/dialog-jadwal-opname.tsx` (baru, bila dipecah), `apps/web/app/central-kitchen/beranda/**`, `tests/p13a-*`, `docs/modul/produksi-ck/DEV-P13a.md`, `QA-P13a.md`, `qa-screenshot/p13a/`.
**Jangan** menyentuh `stok-opname/**`, `log-produksi/**`, `_bersama/kartu-ringkas-hari-ini.tsx` (wilayah C#2/C#3).

## Lingkup
1. **Database**
   - `ck.produk` + kolom `frekuensi_opname jsonb` (format sama persis dengan `ck.bahan.frekuensi_opname`, termasuk kunci `mulai`). Hanya bermakna untuk `jenis_produk = 'Produk'`; Sub Produk dan Varian ditolak (cek di RPC, boleh juga constraint).
   - RPC `public.ck_ubah_jadwal_opname_produk(p_produk_id uuid, p_jadwal jsonb)`: hanya **Owner/Manager** (`public.peran_saya()`), jadwal `null` = hapus jadwal, validasi bentuk jadwal sama dengan Bahan Baku. **Tidak** menyentuh `resep_versi` (bukan Draf, tanpa Aktifkan). Impor hari-H dan produk baru = `null`.
2. **Acuan Produksi** (kartu Informasi produk, hanya jenis Produk): baris "Jadwal opname (Belum dikemas)" + ringkasan jadwal ("Setiap 1 minggu pada Senin, Kamis." / "Belum dijadwalkan") + keterangan kecil seperti mockup. Tombol **Atur jadwal** hanya untuk Owner/Manager, tampil juga saat versi Aktif dilihat tanpa mode Ubah, membuka dialog yang sama dengan Bahan Baku (judul "Jadwal opname · <produk>", Hapus jadwal · Batal · Simpan), menyimpan langsung lewat RPC dengan toast "Jadwal opname tersimpan". Inventory hanya melihat teks. Sub Produk tanpa baris ini.
3. **Kontrak data "Opname hari ini"** (dipakai C#2 dan Beranda):
   - RPC `public.ck_opname_hari_ini(p_tanggal date default null) returns jsonb` (null = hari ini zona Asia/Jakarta). Isi: `{ "tanggal": "YYYY-MM-DD", "baris": [...], "draf": {"id","nomor"} | null }`. Tiap baris: `jenis_item` (`bahan`/`produk`), `item_id` (bahan id / produk **induk** id), `nama`, `kategori`, `jadwal` (jsonb mentah), `terakhir` (tanggal opname final terakhir yang menghitung barang itu, untuk produk = baris Belum dikemas terisi), `draf_nomor` (nomor Draf bertanggal `p_tanggal` yang memuat barang itu, atau null). Hanya barang aktif yang punya jadwal. `draf` = Draf Stok Opname bertanggal `p_tanggal` (paling baru) bila ada.
   - Fungsi domain murni di `opname-jadwal.ts`: `susunOpnameHariIni(data, hari)` → `{ baris: [{...baris, status: 'terlewat'|'belum'|'draf'|'sudah', jadwalTerlewat?: string}], hitung: {sudah, draf, belum, terlewat, target} }`, urut Terlewat → Belum → Draf → Sudah lalu nama. Target = jatuh hari ini (PRD 201); Terlewat = jadwal terakhir sebelum hari ini tanpa opname final pada hari itu, hilang saat jadwal berikutnya tiba. "Sudah" = opname final hari ini; "Draf" = belum final tapi ada di Draf hari ini. Contoh kasus bahan + produk, Harian, Senin+Kamis, bulanan, terlewat yang hilang.
4. **Beranda**: kartu angka dan kartu daftar Opname hari ini memakai `susunOpnameHariIni` (bahan + produk); nama produk tampil "<Produk> · Belum dikemas"; keterangan "sesuai jadwal di Bahan Baku dan Acuan Produksi". Angka Beranda harus **sama persis** dengan kartu Stok Opname.

## Batas
- Tanpa jadwal untuk varian/Sub Produk. Tanpa perubahan form Stok Opname (wilayah C#2).
- Hak lain tidak berubah.

## Uji
- `supabase/tests/p13a_*`: RPC jadwal (Owner/Manager boleh, Inventory ditolak, Sub Produk/Varian ditolak, null menghapus, bentuk salah ditolak, versi resep tidak berubah); `ck_opname_hari_ini` (bahan + produk, terakhir produk dari baris Belum dikemas, draf).
- Domain: tes `susunOpnameHariIni` termasuk produk dan Draf.
- Playwright (Chromium 360/1280, WebKit 360): Owner atur jadwal produk di Acuan Aktif tanpa mode Ubah → tersimpan, versi tetap; Inventory tidak melihat tombol; Beranda menghitung produk.
- Tangkapan **bersebelahan dengan mockup bagian 4 dan 5** (`qa-screenshot/p13a/banding-*`, laptop + HP, terang).

## Kriteria selesai
- **Push lebih awal**: setelah migrasi + RPC + `susunOpnameHariIni` lulus tes, commit dan push `codex/p13a` (C#2 akan menggabungkannya), lalu lanjut UI Acuan + Beranda.
- Semua uji lulus, `DEV-P13a.md` (termasuk bagian "Sisa untuk PM") dan `QA-P13a.md`. Commit, push `codex/p13a`, lapor singkat, berhenti.
