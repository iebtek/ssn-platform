# P171-B · Daftar Outlet, Bahan Baku dan Inventori Stok sama dengan mockup (cabang `codex/p171-b`)

**Tujuan:** tiga menu Outlet ini sama dengan mockup yang disetujui Owner. Owner `LOCK P171` 27 Des 2026.

`P171-A` (agent lain) memegang menu Produk, `outlet/_produk/` dan urutan menu. Jangan mengubahnya. Tanpa migrasi database; bila satu butir ternyata butuh database, lewati dan laporkan.

## Acuan (di laptop, baca saja, jangan disalin ke repo)
- Mockup berjalan: `http://127.0.0.1:8971/prototipe/outlet/<menu>/` (bila mati, sajikan `/Users/iebtek/Documents/claude-project/acuan-p146/hasil-bangun` di port 8971). Sumber: `acuan-p146/kode-prototipe/outlet/`.
- `/Users/iebtek/Documents/claude-project/audit-outlet-27des/AUDIT.md` dan `keputusan-owner.md`.

## Diminta (nomor audit 9, 31, 34, 35, 36, 37, 39, 40, 52, 55, 56)
1. Daftar Outlet: pilihan Status tetap tampil saat belum lengkap (Buka nonaktif); judul Buat Outlet atau Ubah Outlet; radius berformat angka di daftar; tautan Maps dan tombol Baca titik sama tinggi, 36.
2. Bahan Baku: kolom Harga modal per satuan; **stok minimum, termasuk petunjuk kotak per outlet, berformat ribuan** (temuan Owner); tampilan detail baca saja seperti mockup; bilah bawah satu baris di laptop.
3. Inventori Stok: nomor dokumen di Detail Stok bisa diklik bila halamannya sudah ada (bila belum, biarkan teks dan sebut); kartu Informasi stok dan judul tetap tampil saat memuat atau galat.

Tabel ringkas (Owner 27 Des, "yang jelas eksekusi"): Daftar Outlet, **Kode** di bawah Nama Outlet; Bahan Baku, **SKU** di bawah Nama dan "Berlaku di outlet" menjadi "n outlet" (daftar lengkap tetap bisa dibuka); popup barang CK, SKU di bawah Nama. Cari, urut dan nama aksesibel tetap membaca kode atau SKU.

## Tidak diubah (keputusan Owner: aplikasi yang benar)
Tinggi Cari dan Kolom 36; nama bahan maksimal 30; popup "Buang perubahan?"; kode outlet khusus ditolak dan radius bulat; tautan Lihat Detail Stok; kunci satuan tertaut CK; Monitor mati pada bahan baru; label **Di bawah Min** (keputusan 26 Des). Import data awal tidak dibuat. Teks yang merujuk menu belum dibuat tetap seperti aplikasi.

## Tes yang boleh diubah
Hanya asersi yang menguji tampilan lama yang diganti di atas. Sebut tiap asersi (lama ke baru). Aturan dan hak akses tidak boleh dilonggarkan.

## Cara uji Owner (Staging)
1. Bahan Baku, buka satu bahan: angka stok minimum berformat; ada kolom Harga modal.
2. Daftar Outlet, Buat: judul "Buat Outlet", pilihan Status terlihat.
3. Inventori Stok, buka detail: judul dan kartu tetap tampil saat memuat.

## Bukti
- Tiap nomor: tangkapan **berdampingan mockup dan hasil** (1280 dan 360, data buatan) di `docs/modul/outlet/qa-screenshot/p171-b/`; `QA-P171-B.md` memuat tabel nomor, status dan sebab bila belum.
- Tes browser, typecheck, lint, tes, build lewat `scripts/lokal/jalur.mjs` jalur sendiri. Perintah yang butuh Docker, jaringan atau menulis di luar worktree dijalankan dengan permintaan persetujuan eskalasi biasa; bila ditolak, laporkan. Matikan Supabase sesudahnya.
- Jangan menulis Owner sudah menguji apa pun.
