# P21f: Revisi uji HRD 2: tabel, pagination, lonceng, pesan ganda

> PM 8 Des 2026. Keputusan Owner 8 Des (Q1 ya, Q2 ya, Q3 ya, Q4 ya, Q5 ya, Q6 ya). **Dijalankan setelah Owner menulis "selesai tes"**, digabung dengan temuan kecil lain (satu CI, satu naik Staging). Cabang `codex/p21f` dari `origin/main`. Acuan: `docs/modul/hrd/referensi-mockup/mockup-hrd-revisi-m0m1.html`.

1. **Lonceng untuk semua akun** (`workspace-shell.tsx`, `_hrd/lonceng-pengumuman.tsx`): tampil di semua ruang kerja untuk semua akun aktif, termasuk Owner, Manager, HRD, dan peran lain. Akun terhubung ke karyawan: pengumuman yang ditujukan kepadanya (seperti sekarang). Akun tidak terhubung: semua pengumuman terbit, hanya dibaca, tanpa hitungan wajib baca. Perlu perubahan fungsi database (migrasi baru, jangan timpa migrasi P21a/P21b) dan tes akses per peran.
2. **Pagination hanya bila data lebih dari satu halaman**: pasang di komponen bersama `central-kitchen/_bersama/pagination.tsx` (atau pemanggilnya di `tabel.tsx`) supaya berlaku di semua menu: tampil hanya bila jumlah baris **lebih dari ukuran halaman terkecil** pada `pilihanUkuran` (Riwayat: lebih dari 5; menu CK: lebih dari 25). Tes otomatis: tidak tampil pada data ≤ batas, tampil pada data di atasnya.
3. **Riwayat Karyawan memakai tabel bersama (`TabelCK`)** dengan kolom **Waktu, Aksi, Perubahan, Catatan**. Perubahan: satu per baris, mis. "Jenis resign: dikeluarkan → —". Catatan: alasan. "Buka data rahasia (n×)" tetap digabung. 5 baris per halaman. Sesuai perilaku tabel menu lain di 1280 dan 360 (`detail.tsx`, fungsi `Riwayat`).
4. **Pesan hijau ganda**: hapus pesan hijau pada Resign, Aktifkan kembali, dan Cabut akses (hasilnya sudah tampil di banner status). Pesan hijau Simpan data dan Ganti peran tetap.
5. **Evaluasi menyeluruh semua menu**: periksa (a) daftar data yang tidak memakai tabel bersama, (b) pagination yang tampil padahal data tidak melebihi satu halaman, (c) pesan sukses/gagal yang tampil ganda. Perbaiki semuanya di cabang ini dan tulis **daftar layar yang diperiksa dan hasilnya** di `QA-P21f.md`. Bila perbaikan mengubah tata letak komponen bersama di luar butir 2, tanya PM dulu.
6. Tes ramping: tes pagination (butir 2), tes akses lonceng per peran, dan `tests/keseragaman-daftar.spec.ts` tetap lulus. Tulis `docs/modul/hrd/DEV-P21f.md` dan `QA-P21f.md` dengan tangkapan 1280 dan 360. Commit dan push cabang.

Diluar lingkup: layar Onboarding P22 (chat 2).

> **Keputusan PM (8 Des, jawaban C#3):** Pembayaran Supplier (kartu HP + centang per supplier) dan Inventori Stok (judul bertingkat, subkolom) **tetap memakai tata letak khususnya** karena sudah disetujui Owner; hanya aturan pagination bersyarat dan satu pesan per aksi yang diterapkan. Pengecualian dicatat di QA. Daftar biasa tetap diseragamkan ke tabel bersama. `TabelCK` tidak diperluas di P21f.

## Revisi tinjauan PM (8 Des)
1. **Purchase Order/Faktur (`purchase-order/daftar.tsx`) dikembalikan ke tata letak di `main`** (layar acuan; urut lewat judul kolom Nomor, tanpa tombol "Urut nomor"). Di sana hanya terapkan aturan pagination bersyarat. Saat gagal dimuat hanya satu pesan: jangan tampilkan "Dokumen tidak ditemukan." bila data belum ada. Catat sebagai pengecualian di QA bersama Pembayaran Supplier dan Inventori Stok.
2. **Broadcast:** kembalikan pesan "Broadcast terkirim." (layar ini tidak punya banner status, jadi bukan pesan ganda).
3. **Pengumuman dan Panduan (`outlet/*`):** informasi yang ada di `main` tidak boleh hilang ("Wajib, batas <tanggal>", penanda "Belum dibaca", status konfirmasi). Di HP harus terlihat tanpa menggeser, seperti tampilan HP di `main` atau pola `DaftarHRD` pada Broadcast. Sertakan tangkapan 360 sebagai akun penerima.
4. **Tes jangan dilemahkan:** `keseragaman-daftar`, `p8e3-pagination`, `p8f-penjualan` diberi data contoh lebih dari 25 baris sehingga posisi pagination tetap diperiksa; tidak berhenti lebih awal bila pagination tidak ada.
5. `p21f_lonceng.test.sql`: tambah kasus karyawan yang sudah keluar.

## Keputusan Owner (8 Des, 2 A)
Teks "Wajib, batas <tanggal>" di daftar Pengumuman **tetap tampil untuk akun tidak terhubung** (Owner, Manager, dll.) sebagai info saja, tanpa hitungan wajib baca dan tanpa status "Belum dibaca". Rapikan juga impor `InfoBarisHRD` yang tidak dipakai di `outlet/panduan/page.tsx`.
