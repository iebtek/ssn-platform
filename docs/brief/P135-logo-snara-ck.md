# P135 · Logo Snara Food untuk Central Kitchen dan Crew Central Kitchen (cabang `codex/p135`)

**Tujuan:** logo di menu samping sesuai usahanya: Snara Food untuk Central Kitchen dan Crew yang bekerja di sana, Seblak Ngambek untuk yang lain.

Status: **LOCK P135 oleh Owner 24 Des 2026** (163 A, 164 A, 166 A, 167 A), sampai Staging. Tanpa Production.

## Cara uji Owner (Staging)
1. Buka Central Kitchen: logo Snara Food, juga saat menu diciutkan. Ganti ke tema gelap: tidak ada kotak putih di belakang sendok garpu.
2. Buka Crew dengan akun karyawan Central Kitchen: logo Snara Food.
3. Buka Crew dengan akun karyawan outlet, lalu Head Office: tetap Seblak Ngambek.

## Mockup
Yang dipakai **A (125 x 42 px)**:

![Contoh logo di menu samping, terang dan gelap](../modul/ui/referensi-logo-snara/contoh-menu-samping.png)

Berkas logo yang disetujui, salin apa adanya ke `apps/web/public/brand/`: `docs/modul/ui/referensi-logo-snara/logo-snara-food-panjang.png` (620x208) dan `logo-snara-food-simbol.png` (158x158).

## Bacaan (cukup ini)
- `apps/web/app/gaya/navigation.tsx` (`WorkspaceBrand`) dan pemakainya `apps/web/app/_kerangka/workspace-shell.tsx`.
- `apps/web/app/outlet/akses-absensi.ts`: contoh membaca lokasi karyawan lewat `hrd_data_diri`. Kode lokasi Central Kitchen = `"00"`.
- `apps/web/app/masuk/akses.tsx` dan `sesi.ts` bila lokasi perlu ikut disimpan bersama akses.
- Tes: `tests/p14u-maskot-logo.spec.ts`, `tests/gaya.spec.ts`.

## Hasil diminta
1. Central Kitchen (semua peran): logo panjang 125 x 42 px, tinggi baris tetap 64 px supaya menu di bawahnya tidak bergeser. Ciut: simbol 32 x 32 px. Teks alternatif "Snara Food".
2. Crew: Snara Food bila lokasi karyawan yang login `"00"`; selain itu Seblak Ngambek. Akun tanpa data karyawan atau gagal dibaca: Seblak Ngambek.
3. Saat lokasi belum diketahui, jangan tampilkan logo yang salah lalu berganti. Sediakan ruangnya dulu. Membuka halaman tidak boleh menunggu data ini, dan jangan memanggil `hrd_data_diri` di tiap pindah halaman.
4. Head Office dan halaman Masuk tidak berubah.
5. Sudut membulat Snara sudah ada di berkasnya, jadi tanpa radius CSS. Aturan logo di Hub (`docs/panduan/design-system/index.html`) dilengkapi ukuran dan berkasnya.

## Batas
- Lembar cetak, struk, surat jalan, SPK, ikon tab browser, dan nama ruang kerja tidak berubah.
- Tanpa migrasi database. Bila ternyata perlu, berhenti dan tanya.

## Tes
- Central Kitchen, Crew lokasi `"00"`, Crew outlet, Crew tanpa data, Head Office, dan Masuk: logo benar, terbuka dan ciut, 360 dan 1280 px, terang dan gelap. Permintaan data yang lambat tidak memunculkan logo yang salah.
- `p14u` dan `gaya` tetap lulus; sesuaikan hanya bila layarnya memang berpindah ke Snara.

## Laporan
Berkas yang berubah, tes yang dijalankan, gambar per keadaan, dan yang belum teruji.
