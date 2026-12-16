# P108 · Pastikan tes lokal murni masuk jalur standar

**Tujuan:** mencegah regresi lolos hanya karena tes yang sudah ada tidak dipanggil oleh perintah standar. Satu paket teknis kecil di `codex/p108`, dasar aplikasi `bbb6c211`. Tidak mengubah perilaku produk.

## Lingkup dan bukti awal

1. `package.json` akar: `pnpm test` menjalankan `turbo run test` untuk paket. `apps/web/package.json` dan `packages/db/package.json` menyebut berkas tertentu; suite domain punya cakupan sendiri. CI memanggil `pnpm test` saat pemeriksaan kode, ditambah beberapa perintah khusus. `scripts/ci/checks.py` memilih `*.spec.ts` untuk browser; pemuatan modul `node:test` oleh Playwright bukan bukti tes Node dijalankan dan bisa menggagalkan CI secara andal. Verifikasi pemanggilan tiap kandidat, termasuk pemanggilan tidak langsung dan penghitungan ganda. Berikut sembilan berkas yang lulus bersama (41 tes, tanpa skip) saat dipanggil langsung dengan `node --test` di salinan lokal:
   - `apps/web/app/gaya/workspaces.test.mjs`
   - `scripts/lokal/image-edge.test.mjs`, `scripts/lokal/port.test.mjs`
   - `supabase/functions/logistik-retensi/retensi.test.ts`, `supabase/functions/nota-baca/baca-claude.test.mjs`
   - `tests/p13c-harian.test.mjs`, `tests/p13e-segmen.test.mjs`, `tests/p36-tabel-status-pilihan.test.mjs`, `tests/p8b-aturan.test.mjs`.
2. Hanya untuk yang terbukti murni, aman tanpa koneksi, layanan, data atau konfigurasi pribadi dan belum dipanggil dengan benar: tambahkan ke `pnpm test` yang sudah digunakan CI. Utamakan satu perintah eksplisit di `package.json` akar sesudah jalur Turbo yang tetap wajib lulus. Jangan pakai pola luas yang ikut menjalankan tes lain, jangan mengandalkan cache yang tidak mencakup sumber lintas paket. Pertahankan kegagalan dari kedua jalur dan semua perintah lama. Jika ada kandidat sudah teruji atau perlu layanan, jangan jalankan dua kali atau perluas izin; laporkan alasannya per berkas. Tidak mengubah workflow, trigger, filter Playwright, konfigurasi akun, dependensi atau lockfile. Bila solusi butuh perubahan lain, berhenti pada bagian itu dan laporkan.
3. Hanya jika terbukti aman, hapus satu impor default `React` tak terpakai di `apps/web/app/gaya/b/area-graph.tsx:13` (TS6133, `react-jsx`). Jangan ubah JSX, tampilan, data atau logika. Tidak ada refactor lain. Satu commit per butir fungsional, push cabang saja setelah pemeriksaan. Periksa metadata publik eksplisit penulis dan pembuat commit sebelum commit dan metadata aktual sebelum push, jangan cetak nilainya.

## Verifikasi wajib

- Buktikan jalur sebelum/sesudah dengan Node 26 dan perintah standar. Dalam salinan lokal terisolasi saja, buktikan satu kegagalan terkendali pada kandidat sebelumnya terlewat dan sesudahnya menjadikan perintah standar gagal; pulihkan dan pastikan tes asli lulus. Jangan commit perubahan simulasi atau mengubah tes lama. Tunjukkan jumlah tes per berkas, hasil dingin dan cache hangat tanpa eksekusi tambahan ganda dalam jalur unit. Dilarang menurunkan ambang, melemahkan atau menyembunyikan kegagalan. Pisahkan tes unit dari browser, suite coverage yang tumpang tindih dan tes database.
- `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build` serta periksa ulang web dengan `tsc -p tsconfig.json --noUnusedLocals --noUnusedParameters` dari `apps/web`. Dasar: 3 peringatan lama pada JS referensi di docs, 435 tes domain lulus dan 2 dilewati, cakupan baris domain 90,26%, web 10 dan db 2 lulus. Jangan mengubah dua placeholder stok di `packages/domain/fixtures/stock.json:156–157`, aturan stok, SQL, peran atau akses. Jika menyentuh impor web, verifikasi jalur contoh terkait sesuai AGENTS, tanpa perubahan visual. Catat batas pemeriksaan bila tidak tersedia.
- Hanya berkas implementasi di atas dan `docs/modul/alat-pm/DEV-P108.md`, `docs/modul/alat-pm/QA-P108.md` untuk bukti, hasil dan sisa tindak lanjut. Jangan mencatat data pribadi, kontak, konfigurasi sensitif atau jalur lokal privat. Tidak menyentuh data Staging/Prod, tidak menggabungkan sendiri. Jangan menjalankan tes integrasi eksternal.

## Cara uji Owner

Tidak ada alur aplikasi baru atau aksi manual wajib untuk perubahan jalur tes. Orchestrator memeriksa bukti gagal/lulus, diff, hasil CI dan tinjauan independen bila menyentuh aplikasi. Uji perangkat dan izin produksi tetap terpisah.
