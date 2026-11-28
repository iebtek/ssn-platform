# P8 · Prototipe layar fase 2: Produksi dan Penjualan ke Outlet

> Brief PM, 28 Nov 2026. Owner memutuskan fase 2 mulai sekarang, paralel dengan uji tim CK fase 1. Urutannya: layar dengan **data contoh** dulu, owner menyetujui, baru disambung ke database. Perbaikan bug fase 1 dari uji tim tetap didahulukan bila PM mengirimnya.
>
> - C#1 = P8a, cabang `codex/p8a`, worktree `.worktrees/p3`.
> - C#2 = P8b, cabang `codex/p8b`, worktree `.worktrees/p4`.
> - C#3 = P8c, cabang `codex/p8c`, worktree `.worktrees/p5`.
>
> Semua cabang dibuat dari `origin/main` terbaru.

## Latar dan sumber
- **Aturan bisnis** ada di `docs/modul/produksi-ck/PRD.md`:
  - bagian 2.2 (US-1.x Produksi), 6.1–6.2, dan 7 "Fase 2";
  - keputusan owner bagian 9, terutama 29–48, 54–63, 67, 69, 72–75, 134 dan 138.

  PRD masih memakai istilah sistem lama (Sheet, tab, `apiPck*`, kode pencatat). Ambil **maknanya**, bukan teknologinya.
  - Login sekarang Google + peran. Layar "Masuk Produksi CK" dan "Pilih pencatat" (PCK-01/02/21–23) **tidak dibuat**.
  - Pencatat = pengguna yang sedang login.
- **Perilaku layar lama** sudah disetujui owner. Acuannya di `docs/modul/produksi-ck/referensi-fase2-lama/`:
  - `UI-kontrak-perilaku-lama.md`, kontrak per layar PCK-xx;
  - `layar-hp-360/` (PNG);
  - `prototipe-html/index.html`.

  Yang diikuti adalah **alur, isian, status, dan aturan**. **Tampilan** tetap mengikuti platform sekarang, karena gaya lama sudah tidak berlaku.
- **Pola Majoo** sebagai acuan susunan layar: `docs/modul/produksi-ck/referensi-majoo/07-*` (Acuan Produksi), `08-*` (Log Produksi), `09-*` (Penjualan ke Outlet).
- **Tampilan wajib** sama dengan layar fase 1 yang sudah disetujui owner. Ikuti aturan U1–U28 (`AGENTS.md`) dan pakai komponen di `apps/web/app/central-kitchen/_bersama/`:
  - kepala detail, tabel, filter, aksi baris, status, pilihan, pilih tanggal, kartu catatan, paging.

  Daftar = pola daftar dokumen fase 1 (PO/Opname). Form = pola form dokumen fase 1. Jangan membuat komponen dasar baru bila padanannya sudah ada. Bila memang perlu, buat di folder layarmu sendiri, bukan di `_bersama/`.

## Aturan prototipe (berlaku untuk ketiga agent)
1. **Data contoh saja.** Halaman tidak memanggil Supabase.
   - Data disimpan di berkas `contoh.ts` di folder layarmu dan memakai data bersama di bawah.
   - Simpan/Aktifkan/Void mengubah keadaan di memori, lalu memunculkan pesan berhasil.
   - Di atas judul tampil lencana kecil "Prototipe · data contoh, belum tersimpan".
2. **Data bersama**, ditulis sama persis di tiap `contoh.ts` supaya ketiga layar nyambung. Semua nama berawalan `[Contoh]`:
   - **Bahan** (satuan dasar):
     - Kencur (g), Bawang Putih (g), Garam (g), Minyak Goreng (ml), Tepung Tapioka (g), Daging Ayam (g), Kulit Pangsit (lembar), Plastik Vakum 250 g (pcs).
     - Harga per satuan dasar bebas tapi masuk akal.
   - **Produk**:
     | Produk | Jenis | Hasil standar per batch | Satuan | Sub-resep | Keterangan |
     |---|---|---|---|---|---|
     | Bumbu Kencur | Produksi | 25.000 g | g | – | Hasil real awal 25.875 g |
     | Adonan Wonton | Produksi | 24.000 g | g | – | Disimpan sebagai stok = Ya |
     | Wonton | Produksi | 400 pcs | pcs | Adonan Wonton 6.000 g | – |
     | Bumbu Kencur 250 g | Kemasan ulang | – | – | Induk: Bumbu Kencur | Tidak muncul di Rencana/Log |
     | Kerupuk Kemasan | Dagang | – | – | – | Hanya di Penjualan |
   - **Outlet**: Outlet Contoh 1, 2, 3.
   - **Harga jual channel Outlet**: Bumbu Kencur 250 g Rp35.000, Wonton Rp1.500/pcs, Kerupuk Kemasan Rp12.000.
