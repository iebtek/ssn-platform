# DEV P14u — Maskot dan logo bersih

Maskot 192×192 di `apps/web/public/brand/maskot.png` disalin dari gambar bersih acuan PM. Favicon dan sidebar laptop yang diciutkan memakai berkas tersebut. Masuk dan sidebar terbuka memakai `referensi-maskot/logo-bersih.png` pada ukuran tampil asal. Berkas logo 920×470 tetap transparan.

Keputusan Owner 5 Desember membatalkan label Management. Teks aplikasi, pesan server, dan ekspektasi tes terkait kembali mengikuti `origin/main`. Migrasi `20261204000200_ck_label_management.sql` dihapus sebelum diterapkan ke Staging atau Prod. Tes P14u memeriksa maskot dan logo. Tangkapan Pengguna khusus label dihapus.
