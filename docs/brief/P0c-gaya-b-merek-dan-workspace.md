# Brief P0c — Gaya B dengan merek Seblak Ngambek, mode terang/gelap, menu bersubmenu, 3 workspace

> Dari PM, 26 Nov 2026. Untuk Codex (desainer + developer + QA), **chat baru**. Baca `AGENTS.md` dulu.
> Cabang: `codex/p0c` (dibuat dari `codex/p0b` commit `b42c286`). Worktree: `.worktrees/p0c`.

## Latar
Di P0b owner memilih **opsi B** (`Kiranism/next-shadcn-dashboard-starter`). P0c menjadikan B satu-satunya gaya, dengan logo dan warna merek, mode terang dan gelap, menu bersubmenu, dan tiga workspace. **Aturan anti-slop P0b tetap berlaku**: bentuk komponen, tata letak, jarak, huruf, dan pola interaksi mengikuti template B. Yang boleh diubah hanya nilai token warna, logo, dan isi menu/halaman di brief ini.

## Bahan
- Logo: `docs/bahan-desain/logo-seblak-ngambek.png` (920×470, maskot + tulisan).
- Contoh palet yang sudah dilihat owner: `docs/modul/produksi-ck/referensi-gaya/palet-p0c.html`. **Yang dipakai hanya "Terang 2" (dengan tombol diganti `#C8102E`) dan "Gelap 1"**. Palet lain di halaman itu tidak dipakai.

## Lingkup
### 1. Bersih-bersih
Hapus opsi A dan C beserta kode, lisensi, tes, dan tangkapan layarnya. Pratinjau hanya memuat gaya B.

### 2. Logo
- Menu samping terbuka: logo lengkap. Menu samping diperkecil (ikon) dan ikon aplikasi: **kepala maskot** yang dipotong dari logo yang sama. Simpan hasil potongan di `apps/web/public/brand/` dan catat cara memotongnya di `DEV.md`.
- Mode gelap: logo diletakkan di alas putih (`#FFFFFF`) supaya tulisan merahnya terbaca.
- Klik logo membuka Beranda workspace yang sedang aktif.

### 3. Warna (token tema template B, nilai saja yang diganti)
| Token | Terang | Gelap |
|---|---|---|
| latar (`background`) | `#FFFFFF` | `#0A0A0A` |
| kartu (`card`, `popover`) | `#FFFFFF` | `#141414` |
| teks (`foreground`) | `#0A0A0A` | `#FAFAFA` |
| teks redup (`muted-foreground`) | `#666666` | `#A3A3A3` |
| latar redup (`muted`, `secondary`, `accent`) | `#F5F5F5` | `#1F1F1F` |
| garis (`border`, `input`) | `#E5E5E5` | `#262626` |
| tombol utama (`primary`, `ring`) | `#C8102E` | `#E01010` |
| teks di tombol utama | `#FFFFFF` | `#FFFFFF` |
| menu samping (`sidebar`) | `#FAFAFA` | `#111111` |
| menu aktif (latar / teks) | `#FBE4E7` / `#A00D25` | `#2A1212` / `#FF7B73` |
| grafik 1 / grafik 2 | `#C8102E` / `#3A3A3A` | `#FF4D45` / `#8A8A8A` |
| **peringatan** (latar / teks), mis. label "Di bawah minimum" | `#FFF3D6` / `#8A5300` | `#33270F` / `#FFC966` |

- **Merah hanya untuk tombol utama, menu aktif, dan galat yang memblokir.** Status yang perlu perhatian, seperti "Di bawah minimum", memakai warna peringatan (kuning). Ini keputusan owner.
- Warna galat (`destructive`) memakai nilai bawaan template.
- Kontras semua pasangan di atas sudah dihitung PM ≥ 4,5:1. Tetap buktikan dengan axe di kedua mode.

### 4. Mode terang dan gelap
Pakai tombol ganti tema bawaan template B. Bawaan terang. Pilihan disimpan di browser. Semua layar di brief ini harus benar di kedua mode.

### 5. Workspace
- Pemilih workspace memakai pola pemilih "organisasi/tim" bawaan template B. Isinya: **Outlet**, **Central Kitchen**, **Head Office**. Harus bisa dipakai juga di HP (di dalam menu geser).
- Ganti workspace = menu samping dan Beranda ikut berganti. Breadcrumb diawali nama workspace.

### 6. Menu bersubmenu (grup yang bisa dibuka-tutup, pola menu samping template B)
Grup yang memuat halaman aktif terbuka sendiri. Pencarian menu bawaan template ikut mencari semua submenu di workspace aktif.

