# BUG-11: Kartu ringkasan bergeser sedikit saat memuat

> Temuan peninjau kedua P22c (8 Des), dari backlog. Kecil (tampilan). ACC Owner 9 Des (3 A) — C#3, cabang `codex/bug11`.

**Tujuan:** layar tidak "melompat" saat data masuk, supaya pengguna tidak salah ketuk dan semua menu terasa sama rapinya seperti design system.

**Cara melihat:** buka menu yang memakai kartu ringkasan (mis. Faktur, PO, Log Produksi, Data Karyawan) dengan jaringan diperlambat. Saat kerangka (skeleton) berganti ke data, isi kartu bergeser beberapa piksel; panah/aksi di kartu hilang bila datanya kosong sehingga tinggi baris berubah.

**Hasil diminta:** tinggi dan posisi kartu sama antara keadaan memuat, kosong, dan berisi. Tempat panah/aksi tetap disediakan walau kosong (tak terlihat, tidak bisa diklik). Tampilan akhir (berisi data) **tidak berubah** dari yang sudah di-OK di P22c.

**Acuan:** `docs/panduan/desain-kartu-ringkasan.md`, contoh `docs/panduan/referensi-kartu/desain-kartu-ringkasan.html`, hub `docs/panduan/design-system/index.html`.
**Acuan kode:** `apps/web/app/central-kitchen/_bersama/kartu-ringkas-hari-ini.tsx`, `kartu-ringkas-bertab.tsx` (komponen bersama; perbaiki di sana, jangan per menu).

**Lingkup**
1. Perbaiki di komponen bersama sehingga semua menu ikut.
2. Tes penjaga terukur: posisi/tinggi kartu dan tabel di bawahnya tidak bergeser (>1 px) antara memuat → berisi dan memuat → kosong, di Chromium 1280 dan 360 (contoh pola: tes P13f).
3. Perbarui halaman design system kartu ringkasan (hub) dengan aturan "kerangka, kosong, dan berisi sama tinggi".
4. Aturan UI tetap: tabel bersama, pagination bersyarat, satu pesan per aksi tidak boleh terganggu.

**Kriteria selesai:** tes penjaga + tes kartu yang ada lulus lokal, tangkapan 1280 dan 360 (terang) satu menu bertab dan satu tanpa tab di keadaan memuat dan berisi disimpan di `docs/modul/platform/referensi-bug11/`, `DEV-BUG11.md` + `QA-BUG11.md` di `docs/modul/platform/`, commit dan push cabang.

**Jawaban PM 9 Des (pertanyaan C#3):** (1) A: penjaga ±1 px untuk kartu tertutup; rincian terbuka tetap seperti P22c (tinggi mengikuti jumlah baris). (2) A: boleh perubahan minimum di Data Karyawan dan Pembayaran Supplier untuk memasang kerangka sejak awal; pengaturan tata letak tetap di komponen bersama.

**Keputusan Owner 9 Des (1 A):** catatan "+N PO lebih dari 10 hari · Lihat" tetap di sebelah angka (posisi bawah P22c menggeser kartu ±49 px di HP). Hub design system mengikuti posisi ini.
