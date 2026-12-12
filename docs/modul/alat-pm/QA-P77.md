# QA P77 · Enam agent

| Butir | Hasil | Bukti |
| --- | --- | --- |
| 1 · Daftar agent dari data | Lulus | Tes Python menerima C#5, C#6, dan C#7 dari data fiktif, menolak C#4 saat absen dengan pesan berisi daftar aktual, serta memeriksa worktree bawaan dan berkas laporan. Panel web menampilkan C#7 beserta progresnya saat terdaftar. |
| 2 · Jalur lokal | Lulus | Dua tes Node memeriksa port API, pratinjau dan Playwright yang tepat serta port paket layanan tanpa bentrok antara jalur lokal, CI dan bawaan. Pemeriksaan terhadap 14 pola memastikan localhost 60701/60801 diterima dan alamat serta port di luar daftar tetap ditolak. |
| 3 · Panel web | Lulus | Tiga tes Playwright Chrome memeriksa 6 kartu, 3/2/1 kolom, C#5 dan C#6 Siaga, judul pendek dan panjang, serta kartu bertag dan tanpa tag. Pengukuran posisi batang serta angka persen menunjukkan selisih 0 px untuk kartu sebaris. Kartu tanpa progres tetap mendapat ruang dan halaman muat sesuai lebar. |
| 4 · Pembersihan cache | Lulus | Enam tes dengan direktori sementara. Pelepasan menyimpan status Siaga, mencetak ukuran, dan hanya menghapus dua direktori cache. Tes meliputi symlink cache, symlink induk, worktree di luar batas, sesi aktif, agent belum Siaga, satu baris peringatan saat gagal, dan perintah yang aman diulang. |
| 5 · Panel terminal | Lulus | Tes memeriksa 3/2/1 kolom pada lebar 188, 100, dan 24 karakter, lebar setiap baris, C#7 pada baris tambahan, dan tidak adanya label nama chat. |
| 6 · Aturan agent | Lulus tinjauan | `AGENTS.md` mencatat alokasi C#1–C#6, rujukan jalur 1–6, serta nama berkas progres dan laporan berdasarkan nomor agent. |

## Pemeriksaan tambahan

- Suite Python alat PM 139 lulus. Tes panel web yang sudah ada 4 lulus pada Chrome, Chromium, dan WebKit.
- `pnpm typecheck`, `pnpm lint`, `pnpm test`, dan `pnpm build` lulus. Tes paket 400 lulus dan 2 terlewati. Lint mengeluarkan dua peringatan pada mockup HRD yang sudah ada.
- Pengisi data lama `pnpm jalur seed` ditolak aturan akses pembelian pada jalur 4. Tes Chromium 360 pada jalur 4 memakai data yang disiapkan sendiri oleh tes. Hasilnya 53 lulus dan 1 terlewati, yaitu kasus pembacaan ulang nota tanpa mode Contoh. Supabase lokal jalur 4 sudah dihentikan.

## Tangkapan Chrome mode contoh

[1280 px](qa-screenshot/p77/panel-1280.png) · [900 px](qa-screenshot/p77/panel-900.png) · [360 px](qa-screenshot/p77/panel-360.png)

## Belum diuji

Pemasangan di panel PM dan pelepasan agent sungguhan, ukuran ruang disk yang benar-benar kembali, serta Supabase nyata di jalur 5–6. Jalur 5–6 diperiksa lewat tes alokasi port dan pola pembatas tes. Tangkapan menggunakan tema panel yang sudah ada.
