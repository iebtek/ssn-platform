# P13c: kartu "Produksi hari ini" di Log Produksi + layar penuh dapur

> Dibuat PM 3 Des 2026 dari temuan uji tim CK (owner grilling Q1–Q16, mockup disetujui setelah 9 revisi). Untuk **C#3**. Cabang `codex/p13c` dari `origin/main`. Keputusan: **PRD 208** (baca juga 200, 202).
> Komponen kartu dibuat C#2 (P13b, `_bersama/kartu-ringkas-hari-ini.tsx`). Mulai dari bagian yang tidak bergantung padanya (data + layar penuh), lalu gabungkan `origin/codex/p13b` begitu komponen ter-push. Owner minta tampilan dan fungsi **sama dengan mockup**.

## Acuan (wajib dibuka dulu)
- Mockup `docs/modul/produksi-ck/referensi-produksi-hari-ini/mockup-produksi-hari-ini.html` versi terakhir: bagian 1 (laptop, klik ⌄), 2 (HP tertutup/dibuka), 3 (layar penuh + sesi berakhir). Coba Terang/Gelap dan gulir layar penuh.
- Tangkapan owner `referensi-produksi-hari-ini/uji-owner-*.png`: yang ditolak (tombol dua baris, garis merah, ubin terpotong, sisa tanpa aksi) dan acuan yang disukai (`uji-owner-acuan-ringkas-lcd.png`).
- Lencana status yang dipakai apa adanya: `log-produksi/lencana.tsx` (Belum dicatat, Dimasak, Dipacking, Selesai). Label tombol yang ada: "Catat hasil masak", "Tambah packing".

## Wilayah berkas
`apps/web/app/central-kitchen/log-produksi/**` (termasuk halaman baru layar penuh, mis. `log-produksi/layar/`), `apps/web/app/masuk/**` hanya untuk kembali ke alamat asal setelah login, `tests/p13c-*`, `docs/modul/produksi-ck/DEV-P13c.md`, `QA-P13c.md`, `qa-screenshot/p13c/`. Bila butuh fungsi baca database baru: **hanya fungsi baca**, migrasi timestamp `20261203000500` dst., catat alasannya di DEV. Jangan mengubah komponen C#2. Bila perlu, minta lewat DEV/PM.

## Lingkup
1. **Data hari ini** (zona Asia/Jakarta): baris Rencana Aktif hari ini (batch = batch − batch Void), Log hari ini (termasuk di luar rencana), dan sisa belum dikemas dari hari sebelumnya (sumber sama dengan Beranda, angka harus klop). Per produk: batch dicatat (jumlah batch Log non-Void), status dari Log (produk yang dicicil memakai status Log yang paling belum selesai; tanpa Log = Belum dicatat), nomor Log. Total batch dan segmen dihitung **per batch, hanya baris Rencana**; di luar rencana tidak ikut total.
2. **Kartu di atas daftar Log Produksi** memakai `KartuRingkasHariIni`:
   - Tertutup laptop satu baris: "Produksi hari ini · diperbarui HH.MM ↻", angka besar **batch dicatat / batch Rencana** + persen, segmen Selesai (hijau) · Dipacking (warna warning) · Dimasak (biru) · Belum dicatat (abu) + legenda, kanan **Layar penuh** (ukuran kecil, ikon maximize) + ⌄. HP: bertumpuk, legenda memuat "+N di luar rencana".
   - Dibuka: tabel Produk (+ tanda "Di luar rencana") · Batch (garis kecil + **x/y** batch) · Status (lencana Log) · tombol rata kanan; urut Dimasak → Dipacking → Belum dicatat → Selesai. Tombol: masih ada batch belum dicatat → **Catat hasil masak** (perilaku sama dengan daftar); sudah dimasak, belum selesai dikemas → **Tambah packing** (membuka Log itu langsung di form packing); Selesai → **Lihat LP-…**.
   - Di bawah tabel, kotak kuning **Belum dikemas dari hari sebelumnya**: tiap baris nama · sisa · nomor Log · tanggal masak, lencana umur ("1 hari"), tombol **Tambah packing**. HP: tombol turun ke baris kedua.
   - Tidak ada Rencana Aktif hari ini → keadaan kosong "Belum ada Rencana Produksi hari ini" + tautan ke Rencana Produksi (Log di luar rencana dan sisa tetap tampil bila ada).
   - Tanpa Rupiah.
