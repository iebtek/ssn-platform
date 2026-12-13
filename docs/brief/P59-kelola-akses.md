# P59 · Kelola akses, M6 (cabang `codex/p59`)

**Tujuan:** Owner bisa melihat siapa memegang akses apa, kapan terakhir masuk, dan siapa yang mengubahnya, sehingga akses yang salah atau sisa karyawan keluar cepat ketahuan tanpa membuka Supabase.

Baca: `docs/brief/P46-P60-aturan-bersama.md`, `docs/modul/hrd/PRD-M0-M1.md`, `peta-migrasi.md` (M6, K11, K13). Mockup: `pengguna`, `ubahperan` (didefinisikan di berkas mockup tetapi **tidak ditampilkan** di v15; keterangan grup M6: "Menu Pengguna sudah digabung ke Data Karyawan"), jadi dipakai sebagai acuan isi, bukan tata letak.

## Sudah ada (jangan dibuat ulang)
- `head-office/pengguna/page.tsx` mengalihkan ke Data Karyawan; `pengguna/kelola.tsx` (Undang pengelola, Ganti peran, Cabut, Aktifkan) dipakai di `head-office/data-karyawan/page.tsx`, baris "Akun pengelola" hanya untuk Owner.
- Resign menutup akses (`20261209001500_hrd_resign_akses_satu_pintu.sql`); Owner terakhir tidak bisa dicabut.
- `public.undangan`: satu alamat = satu peran (`alamat` unik); workspace mengikuti peran.

## Butir (satu commit per butir)
1. **Riwayat perubahan akses**: tabel audit (siapa, kapan, alamat disamarkan, tindakan: diundang, ganti peran lama → baru, dicabut, diaktifkan, resign, aktif kembali) yang diisi server untuk **semua** jalur ubah undangan/peran (termasuk `hrd_ganti_peran_karyawan` dan resign), tidak bisa diubah atau dihapus lewat API. RLS: Owner baca semua; HRD baca baris Crew saja.
2. **Terakhir masuk**: waktu masuk terakhir per akun dibaca server (RPC security definer, hanya Owner, dan HRD untuk Crew); tanpa menyimpan alamat IP. Tampil sebagai kolom "Terakhir masuk" di Data Karyawan (bisa disembunyikan lewat Kolom) dan di dialog akses.
3. **Dialog akses** (isi `ubahperan`): dari menu ⋯ baris akun: Peran, Workspace (hanya tampil, turunan peran), bagian **Riwayat** (perubahan + masuk terakhir, terbaru di atas), Cabut akses memakai pola tombol Void/Hapus CK. Alamat Google disamarkan seperti sekarang (`samarkanGmail`).
4. **Filter** di bilah filter Data Karyawan: tambah Peran (filter Jenis, Akun, Status yang ada tetap). Teks kotak cari tidak diubah (117).

**Keputusan Owner 11 Des (119):** satu akun = satu peran, tidak ada peran ganda atau akses lebih dari satu workspace per orang. Bila seseorang butuh akses lebih luas, perannya dinaikkan (mis. menjadi Manager). `public.undangan` dan `peran_saya()` tidak diubah; keterangan `ubahperan` soal "lebih dari satu workspace" tidak berlaku.

**Hak baca riwayat (120 A):** Owner melihat semua baris; HRD hanya baris akun Crew.

## Bergantung
Tidak ada (gelombang 1). Sentuh `data-karyawan/page.tsx` seminimal mungkin; paket M4–M5 lain tidak mengubah berkas itu.

## Wilayah berkas
`apps/web/app/head-office/{pengguna,data-karyawan}/**` (hanya bagian akun), `packages/domain/src/peran.ts` bila perlu label tindakan, migrasi rentang P59, tipe database, tes SQL + Playwright.

## Selesai bila
- Tes SQL: setiap jalur ubah akses menulis satu baris riwayat; Manager, Finance, Crew tidak bisa membaca riwayat; HRD tidak melihat riwayat akun pengelola; riwayat tidak bisa di-update/delete.
- Tes Playwright 360/1280 px Owner dan HRD; `tests/keseragaman-daftar.spec.ts` lulus.
- `docs/modul/hrd/DEV-P59.md`, `QA-P59.md`.

## Cara uji Owner
Staging sebagai Owner: Data Karyawan → undang akun tes sebagai Inventory → ganti ke Purchasing → cabut. Buka dialog akses akun itu: tiga baris riwayat dengan peran Owner dan jamnya. Masuk sekali dengan akun Crew tes, lalu cek kolom Terakhir masuk berubah. Ulangi di HP.

## Mockup

Layar `pengguna` dan `ubahperan` didefinisikan di berkas sumber, tetapi tidak ditampilkan di v15 karena menu Pengguna sudah digabung ke Data Karyawan. Pakai definisi itu sebagai acuan isi saja. Keputusan Owner tetap berlaku, yaitu satu akun memiliki satu peran dan satu workspace.

[File sumber HTML](../modul/hrd/referensi-mockup/mockup-hrd-v4-m4.html) — GitHub menampilkan kode sumbernya.
