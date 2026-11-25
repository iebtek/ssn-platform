# Brief P0d — Revisi owner atas P0c (logo, menu ala Prod SSN, breadcrumb, form faktur, status)

> Dari PM, 26 Nov 2026. Untuk Codex (desainer + developer + QA). Baca `AGENTS.md` dulu.
> Cabang: **lanjut di `codex/p0c`** (worktree `.worktrees/p0c`), commit baru di atas `e66cbf9`. Brief ini sudah digabung dari `main`.

## Latar
P0c lolos tinjauan PM, lalu owner mencobanya dan meminta 5 revisi. Aturan anti-slop P0b/P0c tetap berlaku. Ada satu pengecualian baru: menu samping dan pemilih workspace sekarang **meniru web SSN yang sudah jalan di Prod** (Apps Script `SN-Sistem`), bukan template B. Nilainya ada di bawah dan diambil dari kode Prod (`SN-Sistem/src/ui/css.html` baris 62–121, `src/ui/js-kerangka.html` baris 5 dan 206–232). Jangan menebak dari gambar.

## Gambar acuan (`docs/modul/produksi-ck/referensi-gaya/p0d/`)
- `prod-menu-samping-hover-aktif.png`: menu samping Prod, grup terbuka + submenu aktif.
- `prod-pemilih-area-kerja.png`: kartu dan pop-up pemilih area kerja di Prod.
- `p0c-faktur-terlalu-lebar.png`: form faktur P0c yang dikritik owner.
- `p0c-status-normal.png`: status "Normal" di Daftar Stok P0c.

## Lingkup

### 1. Logo tanpa alas
- Hapus alas putih logo di **kedua mode**, baik logo lengkap maupun kepala maskot (menu diperkecil dan ikon aplikasi/favicon).
- Logo asli `docs/bahan-desain/logo-seblak-ngambek.png` sudah transparan dan bergaris tepi putih, jadi tetap terbaca di latar gelap.
- `maskot.png` sekarang berkanvas putih tanpa transparansi. Buat ulang dengan latar transparan, lalu perbarui cara memotongnya di `DEV.md`.

### 2. Menu samping dan pemilih workspace ala Prod SSN
Warna Prod dipetakan ke token P0c. Merah Prod `#B8191E` diganti merah kita.

| Bagian | Ukuran dan perilaku (dari Prod) | Terang | Gelap |
|---|---|---|---|
| Latar menu samping | – | tetap `#FAFAFA` (keputusan owner) | `#111111` |
| Baris menu | tinggi min 44 px, padding kiri-kanan 10 px, sudut 8 px, huruf 14 px, jarak ikon 12 px | – | – |
| Hover baris menu, grup, item pop-up | latar abu-abu | `#EEF0F3` | `#222222` |
| Halaman aktif | latar + teks tebal 600 + **garis kiri merah** 3×24 px, sudut 1,5 px, di tengah tinggi baris | latar `#FBE4E7`, teks `#A00D25`, garis `#C8102E` | latar `#2A1212`, teks `#FF7B73`, garis `#E01010` |
| Grup sedang terbuka | latar abu-abu muda + teks tebal 600 | `#F3F4F6` (Prod `#F7F8F9` tidak terlihat di atas `#FAFAFA`) | `#1A1A1A` |
| Ikon grup yang memuat halaman aktif | ikon merah | `#A00D25` | `#FF7B73` |
| Submenu | menjorok 14 px, padding kiri 10 px, garis rel kiri 1 px warna `border`, huruf 13 px | – | – |
| Kartu workspace (tombol pemilih) | tinggi min 66 px, padding 10/12 px, sudut 10 px; ikon 36×36 px sudut 8 px **latar merah, ikon putih**; nama 14 px tebal 600 + subjudul 12 px redup; panah atas-bawah redup | latar `#F3F4F6`, hover `#EEF0F3`, ikon `#C8102E` | latar `#1A1A1A`, hover `#222222`, ikon `#E01010` |
| Pop-up pilihan | lebar 280 px, sudut 12 px, garis 1 px, padding 8 px; judul **"Area kerja"** 12 px tebal redup; tiap item tinggi min 60 px, ikon 36×36 latar merah muda, nama + subjudul; kanan: **centang merah** untuk yang aktif, **panah kanan redup** untuk lainnya | item aktif `#F3F4F6`, ikon latar `#FBE4E7` warna `#A00D25` | item aktif `#1A1A1A`, ikon latar `#2A1212` warna `#FF7B73` |
| Posisi pop-up | laptop ≥ 1200 px: muncul di **kanan menu samping** (jarak 12 px), sejajar atas tombol. Lebih sempit (termasuk HP di menu geser): di bawah tombol (jarak 8 px) | – | – |
| Menu diperkecil | kartu workspace tinggal ikon merah 36 px | – | – |

