# P77 — Agent jadi 6 tanpa kode terkunci, progress bar panel sejajar, cache dibersihkan saat agent dilepas

**Tujuan:** Owner ingin 6 agent berjalan bersamaan dan tidak mau menambah agent berikutnya lewat tugas kode lagi; panel harus tetap rapi (progress bar sejajar), dan laptop tidak kehabisan disk karena cache bekas agent yang sudah selesai. Ini tugas alat PM (tanpa `apps/`, `supabase/`, atau perubahan perilaku aplikasi). Urgent atas permintaan Owner (13 Des 2026).

**Keputusan Owner (13 Des 2026):** agent menjadi 6 (C#5 dan C#6) setelah cache lama dibersihkan; panel tidak perlu baris RAM/swap/disk (sudah ada di aplikasi Stats di macOS); progress bar diperbaiki langsung tanpa mockup; tugas ini dikerjakan C#4 lebih dulu.

**Penyebab yang sudah dicek PM:**
- Daftar agent terkunci di kode, bukan di data: `pantau_agent.py` baris 27-32 (`AGEN`, `WORKTREE_BAWAAN`) dan pesan galat baris 96. Tiap penambahan agent (C#4 di P71) harus lewat tugas kode. `web-runner-ci.py` (loop `for n, id_agen in AGEN.items()`) dan panel mengikuti daftar itu. Pelepasan agent sudah benar (`lepas-agent.sh` mengembalikan `judul` menjadi "Siaga"); yang bermasalah daftarnya yang tertulis mati.
- Progress bar tidak sejajar karena bar berada di dalam blok `.agent-top` (`panel.js` fungsi `agentCard`, `panel.html` `.agent-progress`) setelah judul, cabang, dan tag yang tingginya berbeda tiap kartu (judul 1 atau 2 baris, ada atau tidak ada tag). Subgrid di `panel.html` (`@media (min-width: 661px)`, `.agents > .agent` `grid-row: span 5`) hanya menyejajarkan baris `.agent-top` secara keseluruhan, bukan bar di dalamnya.
- Disk laptop Owner tersisa ±6 GB. Satu worktree agent bisa memakai ±5 GB (cache `.turbo` sampai 2,2 GB dan `apps/web/.next` sampai 1,8 GB per worktree).

## Wilayah berkas
`docs/brief/referensi-papan-tugas/**` (pengecualian atas aturan `docs/brief/*`, pola P70/P71), `scripts/lokal/port.mjs`, `scripts/lokal/port.test.mjs`, `AGENTS.md`, `docs/modul/alat-pm/DEV-P77.md`, `QA-P77.md`, dan tangkapan di `docs/modul/alat-pm/qa-screenshot/p77/`. Folder `../alat-pm/` tidak disentuh; PM memasang hasilnya setelah gabung. Jangan menghapus apa pun di luar yang disebut butir 4.

## Butir (satu commit per butir)
1. **Daftar agent dari data.** `pantau_agent.py`: turunkan `AGEN` dan worktree dari `agents.json` (entri yang `agent`-nya cocok `C#<angka>`; worktree dari kolom `worktree` entri itu; bawaan `.worktrees/p<angka+2>` bila kolom kosong). Pesan galat menyebut daftar nyata dari data, bukan teks mati. Cari semua tempat lain yang mengasumsikan 4 agent (`web-runner-ci.py`, `pantau-codex.py`, `ringkas_pm.py`, `cek-pm.sh`, `siapkan-tugas.sh`, `tunggu-ci.sh`, berkas progres `C<n>.json` dan `laporan-C<n>.txt`) dan buat mengikuti data yang sama. Entri agent yang belum ada di `agents.json` tidak boleh membuat panel galat. Setelah ini, menambah agent = tambah satu entri di `agents.json` + buat worktree, tanpa mengubah kode.
2. **Jalur lokal 5 dan 6.** `scripts/lokal/port.mjs` menerima `SSN_JALUR=5` dan `6` dengan pola yang sama (angka 4 dan 5 dipakai `ci`/`ci2`, 6 dipakai jalur 4; jadi pakai 7 dan 8). Pastikan tidak ada port yang bentrok antar jalur, perbarui pesan galat, dan tambah tesnya.
3. **Panel web: 6 kartu dan progress bar sejajar.** `web-runner-ci.py` dan `runner-ci/` (`panel.html`, `panel.js`, `contoh.json`): sertakan C#5 dan C#6 (Siaga bila kosong). Susunan kartu: ≥1280 px 3 kolom (3×2), 661-1279 px 2 kolom, ≤660 px 1 kolom (menggantikan "4 kartu sejajar" dari P71). Pindahkan progress bar ke baris subgrid sendiri (judul/cabang/tag satu baris, progress satu baris), sehingga bar dan angka persennya selalu sejajar antar kartu pada baris yang sama, baik judulnya 1 atau 2 baris, ada atau tidak ada tag. Kartu tanpa progres tetap menyisakan baris yang sama supaya kartu lain tidak bergeser. Gaya lain jangan diubah.
4. **Cache dibersihkan saat agent dilepas.** `lepas` (`pantau_agent.py`, dipanggil lewat `lepas-agent.sh`): setelah `judul` kembali "Siaga", hapus **hanya** `.turbo` dan `apps/web/.next` di worktree agent itu, dan cetak ukuran yang dibebaskan. Syarat keselamatan wajib: (a) jalur hasil `realpath` harus berada di bawah `<repo>/.worktrees/`; (b) tolak bila ada proses `codex exec resume` untuk sesi agent itu; (c) jangan pernah menghapus `node_modules`, `.git`, kode sumber, atau berkas lain; (d) kegagalan hapus tidak menggagalkan pelepasan, cukup peringatan satu baris. Tambah subperintah `bersih-cache <C#n>` dengan syarat yang sama (menolak agent yang tidak Siaga). Tes memakai direktori sementara, termasuk kasus jalur di luar `.worktrees/` dan symlink.
5. **Panel terminal** (`pantau-codex.py`): kotak untuk 6 agent, 3×2 bila lebar cukup, selain itu 2 kolom atau 1 kolom.
6. **`AGENTS.md`:** 6 agent, jalur 1-6, berkas progres/laporan `C<1-6>`, tanpa kalimat yang menyebut jumlah agent tetap.

## Di luar lingkup
Baris RAM/swap/disk di panel (Owner: sudah ada di Stats). Membuat worktree `p7`, `p8` dan entri `agents.json` C#5/C#6 (tugas PM setelah gabung dan setelah cache dibersihkan). Menghapus cache di luar worktree agent. Perubahan tampilan panel selain butir 3.

## Cara uji Owner
Setelah PM memasang: buka panel web. (1) Ada 6 kartu agent; C#5 dan C#6 bertulisan Siaga. (2) Pada kartu yang sedang bekerja, progress bar dan angka persen berada di tinggi yang sama di semua kartu sebaris. (3) Saat PM melepas satu agent, ukuran cache yang dibebaskan tercetak.

## Tangkapan
Keluhan Owner 13 Des (progress bar C#3 lebih tinggi daripada C#1 dan C#2; kartu ke-4 kosong): ![Progress bar tidak sejajar](../modul/alat-pm/referensi-p77/panel-progress-bar-tidak-sejajar.jpg)

## Uji
Tes Python alat PM yang ada tetap lulus; tambah tes: nama C#5, C#6, dan satu nama fiktif C#7 dari data diterima, nama yang tidak ada di data ditolak dengan pesan yang menyebut daftar nyata; data web memuat 6 agent termasuk saat entri C#5/C#6 belum ada; `bersih-cache` dan `lepas` aman (kasus syarat a-d); `node --test scripts/lokal/port.test.mjs`. Tangkapan panel web mode contoh 6 kartu pada 1280, 900, dan 360 px dengan judul panjang dan pendek berselang, tanpa data pribadi.

## Selesai bila
Butir 1-6 lulus tes, DEV-P77 memuat langkah pemasangan untuk PM (berkas yang disalin, perintah membuat worktree `p7` dan `p8`, contoh entri `agents.json` C#5/C#6 tanpa data pribadi), QA-P77 terisi dengan tangkapan, sudah di-push ke `codex/p77`. Laporkan jujur apa yang belum terbukti.