**Central Kitchen**
- Beranda Central Kitchen
- Stok: Daftar Stok, Stok Opname, Stok Terbuang
- Pembelian: Purchase Order, Faktur Pembelian, Supplier
- Bahan Baku
- Produksi: Acuan Produksi, Rencana Produksi, Log Produksi, Daftar Log
- Penjualan ke Outlet
- Absensi: Absen Team CK, Absen freelance
- Pengajuan: Perizinan, Banding absensi, Kompensasi
- Menu lain: Lapor kerusakan, Data karyawan

**Outlet** (struktur dari SN-Sistem, keputusan 22)
- Beranda Outlet
- Absensi: Absen Team Outlet, Absen freelance
- Pengajuan: Perizinan, Banding absensi, Kompensasi
- Menu lain: Lapor kerusakan, Data karyawan

**Head Office** (struktur dari SN-Sistem, keputusan 24)
- Dashboard Head Office
- HRD: Dashboard HRD, Rekap absen
- Logistik dan Maintenance: CheckPoint logistik, Ambil barang, Maintenance
- Inventory: Request jemput barang

Ejaan "Team" disengaja (sudah dikonfirmasi owner).

### 7. Halaman
- **CK**: Beranda Central Kitchen, Daftar Stok (12 kolom keputusan 146), dan Faktur Pembelian dari P0b, diganti ke warna baru. Label status "Di bawah minimum" memakai warna peringatan.
- **Beranda Outlet**: pola dashboard template B (kartu angka + satu grafik + daftar ringkas) dengan data fiktif yang masuk akal untuk outlet, mis. hadir hari ini, terlambat, pengajuan menunggu, kerusakan terbuka.
- **Dashboard Head Office**: kartu pintasan per grup menu (HRD, Logistik dan Maintenance, Inventory) dan beberapa angka ringkas fiktif. Pakai pola kartu template B.
- **Menu lain yang belum dibangun** membuka satu halaman "Segera hadir" (pola halaman kosong template B) yang menyebut nama menu.
- **Menu Absensi, Pengajuan, Menu lain, dan seluruh menu HRD/Logistik/Inventory HO** diberi tanda kecil "di aplikasi lama". Halamannya menjelaskan bahwa menu itu masih berjalan di SSN Apps Script. Belum ada tautan sungguhan.

### 8. Tetap
Ekspor statis (tanpa fitur server Next.js), data fiktif, tanpa login.

## Kriteria selesai
- [ ] `pnpm install --frozen-lockfile && pnpm typecheck && pnpm lint && pnpm test && pnpm build` lolos. Hasil build statis bisa dibuka.
- [ ] Opsi A dan C sudah hilang dari kode dan pratinjau.
- [ ] Logo lengkap dan kepala maskot tampil benar di menu terbuka/diperkecil, HP, dan mode gelap.
- [ ] Token warna sesuai tabel. Label "Di bawah minimum" kuning, bukan merah.
- [ ] Ganti mode terang/gelap dan ganti workspace berfungsi di 360 px dan 1280 px. Grup menu bisa dibuka-tutup.
- [ ] Tanpa luapan mendatar di 360 px (kecuali pembungkus gulir tabel yang disengaja).
- [ ] Tangkapan di `docs/modul/produksi-ck/qa-screenshot/p0c/`, **terang dan gelap**, 360 px dan 1280 px: Beranda CK, Daftar Stok, Faktur, Beranda Outlet, Dashboard Head Office, halaman "Segera hadir", menu geser HP dengan satu grup terbuka, pemilih workspace terbuka.
- [ ] Playwright di CI (Chromium + WebKit 360 px): ganti tema, ganti workspace, buka grup submenu, cari menu, alur stok dan faktur P0b tetap lulus. axe lolos di kedua mode.
- [ ] Tidak ada kunci, email, atau data pribadi di repo.
- [ ] `DEV.md` dan `QA.md` diperbarui untuk P0c, termasuk daftar penyimpangan dari template beserta alasannya.
- [ ] CI hijau di `codex/p0c`.

## Di luar lingkup
Login Google, database, tautan sungguhan ke Apps Script, Cloudflare, Prod, halaman CK selain tiga layar di atas.

## Cara menjalankan Codex (untuk owner)
Buka **chat Codex baru**:
```
cd ~/Documents/claude-project/ssn-platform/.worktrees/p0c
codex --add-dir ~/Documents/claude-project/ssn-platform/.git
```
Kalimat pertama ke Codex: `Kerjakan docs/brief/P0c-gaya-b-merek-dan-workspace.md sesuai AGENTS.md. Tulis pemahaman dan pertanyaanmu dulu, lalu tunggu jawaban sebelum mengubah berkas.`