- Subjudul workspace: Outlet "Tim Outlet", Central Kitchen "Produksi & Tim", Head Office "HRD & Logistik". Tulisan "Kode Akses" dari Prod **tidak** dipakai (keputusan owner).
- **Pencarian menu tetap di header** seperti P0c (keputusan owner).
- Kontras: teks redup di atas latar abu-abu baru diuji axe di kedua mode. Kalau ada pasangan yang gagal, laporkan dulu nilai penggantinya.

### 3. Breadcrumb bisa diklik
- Susunan: **Workspace › Grup › Halaman** (contoh: Central Kitchen › Stok › Daftar Stok). Halaman tanpa grup: Workspace › Halaman.
- Nama workspace = tautan ke Beranda workspace itu. Grup belum punya halaman sendiri, jadi berupa teks biasa. Halaman terakhir = teks tebal, bukan tautan.
- Pakai komponen breadcrumb bawaan template B (`BreadcrumbLink`). Di 360 px tetap satu baris, dan bagian tengah boleh dipendekkan dengan elipsis.

### 4. Form Faktur Pembelian
- **Lebar**: kurangi ruang kosong kiri-kanan. Konten form memakai lebar area konten dengan jarak tepi seperti halaman lain (24 px laptop, 16 px HP) dan batas lebar maksimal **1100 px**, rata kiri sejajar judul halaman (sama dengan lebar isi prototipe CK). Tidak ada lagi satu kartu besar di tengah.
- **Kartu per bagian**: tiap bagian jadi kartu sendiri (komponen `Card` template B) dengan padding dalam 24 px (HP 16 px) dan jarak antarkartu 16 px:
  1. **Informasi faktur**: supplier, tanggal, nomor.
  2. **Barang diterima**: judul bagian + tombol tambah. Tiap barang adalah blok bergaris sendiri (garis `border`, sudut 8 px, padding 16 px) berjudul "Barang 1", "Barang 2", dst. dengan tombol hapus di kanan atas blok.
  3. **Ringkasan**: total dan tombol simpan draf / simpan final.
- Di laptop, isian satu barang (bahan, jumlah, satuan, harga, subtotal) sebisa mungkin satu atau dua baris, tidak bertumpuk satu kolom.
- **Tombol Hapus**: garis tepi dan teks/ikon memakai warna galat (`destructive`), latar transparan, hover latar merah sangat muda. Harus tetap lolos axe di kedua mode.

### 5. Status "Normal" hijau
- Label "Normal" memakai bentuk yang sama dengan label kuning "Di bawah minimum" (pil, ukuran, tebal huruf), dengan token baru **berhasil (`success`)**:

| | Terang | Gelap |
|---|---|---|
| latar / teks | `#E2F1E7` / `#1E6B3A` (kontras 5,58:1, dari Prod) | `#0F2A18` / `#6FD68F` (kontras 8,57:1) |

- Hanya label status yang hijau. Grafik dan tombol tidak berubah.

