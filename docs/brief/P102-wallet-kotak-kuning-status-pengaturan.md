# P102 · Wallet: kotak kuning, status sambungan, Pengaturan Wallet satu kotak, hapus menu Kompensasi (cabang `codex/p102`)

**Tujuan:** kotak kuning "Sambungan Wallet terputus" konsisten di semua halaman dan tidak makan tempat, status sambungan mudah dibaca lewat warna, dan pengaturan Wallet tidak tersebar di banyak tabel.

**Keputusan Owner (16 Des 2026):** LOCK P102 (balasan Owner "LOCK P101 P102 P103"); satu komponen kotak kuning dengan tautan "Cara menyambungkan" di kanan, hanya untuk Owner, di HP di bawah teks (3 A); kotak kuning di **Transfer karyawan wajib punya tautan itu** seperti di Pembayaran supplier (4 B); status sambungan: **Tersambung hijau, Terputus kuning, Belum tersambung abu-abu** (6 A); Pengaturan Wallet satu kotak dengan tab **Akun** dan **Kategori**, akun supplier 2 per baris (7 A); menu **Kompensasi** dihapus dari Finance karena sudah menyatu dengan Transfer karyawan; mockup Wallet sesuai (7 A); mockup boleh belum 100% pada efek kecil, **asal implementasi memakai library/kode yang sudah ada dan tidak membuat acuan tampilan baru**. Agent Codex effort **medium**, satu agent, cabang `codex/p102`, satu commit per butir, satu CI.

## Butir (urut, satu commit per butir)

### 1. Satu komponen kotak kuning dengan tautan di kanan

- Komponen yang ada: `WalletTerputus` di `apps/web/app/_finance/status-wallet.tsx` (baris 35; props `sejak`, `menunggu`, `tautan`). Pemakai: `head-office/pembayaran-supplier/page.tsx:121` (sudah memakai `tautan`), `head-office/transfer-karyawan/page.tsx:215` (**tanpa `tautan`: ini cacat yang dilaporkan Owner**), `_finance/pengaturan-wallet.tsx:275` (tanpa tautan; di halaman itu sambungan memang dikelola langsung).
- Ubah **komponen itu** (bukan per halaman): tautan "Cara menyambungkan →" di sisi **kanan** kotak, vertikal di tengah; di HP (lebar kecil) pindah ke **bawah teks**. Teks kotak tidak berubah. Tautan **hanya untuk Owner**; Finance melihat kotak yang sama tanpa tautan (teks sudah menyebut Owner yang menyambungkan).
- Transfer karyawan memberi `tautan` yang sama seperti Pembayaran supplier (menuju bagian sambungan di Pengaturan Wallet). Tombol "Pengaturan Wallet" Owner di samping judul Transfer karyawan tetap ada.
- Warna kotak dicocokkan dengan `packages/ui/src/theme.css` dan kelas komponen aktif (terang dan gelap), bukan perkiraan dari gambar.

### 2. Warna status sambungan

- Di Pengaturan Wallet, label status sambungan memakai komponen `Status` (`central-kitchen/_bersama/status.tsx`) dengan ikon dan teks: **Tersambung** hijau, **Terputus** kuning (sertakan "Sejak <tanggal>"), **Belum tersambung** abu-abu. Jangan memberi warna dengan kelas buatan sendiri.
- Periksa juga tempat lain yang menampilkan status sambungan atau status Wallet (Laporan Pembayaran dan Transfer karyawan: Menunggu Wallet kuning, Gagal merah, Tercatat hijau sudah ada); samakan hanya yang belum memakai `Status`.

### 3. Pengaturan Wallet satu kotak, tab Akun dan Kategori

- Halaman `_finance/pengaturan-wallet.tsx`: bagian **Sambungan** (token, Putuskan, Simpan, langkah penyambungan) tetap kartu sendiri di atas. Di bawahnya **satu kotak** berisi tab garis bawah **Akun** dan **Kategori** (`Tabs` dari `packages/ui`), mengikuti mockup.
- Tab **Akun**: akun Wallet untuk transfer karyawan per Outlet (pilihan akun, komponen `Pilihan` yang sudah dipakai) **dan** akun untuk Pembayaran Supplier (saklar `Switch` dari `packages/ui`), **2 akun per baris** untuk daftar saklar supplier, supaya tidak panjang ke bawah; di HP tetap muat di 360 px.
- Tab **Kategori**: kategori Wallet untuk supplier **dan** untuk jenis transfer karyawan dalam satu tabel (kolom Supplier/jenis transfer, Jenis, Kategori Wallet), dengan cari, filter Jenis/Kategori dan tombol Kolom memakai `ProductFilter` dan `Settings2` yang sudah dipakai di menu lain.
- **Perilaku, validasi, aturan "kategori tidak ada di Wallet", simpan dan hak (hanya Owner) tidak berubah.** Hanya susunannya. Struktur data dan fungsi server tetap; bila ternyata butuh perubahan fungsi, berhenti dan tanya Orchestrator.

### 4. Hapus menu "Kompensasi" dari Finance

- Hapus "Kompensasi" dari grup Finance di `apps/web/app/gaya/workspaces.ts` (baris 57). Halaman `head-office/kompensasi/page.tsx` hanya pengalih ke `transfer-karyawan?tab=kompensasi`; **biarkan alamatnya hidup** supaya tautan lama tetap jalan.
- Menu **Kompensasi di Crew (grup Pengajuan)** adalah fitur lain; **jangan disentuh**.
- **Sebelum menghapus, cari pemakai** nama dan alamat Kompensasi Finance di kode, PRD (`docs/modul/*/PRD*.md`), tes, pemberitahuan, dan Design hub; tulis daftarnya di `DEV-P102.md` dan perbarui yang menunjuk menu itu.