3. **Penyegaran**: otomatis **tiap 15 menit** selama halaman terbuka (kartu dan layar penuh), saat ↻ ditekan, dan setelah Log disimpan. Teks "diperbarui HH.MM" mengikuti waktu muat terakhir.
4. **Layar penuh** (halaman baru, alamat tetap untuk bookmark, tanpa menu samping, **hanya lihat**):
   - Kepala: "Produksi hari ini", hari + tanggal, **jam berjalan**, "diperbarui HH.MM, berikutnya HH.MM", tombol **Keluar** (dan Esc) kembali ke Log Produksi.
   - Kartu ringkas: label "Batch dicatat", angka besar + persen, garis bersegmen + legenda (dengan "Batch:" dan "+N log di luar rencana"). Kepala + kartu ringkas **diam**.
   - Area bergulir: subjudul "Status per produk" lalu ubin Card 4 kolom (nama satu baris, angka x/y batch + lencana sebaris, garis batch berwarna status, kaki nomor Log / "Belum ada Log"; **tepi kiri 5 px + gradasi tipis** sewarna status), lalu subjudul "Belum dikemas dari hari sebelumnya" dengan ubin bertepi kuning (sisa gram, lencana umur, kaki nomor Log + tanggal masak).
   - Ukuran: setara mockup (komponen diperbesar ±115%). **Minimal 2 baris ubin utuh** pada 1536×864 dan 1920×1080.
   - **Gulir otomatis**: bila isi lebih panjang dari layar, area ubin bergulir pelan ke bawah, jeda ±5 detik di dasar, kembali ke atas, ulang. Berhenti saat pengguna menggulir/menyentuh, lanjut setelah ±30 detik diam. Mati bila `prefers-reduced-motion`.
   - **Sesi berakhir** (logout 24 jam PRD 200): layar menampilkan ikon gembok, "Sesi berakhir, silakan login lagi", "Setelah login, layar kembali ke Produksi hari ini.", tombol **Login dengan Google**; setelah login kembali ke alamat layar penuh.
   - Tombol **Layar penuh** di kartu membuka halaman ini.

## Batas
- Tanpa perubahan alur simpan Log. Tanpa menulis data dari layar penuh.
- Daftar Log di bawah kartu tidak berubah.

## Uji
- Unit: hitungan batch/segmen/status (cicilan, Void, di luar rencana, Sub Produk tanpa packing), pemilihan tombol.
- Playwright (Chromium 360/1280, WebKit 360): kartu tertutup bawaan → buka → baris + tombol benar; Tambah packing membuka form packing Log yang tepat; sisa belum dikemas tampil + tombolnya; Layar penuh terbuka tanpa sidebar, Keluar kembali; penyegaran 15 menit (jam palsu); gulir otomatis berhenti saat digulir manual; kembali ke layar penuh setelah login ulang.
- **Banding tampilan wajib**: `qa-screenshot/p13c/banding-<keadaan>-<ukuran>-<terang|gelap>.png` (layar asli di samping potongan mockup): laptop tertutup + dibuka (1280), HP tertutup + dibuka (360), layar penuh 1536×864 dan 1920×1080 (tunjukkan 2 baris ubin utuh), sesi berakhir. Catat selisih yang disengaja di QA.
- Tes nilai CSS: kartu tertutup laptop satu baris pada 1280; ubin layar penuh tidak terpotong (bounding box 2 baris pertama di dalam viewport).

## Kriteria selesai
- Semua uji lulus, `DEV-P13c.md` (+ "Sisa untuk PM") dan `QA-P13c.md`. Commit, push `codex/p13c`, lapor singkat, berhenti.