## Kriteria selesai
- [ ] `pnpm install --frozen-lockfile && pnpm typecheck && pnpm lint && pnpm test && pnpm build` lolos.
- [ ] Logo lengkap dan maskot tanpa alas putih di kedua mode, dan `maskot.png` benar-benar transparan.
- [ ] Menu samping, hover, halaman aktif (garis kiri merah), grup terbuka, kartu dan pop-up workspace sesuai tabel bagian 2 di 360 px dan 1280 px, terang dan gelap. Pop-up muncul di kanan menu samping pada 1280 px.
- [ ] Breadcrumb Workspace › Grup › Halaman. Klik nama workspace membuka Berandanya.
- [ ] Faktur: lebar maks 1100 px rata kiri, kartu per bagian, blok per barang, tombol Hapus bergaris merah. Alur tambah/hapus/draf/final P0b tetap lulus.
- [ ] "Normal" hijau dan "Di bawah minimum" kuning dalam bentuk yang sama.
- [ ] Tangkapan di `docs/modul/produksi-ck/qa-screenshot/p0d/`, terang dan gelap, 360 px dan 1280 px: Beranda CK, Daftar Stok, Faktur (sampai bagian Ringkasan), menu dengan grup terbuka + halaman aktif, **hover pada satu baris menu**, pop-up workspace terbuka, menu diperkecil (1280 px saja).
- [ ] Playwright (Chromium + WebKit 360 px, Chromium 1280 px) ditambah: klik breadcrumb workspace, hover/aktif menu, posisi pop-up di 1280 px. axe lolos di kedua mode.
- [ ] `DEV.md` dan `QA.md` diperbarui untuk P0d: penyimpangan baru dari template B (menu ala Prod) beserta sumbernya.
- [ ] CI hijau di `codex/p0c`.

## Di luar lingkup
Kode akses Head Office (diganti login + peran di P1), login, database, Cloudflare, Prod, halaman baru.

## Tambahan 1 (temuan tinjauan PM, keputusan owner 26 Nov)
Bagian logo yang tampak putih (wajah dan mata maskot, garis tepi putih huruf) di berkas sumber ternyata **transparan** (alfa 0), bukan putih. Akibatnya di mode gelap wajah maskot ikut hitam (`qa-screenshot/p0d/gelap-1280-menu-ikon.png`).
- Untuk `logo.png` dan `maskot.png`, isi semua area transparan yang **tertutup di dalam** gambar dengan `#FFFFFF` buram penuh. Latar **di luar** gambar tetap transparan: anggap transparan hanya piksel yang tersambung ke tepi kanvas (isi banjir/flood fill dari tepi). Tepi antialias dihaluskan supaya tidak muncul garis bergerigi.
- Berkas sumber `docs/bahan-desain/logo-seblak-ngambek.png` jangan diubah. Catat langkahnya di `DEV.md`.
- Bukti: tangkapan logo lengkap dan menu diperkecil di mode gelap dan terang, 1280 px dan 360 px, di `qa-screenshot/p0d/`. Lalu CI hijau.

## Tambahan 2 (revisi owner 26 Nov)
### Logo: hanya lubang maskot yang putih
Tambahan 1 mengisi putih **semua** lubang tertutup, termasuk lubang huruf. Itu keliru. Hitungan PM pada berkas sumber (920×470, koordinat dari kiri atas, ambang alfa < 128) menemukan 11 lubang tertutup yang lebih besar dari 20 piksel:
- **Area maskot (x < 260), diisi `#FFFFFF`:** 5 lubang, yang terbesar adalah wajah (x 60–199, y 149–278). Lainnya telinga, mata, dan sisi rambut di x 37–220. Lubang sangat kecil (≤ 20 piksel) di area ini ikut diisi seperti sekarang.
- **Lubang huruf (x ≥ 260), tetap transparan:** A di SEBLAK (x 703–720), B di SEBLAK (x 489–511, dua lubang), A di NGAMBEK (x 337–354), dan B di NGAMBEK (x 612–634, dua lubang).
- Aturannya: isi putih hanya lubang tertutup yang seluruhnya berada di x < 260. Berlaku untuk `logo.png`. `maskot.png` tidak berubah karena hanya memuat area maskot. Perbarui tes piksel: lubang huruf harus alfa 0, wajah dan mata harus putih penuh.

### Tombol Hapus di blok barang
- Tetap di baris judul "Barang N", rata kanan, tapi **dibuat pendek**: tinggi tombol sama dengan tinggi baris judul (sekitar 24–28 px, pakai ukuran tombol terkecil template B). Letaknya di tengah tegak lurus terhadap judul, jadi tidak terlihat lebih tinggi atau mepet ke sudut atas blok.
- Gaya garis merah tetap. Area sentuh minimal 24×24 px.

### Bukti
Tangkapan diperbarui di `qa-screenshot/p0d/`: logo lengkap terang dan gelap (1280 dan 360 px), plus Faktur bagian Barang diterima terang dan gelap (1280 dan 360 px). Lalu CI hijau.