## Wilayah berkas

`apps/web/app/_finance/status-wallet.tsx`, `_finance/pengaturan-wallet.tsx`, `head-office/pembayaran-supplier/page.tsx`, `head-office/transfer-karyawan/page.tsx`, `apps/web/app/gaya/workspaces.ts` (satu baris), tes Playwright terkait, `docs/panduan/design-system/` (kotak kuning Wallet, status sambungan, kotak pengaturan bertab), `docs/modul/finance/DEV-P102.md`, `docs/modul/finance/QA-P102.md`.

## Di luar lingkup

Logika kirim ke Wallet, token dan enkripsi, Laporan Pembayaran (tugas P103), menu Komponen Gaji dan Seblak Berkah (tugas P101), menu Kompensasi Crew, fungsi server dan migrasi (kecuali Orchestrator mengizinkan), Production, Staging dan data.

## Dependensi

Tidak ada. `workspaces.ts` juga diubah P101 (grup Finance dan HRD); gabung bergiliran, agent yang digabung belakangan rebase.

## Aturan UI dan Design hub

- Daftar di Pengaturan Wallet memakai tabel bersama (`TabelCK`), HP melebar ke samping, satu hasil aksi satu pesan, pagination hanya bila baris melebihi ukuran halaman terkecil; tabel isian di formulir boleh menyimpang sesuai aturan yang berlaku. Bukti laptop 1280×720 dan HP 360 (terang dan gelap) untuk kotak kuning di tiga halaman (peran Owner dan Finance), status sambungan tiga keadaan, tab Akun dan Kategori.
- Perbarui `docs/panduan/design-system/` di tugas yang sama: kotak kuning Wallet (tautan di kanan, Owner saja), status sambungan, dan kotak pengaturan bertab.
- Tes Playwright yang gagal sebelum perubahan dan lulus sesudahnya: tautan di kotak kuning Transfer karyawan (Owner ada, Finance tidak ada), menu Finance tanpa Kompensasi, tab Akun/Kategori menyimpan seperti semula.

## Cara uji Owner

1. Dengan Wallet dalam keadaan terputus (data uji Staging): buka Pembayaran supplier, Transfer karyawan, dan Pengaturan Wallet sebagai Owner dan sebagai Finance. Kotak kuning sama; tautan "Cara menyambungkan" di kanan (di HP di bawah teks) hanya untuk Owner, termasuk di Transfer karyawan.
2. Pengaturan Wallet: status Tersambung hijau, Terputus kuning, Belum tersambung abu-abu; satu kotak dengan tab Akun dan Kategori; akun supplier 2 per baris; simpan satu perubahan di tiap tab.
3. Menu Finance tidak lagi punya Kompensasi; Transfer karyawan > tab Kompensasi tetap ada.
4. Cek di laptop dan HP.

## Mockup

Disetujui Owner 16 Des 2026 (7 A). Data contoh fiktif. Mockup boleh belum 100% pada efek kecil; **kode aktif dan Design hub yang menang bila beda**.

[![Transfer karyawan kotak kuning laptop](../modul/finance/referensi-mockup/p102/transfer-kotak-kuning-laptop-terang.png)](../modul/finance/referensi-mockup/p102/transfer-kotak-kuning-laptop-terang.png)
[![Transfer karyawan kotak kuning HP](../modul/finance/referensi-mockup/p102/transfer-kotak-kuning-hp-terang.png)](../modul/finance/referensi-mockup/p102/transfer-kotak-kuning-hp-terang.png)
[![Pembayaran supplier laptop](../modul/finance/referensi-mockup/p102/pembayaran-supplier-laptop-terang.png)](../modul/finance/referensi-mockup/p102/pembayaran-supplier-laptop-terang.png)
[![Status sambungan laptop](../modul/finance/referensi-mockup/p102/status-sambungan-laptop-terang.png)](../modul/finance/referensi-mockup/p102/status-sambungan-laptop-terang.png)
[![Pengaturan Wallet tab Akun laptop](../modul/finance/referensi-mockup/p102/pengaturan-akun-laptop-terang.png)](../modul/finance/referensi-mockup/p102/pengaturan-akun-laptop-terang.png)
[![Pengaturan Wallet tab Kategori laptop](../modul/finance/referensi-mockup/p102/pengaturan-kategori-laptop-terang.png)](../modul/finance/referensi-mockup/p102/pengaturan-kategori-laptop-terang.png)
[![Pengaturan Wallet tab Akun HP](../modul/finance/referensi-mockup/p102/pengaturan-akun-hp-terang.png)](../modul/finance/referensi-mockup/p102/pengaturan-akun-hp-terang.png)

**File sumber HTML:** [wallet-finance.html](../modul/finance/referensi-mockup/p102/wallet-finance.html) (GitHub hanya menampilkan kode sumbernya; unduh untuk melihat; `?layar=transfer&tab=tf1` untuk Transfer karyawan, halaman yang sama memuat semua layar Finance contoh).

## Selesai bila

Kotak kuning satu komponen dengan tautan di kanan (Owner saja) di ketiga halaman; status berwarna; Pengaturan Wallet satu kotak bertab tanpa perubahan perilaku; menu Kompensasi Finance hilang dari menu dan alamat lama tetap hidup; `DEV-P102.md` dan `QA-P102.md` terisi (daftar pemakai Kompensasi, bukti per layar dan peran, terbukti vs dugaan); design hub diperbarui; CI cabang hijau; di-push ke `codex/p102`. Menyentuh `apps/`, jadi peninjau kedua wajib sebelum gabung.
