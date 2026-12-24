# DEV P135 · Logo Snara Food di menu samping

Cabang `codex/p135`, agent C#2. Tanpa migrasi, tanpa paket baru.

## Yang berubah
- `apps/web/public/brand/logo-snara-food-panjang.png` dan `logo-snara-food-simbol.png`: salinan persis berkas yang disetujui.
- `apps/web/app/gaya/navigation.tsx` (`WorkspaceBrand`): Snara untuk Central Kitchen dan Crew berlokasi `"00"`. Selain itu Seblak Ngambek. Saat lokasi belum diketahui, ruang logo dikosongkan dengan ukuran yang sama.
- `apps/web/app/masuk/akses.tsx` dan `sesi.ts`: kerangka membaca `hrd_data_diri` sekali per akun, hanya saat halaman Crew dibuka, lalu menyimpannya di `lokasiKaryawan`. Halaman tidak menunggu data ini.
- `docs/panduan/design-system/index.html`: aturan logo, ukuran, dan berkas.
- `tests/p135-logo-snara.spec.ts` (baru) dan satu baris `tests/gaya.spec.ts` (Central Kitchen kini berlogo Snara).

Layar contoh yang ditiru: susunan `WorkspaceBrand` yang sudah ada (tinggi baris 64 px, simbol ciut 32 px).

## Perilaku yang perlu diketahui
## Koreksi 1 (tinjauan Orchestrator)
- Lokasi diminta menurut ruang yang benar-benar tampil (`areaHalaman(areas, pathname) ?? pertama`). Sebelumnya logo Crew kosong terus di halaman "Halaman ini bukan untuk peranmu" (`/central-kitchen/`, `/head-office/...`, `/gaya/`). Halaman Masuk, pendaftar, beranda `/`, dan 404 tidak meminta lokasi.
- Jawaban lokasi milik akun sebelumnya diabaikan bila akun sudah berganti.

## Perilaku yang perlu diketahui
- Beranda Crew sejak sebelumnya membaca `hrd_data_diri` sendiri tiap dibuka. P135 tidak mengubah itu; kerangka hanya menambah satu pembacaan per akun.
- Bila pembacaan gagal, logo Seblak Ngambek dipakai sampai halaman dimuat ulang.
- Bila permintaan menggantung, ruang logo tetap kosong sampai permintaan selesai.

## Sisa untuk PM
- SPK di aplikasi tetap berlogo Seblak (`apps/web/app/_hrd/salinan-spk.tsx:30`) sesuai batas brief. Teks Hub lama menyebut SPK Crew Central Kitchen menunggu P135; teksnya sudah disesuaikan dengan brief.
- `tests/gaya.spec.ts` gagal di database lokal jalur 2 karena data uji menumpuk: lonceng berisi lebih dari 99 belum dibaca, lencana menulis "99+" sedangkan label akses menulis angka penuh, dan axe menolaknya (`apps/web/app/_hrd/lonceng-pengumuman.tsx:105`). Bukan dari P135, tidak diubah.
