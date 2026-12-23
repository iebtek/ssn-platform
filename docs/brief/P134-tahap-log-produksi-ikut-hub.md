# P134 · CK-4 · Tahap Log Produksi mengikuti Hub (cabang `codex/p134`)

**Tujuan:** posisi produksi langsung terbaca di detail Log Produksi, tidak seperti tiga status sekaligus.

Status: **LOCK CK-4 oleh Owner 24 Des 2026** (keputusan 152 A dan 161 A), sampai Staging. Tanpa Production.

## Cara uji Owner (Staging)
1. Buka Log Produksi yang baru dimasak, sedang dipacking, dan sudah selesai. Tahap yang berjalan merah, yang sudah lewat hijau bercentang, yang belum abu-abu.
2. Buka Sub Produk: tahap tengah tertulis "Tanpa packing" bergaris putus.
3. Buka Log yang di-Void: rantai berakhir di "Void" bersilang merah.
4. Ulangi di HP: tetap satu baris.

## Bacaan (cukup ini)
- Acuan: `docs/panduan/design-system/langkah-proses.html`, bagian 3, 4, 6, dan 7.
- Kode: `apps/web/app/central-kitchen/log-produksi/form-log.tsx` (daftar "Tahap Log Produksi", `tahapAktif`, `subProduk`, `log.alasanVoid`) dan `lencana.tsx`.
- Tes: `tests/p8b-produksi.spec.ts` (fungsi `tahap`).

## Hasil diminta
1. Komponen status dokumen satu baris sesuai Hub, bisa dipakai modul lain, tidak bisa diklik. Letakkan di `_bersama`.
2. Pakai di detail Log Produksi: belum dicatat, dimasak, dipacking, selesai, Sub Produk, dan Void. Dokumen yang sudah selesai menampilkan ketiga tahap bercentang.
3. Tahap yang sudah dilewati sebelum Void diambil dari data log. Bila datanya tidak cukup untuk mengetahuinya, jangan menebak: tampilkan yang pasti dan laporkan.
4. `aria-current="step"` pada tahap sekarang; status juga terbaca pembaca layar, bukan dari warna saja.
5. Hub bagian 4 dan 7: perbarui status penerapan Log Produksi.

## Batas
- Tidak mengubah alur produksi, stok, hak akses, database, cetakan, label status di samping judul, daftar Log, atau Layar produksi.
- `LencanaLog` tetap dipakai di tempat lain. Hapus hanya bagian yang terbukti tidak punya pemakai.
- Token dan komponen yang ada; tanpa warna atau radius baru.

## Tes
- Sesuaikan `tahap` di `p8b-produksi.spec.ts` ke bentuk baru tanpa melemahkan letak, jumlah tahap, dan `aria-current`; tambah Sub Produk dan Void.
- 360 px satu baris tanpa geser halaman, 1280 px, terang dan gelap, kontras teks minimal 4,5:1.

## Laporan
Berkas yang berubah, tes yang dijalankan, gambar 360 dan 1280, dan yang belum teruji.
