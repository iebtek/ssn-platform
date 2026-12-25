# P158 · Tombol "Hapus pencarian dan filter" tidak mengecil (cabang `codex/p158`)

**Tujuan:** temuan uji Owner 25 Des (lanjutan BUG-78): di daftar Stok Opname/Stok Terbuang, saat pencarian tanpa hasil, tombol reset menjadi kotak kecil dan teksnya bertumpuk tiga baris. Hanya tampilan.

## Sebab (sudah dicek di kode)
`apps/web/app/central-kitchen/inventori-stok/tampilan.tsx` sekitar baris 186: kelas `md:[&_tbody_td:last-child_button]:size-7` (mode rapat) untuk tombol aksi baris ikut mengenai tombol di sel keadaan kosong (sel `colspan` juga `last-child`).

## Diminta
Aturan ukuran aksi tidak berlaku pada sel keadaan kosong. Cari aturan serupa di tabel lain yang membungkus `IsiTabelKosong` atau tombol ajakan di keadaan kosong, dan betulkan juga. Tombol aksi baris tetap seperti sekarang.

## Bukti
Tes browser 1280 dan 360: tombol reset satu baris (tingginya wajar, teks tidak terbungkus) dan berfungsi; tambah di `tests/p156-kosong.spec.ts`. Tangkapan sebelum/sesudah. typecheck, lint, build. DEV/QA-P158 di `docs/modul/central-kitchen/`. Push sekali.
