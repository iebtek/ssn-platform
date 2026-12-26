# P170 · Gerak halus menu samping dan kolom tabel, serta dropdown resep (cabang `codex/p170`)

**Tujuan:** menu samping dan tabel stok bergerak halus, dan dropdown resep yang tidak punya isi tidak lagi tampak rusak. Owner `LOCK P170` 27 Des 2026.

## Bacaan
- `AGENTS.md`, `CLAUDE.md`.
- `docs/panduan/design-system/menu-samping-gerak.html` (**acuan gerak yang disetujui Owner**, buka di browser; panel kanan "Usulan") dan `animasi-transisi.html`.

## Diminta
1. **Menu samping laptop** bergerak persis seperti panel "Usulan". Tampilan lebar dan ciut harus sama dengan sekarang; yang berubah hanya perjalanannya.
   - Lebar 280 ms `cubic-bezier(.4,0,.2,1)`; logo, kartu ruang kerja, judul kelompok, baris menu dan kaki bergerak bersama dengan kurva yang sama.
   - Tulisan memudar sekitar 90 ms saat menciut; saat melebar muncul sekitar 90 ms kemudian, selama 170 ms.
   - Logo penuh mengecil dan memudar ke kepala maskot (atau simbol Snara); judul kelompok memudar menjadi garis.
   - Tidak ada isi yang langsung berganti bentuk. Sekarang `gaya/navigation.tsx` merender pohon berbeda untuk ciut (`MenuCiut`), jadi perlu satu susunan yang bisa bergerak atau peralihan silang yang hasilnya sama.
   - Subgrup, popup subgrup saat ciut, penanda aktif, tooltip, fokus papan ketik, dan pemilih ruang kerja tetap bekerja di semua ruang kerja dan peran.
   - Laci menu HP (P168) tidak berubah.
2. **Inventori Stok (CK dan Outlet):** kolom rincian Masuk, Keluar dan Selisih Opname muncul dan hilang dengan gerak (280 ms, kurva yang sama), tanpa lompatan. Kolom beku, geser samping, urutan, angka dan simpanan pilihan tidak berubah.
3. **Dropdown "Pilih Bahan Baku" dan "Pilih Master Resep"** (`outlet/_produk/resep.tsx`, `central-kitchen/_bersama/pilihan.tsx`). Owner melaporkan tidak bisa diklik.
   - Reproduksi dulu dengan tes browser: daftar kosong dan daftar berisi. Tulis penyebab yang ditemukan.
   - Daftar kosong menampilkan "Belum ada bahan baku. Tambah di menu Bahan Baku." dan "Belum ada Master Resep.". Bila dengan data pun gagal terbuka, perbaiki penyebabnya.
   - Periksa pemakai yang sama: Produk Utama, Ekstra, Paket, Master Resep.
4. **Design Hub:** hapus keterangan "menunggu dipasang" sesudah gerak terpasang.
5. Gerak dikurangi (`prefers-reduced-motion`): tanpa animasi untuk semua butir di atas.

## Tidak termasuk
Isi dan urutan menu, hak akses, aturan bisnis, database, migrasi, angka tabel, laci HP.

## Tes yang boleh diubah
Hanya menambah penantian animasi selesai pada tes menu yang sudah ada (`getAnimations()` lalu `finished`). Angka dan asersi tidak boleh dilonggarkan atau dihapus.

## Cara uji Owner (Staging, laptop)
1. Klik tombol ciutkan menu beberapa kali: semua bagian bergerak bersama.
2. Inventori Stok: klik judul Masuk, Keluar, Selisih Opname.
3. Produk Utama, form baru: buka dropdown Bahan Baku dan Master Resep.

## Mockup
Saat menu di tengah gerak (kiri sekarang, kanan usulan):

![Mockup tengah gerak](../modul/ui/referensi-p170/mockup-tengah-gerak.png)

Tampilan lebar (tidak berubah):

![Mockup lebar](../modul/ui/referensi-p170/mockup-lebar.png)

## Bukti
- Tes Playwright mengukur **pada elemennya** dengan `reducedMotion: "no-preference"`: nilai di tengah gerak berada di antara awal dan akhir (lebar menu, tinggi logo, lebar kolom rincian), nilai akhir sama dengan sekarang, dan satu kasus `reduce`. Tes harus gagal pada kode lama.
- Jalankan typecheck, lint, tes, build dan tes browser menu yang sudah ada (P137, P165, P166, P168) di 1280 dan 360 lewat `scripts/lokal/jalur.mjs` jalur sendiri. Perintah yang butuh jaringan atau Docker dijalankan dengan permintaan persetujuan eskalasi biasa. Matikan Supabase sesudahnya.
- `docs/modul/ui/DEV-P170.md` dan `QA-P170.md`: hanya yang benar-benar terbukti. Jangan menulis Owner sudah mengukur atau menguji apa pun.
