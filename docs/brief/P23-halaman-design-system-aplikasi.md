# P23: Halaman design system di aplikasi (komponen asli)

> **DIBATALKAN Owner 8 Des 2026: cukup hub HTML.** Tidak dikerjakan; WIP lokal di cabang `codex/p23` (tidak dipush).
>
> PM 8 Des 2026 (chat Broadcast). ACC Owner (1 A). Cabang `codex/p23` dari `origin/main`. Hanya Staging. Tanpa perubahan database.

**Tujuan:** acuan design system tampil dari komponen aplikasi yang sebenarnya, supaya contoh yang dilihat Owner, PM, dan agent selalu 100% sama dengan hasil di aplikasi dan tidak bisa lagi berbeda dari salinan HTML.

**Acuan isi:** hub HTML `docs/panduan/design-system/index.html` beserta halamannya (`tabel.html`, `status.html`, `filter-pagination.html`, `tombol-aksi.html`) dan `docs/panduan/referensi-kartu/desain-kartu-ringkasan.html`. Halaman aplikasi memuat bagian yang sama: contoh, aturan singkat, lokasi kode.

## Lingkup
1. **Rute** `apps/web/app/head-office/design-system/` (ekspor statis). Hanya peran Owner, memakai pola penjaga yang sudah ada (`AksesKomunikasi peran={["owner"]}` atau setara). Tidak ditambahkan ke menu samping; dibuka lewat URL dan tautan dari hub HTML.
2. **Isi = mengimpor komponen asli, bukan menyalin kelas**, dengan data contoh lokal (tanpa memanggil database):
   - Kartu ringkasan: `KartuRingkasHariIni` dan `KartuRingkasBertab` (dengan tab, tanpa tab, kosong, daftar kedua, tertutup/dibuka), `TabelKartuRingkas`, `CatatanKartuRingkas`.
   - Tabel: `TabelCK`/`DaftarInduk` dengan beberapa baris contoh (angka, status, aksi).
   - Label status: **semua** status dari peta di `_bersama/status.tsx`. Ekspor daftar kuncinya (mis. `daftarStatus`) supaya status baru otomatis muncul di halaman ini; perilaku `Status` tidak berubah.
   - Filter dan pagination: `BilahFilter`, `ProductFilter` (termasuk varian Kolom), `Pagination` dengan jumlah baris di atas dan di bawah 25 (tunjukkan bahwa ia hilang bila ≤ 25).
   - Tombol dan aksi: semua kunci `ikonAksi` lewat `TombolAksi`, `BilahAksi`, `AksiBaris` (≤ 2 dan > 2 aksi).
3. **Navigasi dalam halaman:** daftar isi di atas (lompat ke tiap bagian). Di bawah tiap bagian: aturan singkat (ambil dari halaman HTML yang sesuai) dan lokasi berkas kode.
4. **HP:** contoh tampilan HP terlihat dari laptop, mis. bingkai 360 px (iframe ke rute yang sama dengan parameter yang menampilkan satu bagian). Halaman juga harus rapi saat dibuka langsung di HP 360 px.
5. **Mode gelap:** ikut tema aplikasi.
6. **Hub HTML:** tambahkan di `docs/panduan/design-system/index.html` (dan `ds.css` bila perlu) satu tautan "Versi aplikasi (komponen asli)" ke `/head-office/design-system/` di Staging; catatan bahwa versi aplikasi yang berlaku bila keduanya berbeda.

## Batasan
- Jangan mengubah tampilan atau perilaku komponen bersama. Bila sebuah komponen tidak bisa dipakai tanpa data asli, buat pembungkus contoh di folder rute ini; bila perlu mengubah komponen bersama, berhenti dan tanya PM.
- Isi halaman tidak memanggil Supabase; kerangka aplikasi (akses, lonceng) boleh.

## Wilayah berkas
- Boleh: `apps/web/app/head-office/design-system/**`, ekspor kecil di `_bersama/status.tsx` (dan ekspor sejenis tanpa mengubah perilaku), `docs/panduan/design-system/**`, tes baru `tests/p23-design-system.spec.ts`, dokumen DEV/QA.
- **Pengecualian `masuk/akses.tsx` (keputusan PM 8 Des):** boleh menambah **satu** pengecualian rute di `areaHalaman` untuk `/head-office/design-system/` (khusus Owner), mengikuti pola `/head-office/pengguna/` yang ada. Jangan mengubah bagian lain berkas itu (P21k mengubah alur keluar di bagian bawah). Halaman memakai kerangka aplikasi biasa (`WorkspaceShell`); tidak perlu tampilan tanpa lonceng.
- **Jangan ubah** (sedang diubah P21k di C#3): `head-office/data-karyawan/detail.tsx`, bagian lain `masuk/akses.tsx`, `scripts/lokal/**`, `tests/akses.spec.ts`, `tests/p15a-hrd.spec.ts`, `supabase/**`. Juga jangan ubah menu samping (`workspace-shell.tsx`, `workspaces.ts`).

## Aturan UI tetap 2
Contoh daftar memakai tabel bersama; pagination hanya lewat komponen `Pagination`; tanpa pesan sukses ganda.

## Selesai bila
- Tes browser: Owner bisa membuka halaman, peran lain melihat "bukan untuk peranmu"; jumlah label status di halaman = jumlah kunci peta status; semua kunci `ikonAksi` tampil; `Pagination` tidak tampil untuk ≤ 25 baris dan tampil untuk > 25; isi halaman tidak memanggil Supabase (panggilan kerangka aplikasi seperti akses dan lonceng dikecualikan).
- Tangkapan 1280 px dan 360 px, terang dan gelap, tiap bagian, berdampingan dengan halaman HTML hub yang sesuai, di `QA-P23.md`.
- `docs/modul/platform/DEV-P23.md` dan `QA-P23.md`. Tes terkait lulus. Commit dan push `codex/p23`.
