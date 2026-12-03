# P13b: komponen kartu ringkas hari ini + kartu "Opname hari ini" di Stok Opname

> Dibuat PM 3 Des 2026 dari temuan uji tim CK (owner grilling Q1–Q19, mockup disetujui). Untuk **C#2**. Cabang `codex/p13b` dari `origin/main`. Keputusan: **PRD 206** (baca juga 201, 207).
> Paralel dengan P13a (C#1, data) dan P13c (C#3, memakai komponenmu). Owner minta tampilan dan fungsi **sama dengan mockup**.

## Acuan (wajib dibuka dulu)
- Mockup `docs/modul/produksi-ck/referensi-opname-hari-ini/mockup-opname-hari-ini.html` **revisi 3**: bagian 1 (laptop, tertutup/dibuka), 2 (HP: tertutup, dibuka, ada Draf, tidak ada jadwal), 3 (form setelah Opname sekarang, laptop + HP). Buka di browser, klik ⌄ untuk melihat keadaan terbuka, coba Terang/Gelap.
- Gaya kartu yang sama dipakai di `referensi-produksi-hari-ini/mockup-produksi-hari-ini.html` (kartu Log). Tangkapan owner di `referensi-produksi-hari-ini/uji-owner-*.png` menunjukkan versi yang **ditolak** (tombol dua baris, garis merah, chip) dan acuan yang disukai (`uji-owner-acuan-ringkas-lcd.png`).
- Form opname laptop yang ditiru: `referensi-uji-staging-1des/mockup/Opname-Laptop.dc.html` (sudah jadi layar asli).

## Wilayah berkas
`apps/web/app/central-kitchen/_bersama/kartu-ringkas-hari-ini.tsx` (baru, + css bila perlu), `apps/web/app/central-kitchen/stok-opname/**` (hanya mode Stok Opname; Stok Terbuang yang berbagi `layar.tsx` **tidak berubah**), `tests/p13b-*`, `docs/modul/produksi-ck/DEV-P13b.md`, `QA-P13b.md`, `qa-screenshot/p13b/`.

## Lingkup
1. **Komponen bersama `KartuRingkasHariIni`** (dipakai juga oleh C#3 di Log Produksi). **Kerjakan dan push dulu** sebelum layar opname, lalu tulis nama props di `DEV-P13b.md`.
   - Kartu template (Card) dengan **bayangan lembut + gradasi tipis warna primer di bawah**, tanpa garis merah.
   - Tertutup, **laptop satu baris**: kiri label kecil (ikon + judul tebal 13 px + keterangan abu, opsional tombol ↻ tanpa bingkai) di atas angka besar `nilai / total satuan` + lencana persen; tengah **garis bersegmen** (segmen dibagi jumlah, celah 3 px, ujung bulat) + legenda titik berwarna dan angka tebal; kanan slot aksi (tombol ukuran kecil) + ⌄ ghost. HP: bertumpuk (label + ⌄, angka, garis, legenda, aksi selebar kartu di bawah bila ada).
   - Dibuka: slot isi (children). **Bawaan tertutup**, pilihan diingat per perangkat lewat `localStorage` (bungkus try/catch, tetap jalan tanpa storage), kunci berbeda per kartu. Judul dan ⌄ sama-sama membuka/menutup, `aria-expanded`/`aria-controls`.
   - Keadaan kosong satu baris (ikon + pesan).
   - Warna segmen dari token yang sudah ada (success, warning, blue, destructive, muted), sama di terang dan gelap. Tanpa nilai warna lepas.
2. **Kartu "Opname hari ini"** di atas daftar dokumen Stok Opname:
   - Data dari kontrak P13a: RPC `ck_opname_hari_ini` + `susunOpnameHariIni` (`packages/domain`). Gabungkan `origin/codex/p13a` begitu C#1 push; sebelum itu kerjakan komponen dan UI dengan data contoh lokal di tes.
   - Tertutup: "Opname hari ini · <hari, tanggal>", angka **sudah / target sudah** + persen, segmen Sudah (hijau) · Draf (biru, hanya bila ada) · Belum (abu) · Terlewat (merah), legenda, tombol **Opname sekarang · N barang** (N = Belum + Terlewat) atau **Lanjutkan SO-…** bila ada Draf hari ini.
   - Dibuka: tabel Barang · Kategori · Jadwal (ringkas, mis. "Senin, Kamis" / "Setiap hari") · Status (ikon + teks; Terlewat menyebut "jadwal Sen 30 Nov"; Sudah/Draf menyebut nomor SO). Produk tampil "<Produk>" + lencana kecil "Belum dikemas". Maks 5 baris laptop / 4 HP lalu bergulir di dalam kartu. Tanpa stok sistem. HP = daftar dua baris per barang.
   - Tidak ada jadwal dan tidak ada terlewat → keadaan kosong "Tidak ada jadwal opname hari ini".
3. **Opname sekarang / Lanjutkan**:
   - Opname sekarang → form Buat dokumen (tanggal hari ini) berisi semua barang Terlewat + Belum, urutan sama dengan kartu; bahan dengan baris satuannya, produk sebagai blok biasa (Belum dikemas + varian, varian boleh kosong). Toast "N barang dari jadwal hari ini ditambahkan."
   - Lanjutkan SO-… → buka Draf itu dalam mode ubah, tambahkan barang jadwal yang belum ada di dalamnya, toast jumlah yang ditambahkan (atau "Semua barang jadwal sudah ada di Draf").
   - Di form (baru dan Draf): chip "N dari jadwal hari ini" di samping judul Rincian Barang, dan tanda kecil **Terlewat** (merah) / **Jadwal hari ini** (abu, ikon kalender) di samping nama barang dari jadwal. Tidak tercetak, tidak tampil di detail Tersimpan. Atur Barang tetap bisa menambah/membuang.
4. Kartu dimuat ulang saat halaman dibuka dan setelah dokumen disimpan/di-Void.

## Batas
- Tanpa migrasi (data dari P13a). Tanpa mengubah perilaku simpan opname.
- Stok Terbuang tidak berubah.

## Uji
- Tes komponen: tertutup/dibuka, ingat pilihan (dan tetap jalan saat localStorage melempar galat), kosong, segmen proporsional.
- Playwright (Chromium 360/1280, WebKit 360): kartu tertutup bawaan → buka → baris + status; Opname sekarang mengisi form dengan barang Terlewat + Belum dan chip/tanda tampil; Simpan Final → kartu menghitung Sudah; Draf → tombol Lanjutkan menambah barang yang kurang; keadaan kosong; Stok Terbuang tanpa kartu.
- **Banding tampilan wajib**: `qa-screenshot/p13b/banding-<keadaan>-<360|1280>-<terang|gelap>.png` berisi tangkapan layar asli **di samping** potongan mockup yang sama untuk: laptop tertutup, laptop dibuka, HP tertutup, HP ada Draf, HP kosong, form laptop + HP. Catat selisih yang disengaja di QA.
- Tes nilai CSS: kartu tanpa garis merah (box-shadow), tinggi kartu tertutup laptop satu baris (tidak ada wrap pada 1280).

## Kriteria selesai
- Semua uji lulus, `DEV-P13b.md` (props komponen + "Sisa untuk PM") dan `QA-P13b.md`. Commit, push `codex/p13b`, lapor singkat, berhenti.
