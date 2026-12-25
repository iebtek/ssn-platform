# DEV P151 · Monitor, stok minimum, dan jadwal opname satu kesatuan

Cabang `codex/p151`, dari `49752566`. Sampai Staging; Production tidak disentuh.

## Yang diubah
| Butir | Perubahan |
|---|---|
| 1. Formulir | `bahan-baku/form.tsx`, `jadwal.tsx`: Monitor mati menyembunyikan stok minimum dan frekuensi opname; saat simpan, nilai lama tetap dikirim |
| 2. Jadwal opname | Migrasi `20261225010000_p151_monitor_opname.sql`: `ck_opname_hari_ini` hanya memuat bahan dengan Monitor menyala |
| 3. Data lama (208 A) | Migrasi yang sama menyalakan Monitor bahan berjadwal, lalu menghitung ulang `status_stok` bahan itu |
| 4. Tampilan Min | Inventori Stok dan Beranda (`ck_beranda`) menampilkan "—" bila Monitor mati |
| 5. Bawaan | Tidak perlu ubah kode; impor dan bahan baru sudah bawaan mati, sekarang dijaga tes |

- Contoh yang ditiru untuk tata letak: kartu Persediaan mockup Outlet di `referensi-p144/`. Judul kartu tetap "Persediaan".
- Label "Min (…)" menjadi "Stok minimum (…)" mengikuti mockup.
- Migrasi menambal definisi fungsi yang sedang hidup, bukan menulis ulang. Menulis ulang sempat menghapus hak baca Finance (tertangkap tes `p14c_1`). Bila teks yang dicari tidak ada, migrasi berhenti dengan galat.

## Data lama di database lokal
- **2 bahan** dinyalakan Monitornya, dari 174 bahan data uji (menyala 32 → 34, sisa calon 0).
- Angka ini dari data uji. Jumlah di Staging belum diketahui.
- Bahan yang baru menyala bisa langsung muncul "Di bawah Min".

## Sisa untuk PM
- `apps/web/app/central-kitchen/rencana-produksi/form-rencana.tsx:251`: menulis "Menipis" untuk bahan yang kurang dibanding rencana, termasuk yang Monitornya mati. Ini bukan hitungan Min, jadi tidak diubah. Brief butir 4 menulis "tidak pernah Menipis". Pilihan: A biarkan (rekomendasi), B ganti label untuk bahan ber-Monitor mati.
- `pnpm jalur reset-jalur` memasang migrasi tetapi gagal di `supabase/seed-p3a.sql` ("Aksi pembelian ini hanya dapat dilakukan Owner, Manager, atau Purchasing"). Di luar brief, tidak disentuh.
- Migrasi Staging baru terpasang setelah masuk `main` (`.github/workflows/staging.yml`). Link pratinjau cabang belum memakai migrasi ini.
