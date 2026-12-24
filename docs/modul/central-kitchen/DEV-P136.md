# DEV-P136 · Tabel barang geser di HP (Central Kitchen)

Brief: `docs/brief/P136-tabel-barang-geser-hp-ck.md` (LOCK 162 A, sampai Staging). Cabang `codex/p136`.

## Yang berubah
- Komponen bersama baru `_bersama/tabel-geser.{tsx,css}`: `TabelGeser` (isian atau `pemilih`, opsi `hapus`), `useHP`, `CentangHP` (area sentuh centang 44 px).
- Di bawah 640 px: kolom Barang beku di kiri, hapus beku di kanan, isian jumlah utama di kolom kedua, tinggi isian dan tombol minimal 44 px.
- Popup pemilih: kolom centang dan nama barang beku.
- Galat, catatan, dan judul kelompok per baris menempel di layar (`data-geser-lebar`), jadi terbaca tanpa menggeser.
- Urutan kolom hanya pindah di HP: Penjualan (Jumlah sebelum Stok CK) dan Opname/Terbuang (Jumlah sesudah Barang), hanya saat mengisi.
- `scroll-padding` di wadah tabel supaya isian yang difokus tidak berhenti di bawah kolom beku.
- `KartuBarangHP`, `LabelBarangHP`, CSS-nya, dan `tests/cek-kartu-barang-hp.ts` dihapus. Hub `tabel.html` dan `index.html` diperbarui.

## Layar tercakup
PO, Faktur Pembelian, Penjualan ke outlet, Rencana Produksi, Log Produksi, Stok Opname, Stok Terbuang, Acuan Produksi, Acuan Packing, beserta popup pemilih barangnya.

## Keputusan dan contoh yang ditiru
- Gaya kolom beku meniru `purchase-order/isian.css` dan gambar acuan `referensi-tabel-geser-hp/`.
- Tata kartu Stok Opname (P12c) ikut menjadi tabel geser karena 162 A (semua menu) lebih baru.

## Penyesuaian tes lama
- `cekKartuBarangHP` diganti `cekTabelGeser` (`tests/cek-tabel-geser.ts`): bisa digeser, kolom beku diam, isian di dalam layar, halaman tidak ikut bergeser; 390 dan 360 px, terang dan gelap.
- `p5-ui`: tinggi isian di HP 44 px (brief minta minimal 44), laptop tetap 36 px.
- `p10f`: cek "Stok CK" memakai judul kolom, bukan label kartu.

## Commit
Butir 1–5 satu commit karena berada di baris kode yang sama; memecahnya menghasilkan commit antara yang tidak teruji. Butir 6, tes, dan catatan dipisah.

## Sisa untuk PM
- `tests/p13b-opname.spec.ts:224`: tes bergantung pada data. Menu "Aksi" baru ada kalau daftar memuat Draf (`stok-opname/layar.tsx:529`). Di data lokal tanpa Draf tes ini timeout; dengan klik ikon "Void" (diubah sementara, lalu dikembalikan) lulus di tiga proyek. Tidak saya ubah.
- `supabase/seed-p3a.sql`: `reset-jalur` di jalur 2 gagal di tahap seed ("Aksi pembelian ini hanya dapat dilakukan Owner, Manager, atau Purchasing"). Migrasi tetap masuk.
- Di 360 px, nama panjang di kolom beku terpotong (paling terasa pada pilihan bahan PO/Faktur). Lihat pertanyaan di QA.
