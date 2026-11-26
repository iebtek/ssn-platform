# Brief P0e — Revisi Faktur Pembelian: lebih fokus, tombol seragam, Subtotal sejajar

> Dari PM, 26 Nov 2026. Untuk Codex (desainer + developer + QA), **chat baru**. Baca `AGENTS.md` dulu.
> Cabang: `codex/p0e` dari `main` (sudah memuat P0c + P0d). Worktree: `.worktrees/p0e`.

## Latar
Owner mencoba Faktur Pembelian hasil P0d di `app.sngroup.workers.dev` dan menilai halamannya masih susah untuk fokus. Penyebabnya: halaman dan kartu sama-sama putih sehingga bagian-bagiannya tidak terpisah, ukuran tombolnya berbeda-beda, dan angka Subtotal tidak sejajar dengan isian di sebelahnya. Hanya halaman Faktur yang diubah. Aturan anti-slop P0b–P0d tetap berlaku. Satu penyimpangan baru dari template B (bilah Ringkasan menempel) adalah permintaan owner dan wajib dicatat di `DEV.md`.

Acuan kondisi sekarang: `docs/modul/produksi-ck/qa-screenshot/p0d/terang-1280-faktur.png`, `gelap-1280-faktur.png`, `terang-360-faktur.png`.

## Lingkup (halaman Faktur Pembelian saja)

### 1. Kartu bagian berwarna menu samping
- Kartu **Informasi faktur** dan **Barang diterima** memakai warna latar menu samping (token `sidebar`): terang `#FAFAFA`, gelap `#111111`. Latar halaman tetap (`background`).
- Blok tiap barang di dalam kartu Barang diterima memakai latar `background` (terang `#FFFFFF`, gelap `#0A0A0A`) dengan garis `border`, supaya tetap terpisah dari kartunya.
- Kotak isian tetap memakai token input bawaan.
- Kontras teks redup sudah dihitung PM: `#666666` di atas `#FAFAFA` 5,5:1, dan `#A3A3A3` di atas `#111111` 7,6:1. Tetap buktikan dengan axe.

### 2. Tombol seragam dan rapi
- Semua tombol di halaman ini memakai **satu ukuran**: ukuran `sm` template B (tinggi sama, padding sama, ikon 16 px dengan jarak ikon–teks yang sama). Berlaku untuk Tambah barang, Hapus, Simpan draf, dan Simpan final.
- Akibatnya Hapus naik dari 24 px ke tinggi `sm`. Baris judul "Barang N" mengikuti tinggi itu, dan judul tetap di tengah tegak lurus terhadap tombol. Ini menggantikan aturan 24 px di P0d Tambahan 2.
- Tepi kanan tombol sejajar satu garis dengan tepi kanan isi kartunya: Tambah barang dengan tepi kanan blok barang, dan Hapus dengan tepi kanan isian di blok itu.
- Gaya tetap: Tambah barang dan Simpan draf bergaris, Hapus bergaris merah, Simpan final merah penuh.

### 3. Bilah Ringkasan menempel di bawah layar
- Kartu Ringkasan diganti **bilah yang menempel di bawah layar**: kiri "Total faktur" + nilainya (tebal), kanan Simpan draf dan Simpan final.
- Laptop: bilah selebar area konten, tidak menutupi menu samping, dan mengikuti lebar maksimal form 1100 px. HP: selebar layar, memperhitungkan area aman bawah (safe area).
- Latar bilah `card` dengan garis atas `border`. Konten halaman diberi ruang bawah setinggi bilah supaya blok barang terakhir tidak tertutup.
- Total di bilah berubah langsung saat barang ditambah, dihapus, atau diubah.
- Setelah simpan final terkunci, bilah menampilkan status final sesuai alur P0b dan tombolnya nonaktif atau disembunyikan, mengikuti perilaku sekarang.

### 4. Subtotal sejajar isian
- Di laptop (satu baris isian per barang), nilai Subtotal **sejajar tengah tegak lurus dengan kotak isian** di baris yang sama: tinggi area nilai sama dengan tinggi input, angka di tengahnya, dan label "Subtotal" sejajar label lain. Angka rata kanan.
- Di HP, Subtotal tetap di bawah isian dengan aturan sejajar yang sama terhadap kotak Harga di sebelahnya.

## Kriteria selesai
- [ ] `pnpm install --frozen-lockfile && pnpm typecheck && pnpm lint && pnpm test && pnpm build` lolos.
- [ ] Kartu bagian `#FAFAFA` / `#111111`, blok barang berlatar `background`, axe lolos di kedua mode.
- [ ] Keempat tombol sama tinggi dan sama padding. Tes Playwright mengukur tingginya (selisih 0 px), dan tepi kanannya sejajar sesuai bagian 2 (selisih ≤ 1 px).
- [ ] Bilah Ringkasan tetap terlihat saat halaman digulir dengan **6 barang**, tidak menutupi blok terakhir, dan totalnya ikut berubah. Diuji di 360 px dan 1280 px.
- [ ] Titik tengah tegak lurus angka Subtotal berselisih ≤ 2 px dari titik tengah kotak isian di barisnya (diukur tes).
- [ ] Alur tambah/hapus/draf/final P0b tetap lulus, termasuk konfirmasi final dan kunci isian.
- [ ] Tangkapan di `docs/modul/produksi-ck/qa-screenshot/p0e/`, terang dan gelap, 360 px dan 1280 px: faktur bagian atas, faktur digulir dengan 6 barang (bilah terlihat), dan setelah final.
- [ ] Playwright Chromium + WebKit 360 px dan Chromium 1280 px lulus. CI hijau di `codex/p0e`.
- [ ] `DEV.md` dan `QA.md` diperbarui untuk P0e, termasuk penyimpangan bilah menempel beserta alasannya (permintaan owner).

## Di luar lingkup
Halaman selain Faktur, login, database, Cloudflare/Staging, Prod.