3. **Peran.**
   - Menu Produksi dan Penjualan dibuka Owner, Manager, Inventory (PRD keputusan 160: tanpa peran PPIC). Peran lain melihat "bukan untuk peranmu", seperti fase 1.
   - HPP, harga bahan, dan margin **hanya untuk Owner/Manager** (pakai pola `boleh_lihat_harga` fase 1 di sisi tampilan).
   - **Aktifkan resep** dan **Acuan Baru** hanya Owner/Manager.
   - **Tanpa HPP/margin di layar Rencana dan Log**, untuk peran apa pun (keputusan PRD).
4. **Ukuran dan tema.**
   - Uji di 360 dan 1280 px, terang dan gelap.
   - Tanpa gulir horizontal halaman. Tabel lebar bergulir di dalam wadahnya dengan kolom pertama beku.
5. **Tes ramping** (aturan owner: tes otomatis = alur/akses/cek terukur; tampilan dinilai owner di Staging). Satu berkas `tests/p8x-*.spec.ts` per agent, berisi:
   - alur utama bisa diklik sampai pesan berhasil;
   - peran Inventory tidak melihat HPP;
   - axe lolos;
   - tanpa gulir horizontal di 360.
6. **Tangkapan untuk owner.** Ambil 360 terang + 1280 terang tiap layar utama ke `docs/modul/produksi-ck/qa-screenshot/p8x/`. Daftarkan di `QA-P8x.md` dengan satu baris "apa yang perlu owner nilai".
7. **Tanpa database.** Dilarang:
   - `supabase/**`, `packages/**`, `.github/**`, `package.json`, `pnpm-lock.yaml`;
   - `apps/web/app/gaya/**`, `_bersama/**`;
   - folder layar fase 1 (kecuali tugas antrean C#3 di bawah).
8. Bila ada aturan PRD yang bentrok atau tidak jelas, **jangan menebak**. Pilih yang paling sederhana, lalu catat di `DEV-P8x.md` bagian "Pertanyaan untuk PM".

## C#1 — P8a Acuan Produksi (`apps/web/app/central-kitchen/acuan-produksi/`)
Acuan: PCK-04–10, 28, 29, 31–39, 46, 51; Majoo `07-*`; PRD US-1.8 dan kriteria "Menu Acuan Produksi".
1. **Daftar Acuan.**
   - Isi: Cari (nama produk atau nama bahan), ringkasan bahan "A, B, +2 bahan", status versi aktif.
   - Tombol "+ Acuan Baru" hanya untuk Owner/Manager.
   - Produk Kemasan ulang dan Dagang tidak tampil.
2. **Detail produk.**
   - Versi aktif: hasil standar per batch, satuan, bahan dan sub-resep dengan takaran.
   - Owner/Manager juga melihat HPP standar per batch, per porsi, per kemasan, dan Add cost %.
   - Ada Riwayat versi (Aktif / Diganti, berlaku sejak–sampai, alasan).
3. **Ubah resep**:
   - **pensil** membuka Draf yang ada atau membuat Draf dari salinan versi Aktif. Ketukan kedua tidak membuat Draf baru.
   - **atur bahan dan sub-resep**: pilih dari daftar, tidak boleh teks bebas. Takaran diisi dengan pola isian jumlah + satuan fase 1. Ada tanda "Ditimbang proses" dengan berat sebelum/sesudah; faktor susut tampil dan tidak mengubah HPP.
   - **Simpan Draf**.
   - **Aktifkan** (Owner/Manager) membuka dialog dengan Alasan perubahan wajib. Versi lama jadi Diganti.
   - Bila ada bahan tanpa harga, Aktifkan ditolak dengan pesan yang menyebut bahannya (PCK-28).
   - Resep yang menunjuk berputar, atau lebih dari 3 tingkat, ditolak dengan pesan.
   - Bila hasil standar lebih besar dari hasil real awal, muncul peringatan yang tidak memblokir.
4. **Acuan Baru**: nama produk (nama kembar ditolak, PCK-35) dan satuan hasil. Hasilnya Draf versi 1.
5. **Hitung HPP** dengan fungsi murni di folder layarmu, dengan tes unit kecil:
   - HPP per batch = Σ(takaran × harga) × (1 + add cost);
   - per porsi dan per kemasan mengikuti PRD 6.1.
   - Contoh PRD: Bumbu Kencur dengan M = 25.000 g harus memberi HPP per porsi yang sama dengan Excel. Bila angka contoh tidak lengkap, cukup tes rumusnya dan catat.

## C#2 — P8b Rencana Produksi dan Log Produksi (`rencana-produksi/`, `log-produksi/`)
Acuan: PCK-03, 11–20, 24–27, 47–50; Majoo `08-*`; PRD US-1.1–1.7, 6.1, keputusan 69, 75, 134, 138, dan kriteria "Rencana", "Log", "Potong stok".
1. **Rencana Produksi** per tanggal.
   - Centang produk berjenis Produksi (tidak ada batas jumlah). Tiap produk mendapat baris batch, PIC, dan prioritas.
   - Tanggal sebelum hari ini ditolak. Batch < 1 ditolak.
   - Rencana terkunci bila ada Log **Tersimpan** (PCK-13). Log Draf tidak mengunci (PCK-48).
   - Void rencana dengan konfirmasi.
2. **Log Produksi** hari itu.
   - Kartu muncul otomatis dari rencana. Tombolnya mengikuti keadaan: belum ada → "Catat hasil"; Draf → "Lanjutkan"; Tersimpan → "Ubah log", yang membuka Log yang sama.
   - Bagian **Lanjutan packing**: produk yang diolah Jumat dan dipacking Senin tetap muncul (PCK-17, 49).
   - **Produk di luar rencana** (PCK-18, 50).
3. **Form Log.**
   - Isian: batch dan **satu angka hasil real**.
   - Berat sebelum/sesudah **hanya** untuk bahan bertanda Ditimbang proses.
   - Ada QC olah dan QC packing. Bila QC packing Tidak Lolos, wajib **Jumlah Tidak Lolos** (> 0 dan ≤ hasil packing, keputusan 138).
   - Catatan wajib mengikuti aturan PRD, diperiksa saat Simpan, bukan saat Simpan Draf.
   - Simpan Draf hanya mewajibkan produk, tanggal, dan batch.
4. **Waste berlapis.**
   - Dua angka berlabel jelas: **Selisih standar** (hasil − standar; positif normal, tanpa chip waste) dan **Waste** (terhadap baseline).
   - Sumber baseline tampil: Standar / Real awal / Tren (PCK-19, 20).
   - Fungsi baseline dan waste murni dengan tes unit untuk 0, 2, 3, dan 5+ batch (PRD 6.1).
5. **Pratinjau potong stok.** Setelah Simpan, tampilkan ringkasan "Bahan berkurang" berupa BOM × batch.
   - Produk bersub-resep dengan "Disimpan sebagai stok = Ya" mengurangi stok **sub-resep**, bukan bahan mentahnya.
   - Stok tidak cukup tetap boleh disimpan, dengan peringatan berisi angkanya (keputusan 134).

## C#3 — P8c Daftar Log, Penjualan ke Outlet, dan antrean minor
**Folder:** `daftar-log/`, `penjualan-ke-outlet/`, ditambah dua berkas antrean di bawah.

**Acuan:**
- PCK-40–45;
- Majoo `08-log-produksi-list.png`, `09-*`;
- PRD US-1.9;
- keputusan 67, 73, 74, 134, 138;
- kriteria "Daftar Log" dan "Penjualan CK".

1. **Daftar Log.**
   - Kolom sesuai US-1.9, filter rentang tanggal, Cari, paging.
   - Log Void tersembunyi kecuali dipilih.
   - QC tampil seperti "Tidak Lolos · 20 pack".
   - Ikon mata membuka **Detail Log** baca saja.
   - Tanpa HPP, margin, harga, dan tanpa tombol Ekspor.

   Contoh Log dibuat sendiri di `contoh.ts`, dengan produk dari data bersama.
2. **Penjualan ke Outlet.**
   - Pola layar sama dengan PO/Faktur fase 1: daftar → form → detail.
   - Pilih **Outlet**, lalu baris produk (Produksi atau Dagang) dengan Qty + satuan dan **harga per baris**. Harga awal dari harga jual channel Outlet dan boleh diubah. Total dihitung.
   - Tanpa tagihan atau piutang.
   - Draf: Hapus / Ubah / Simpan Final. Final: Void dengan alasan.
   - Simpan Final ditolak bila stok produk jadi minus pada tanggal dokumen atau sesudahnya. Pesannya per baris, berisi stok tersedia dan jumlah diminta, sama dengan pesan stok minus fase 1. Pakai saldo contoh.
   - **Cetak nota/surat jalan** A4 sederhana berlogo, mengikuti pola cetak PO fase 1 (keputusan 74).
3. **Antrean minor owner** (`docs/brief/antrean-fase2-minor.md`, gambar di `referensi-owner-fase2-minor/`):
   - (1) Daftar Stok: hapus tombol "Buka faktur", dan subjudul cukup "Pergerakan barang" tanpa rentang tanggal. Berkas: `daftar-stok/page.tsx`. Sesuaikan tes yang memeriksa tombol/subjudul itu.
   - (2) Menu profil kiri bawah mengikuti mockup yang disetujui owner, `2-mockup-menu-profil.html`. Berkas: `apps/web/app/_kerangka/workspace-shell.tsx`. Isinya:
     - lebar sama dengan tombol;
     - kepala berisi inisial, nama, dan peran · Central Kitchen;
     - pemisah, lalu "Keluar" dengan ikon LogOut;
     - bayangan dan sorot sama dengan menu Aksi;
     - isi menu tidak bertambah.

     Cek juga saat sidebar tertutup dan di HP.

## Wilayah berkas
- C#1: `apps/web/app/central-kitchen/acuan-produksi/**`, `tests/p8a-*`, `DEV-P8a.md`, `QA-P8a.md`, `qa-screenshot/p8a/`.
- C#2: `apps/web/app/central-kitchen/rencana-produksi/**`, `log-produksi/**`, `tests/p8b-*`, `DEV-P8b.md`, `QA-P8b.md`, `qa-screenshot/p8b/`.
- C#3:
  - `apps/web/app/central-kitchen/daftar-log/**`, `penjualan-ke-outlet/**`;
  - `apps/web/app/central-kitchen/daftar-stok/page.tsx`, `apps/web/app/_kerangka/workspace-shell.tsx`;
  - `tests/p8c-*` dan tes lama yang terdampak dua perubahan antrean;
  - `DEV-P8c.md`, `QA-P8c.md`, `qa-screenshot/p8c/`.
- Bila menu Produksi/Penjualan masih diarahkan ke "Segera hadir" oleh rute lain (`[workspace]/[menu]` atau `layout.tsx`), folder layar baru harus menang tanpa mengubah berkas bersama. Bila ternyata harus mengubah berkas bersama, berhenti dan tanya PM.

## Kriteria selesai
1. `pnpm typecheck && pnpm lint && pnpm test && pnpm build` lolos. Tes `p8x` lolos di chromium-360 dan chromium-1280 (`pnpm test:e2e:cepat` + 1280 untuk spec sendiri).
2. Semua layar di lingkupmu bisa diklik dari menu samping dengan data contoh, di 360 dan 1280, terang dan gelap.
3. `QA-P8x.md` berisi tangkapan dan daftar yang perlu owner nilai. `DEV-P8x.md` berisi keputusan kecil dan pertanyaan untuk PM.
4. Matikan Supabase jalurmu bila sempat menyala, push cabang, laporan singkat, berhenti. **CI cabang dijalankan PM** setelah owner OK.

## Di luar lingkup
- Tabel database, RPC, impor resep dan riwayat dari Excel: menyusul setelah prototipe disetujui.
- Pengaturan harga channel (PRD 10 butir 14).
- Lot/FEFO.
