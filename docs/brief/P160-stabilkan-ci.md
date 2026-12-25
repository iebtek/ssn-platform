# P160 · Stabilkan CI (cabang `codex/p160`)

**Tujuan:** CI `main` beberapa kali merah bukan karena kode aplikasi, sehingga gabung dan peluncuran tertunda. Tugas teknis, tanpa perubahan perilaku aplikasi.

## Bacaan
- `.github/workflows/ci.yml`
- `apps/web/tests/p46-absen.spec.ts` (sekitar baris 529), tes `p91-rute-koreksi` dan `p11l`

## Diminta
1. `p46-absen.spec.ts:529` (P104, WebKit 360): gagal dua percobaan, `toBeEnabled` 5 detik (run 51806196402). Cari sebabnya dari log/trace, perbaiki di tes. Bila sebabnya ternyata di aplikasi, jangan ubah aplikasi: lapor.
2. Dua tes rapuh lain: `p91-rute-koreksi` (peran Owner, WebKit) dan `p11l`. Sama: sebab dulu, baru ubah.
3. Batas job WebKit 24 menit mepet: ukur durasi beberapa run terakhir, lalu rapikan pembagian atau batas.
4. Cache image rusak belum diganti otomatis (P157): bila gagal dimuat, unduh ulang dan ganti cache.

## Dilarang
Melewati, mematikan, atau melonggarkan pemeriksaan supaya hijau (skip, retry tambahan, hapus assertion). Mengubah `apps/web/app`, database, secret, atau layanan berbayar.

## Bukti
Tes yang diubah diulang 5 kali di WebKit 360 lokal; hasil ditulis. typecheck dan lint. DEV-P160 dan QA-P160 di `docs/modul/pondasi/`. Push sekali.
