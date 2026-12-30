# QA P176-E · Stok Terbuang Outlet

| Kriteria | Hasil dan bukti |
| --- | --- |
| Draf tidak mengubah saldo | Lulus. pgTAP pemeriksaan 2–4 membuktikan saldo tetap dan tidak ada kartu baru. |
| Ajukan memeriksa saldo tanpa mengurangi stok | Lulus. pgTAP pemeriksaan 6–7 dan 18–20 membuktikan Ajukan minus ditolak atomik dan Draf tetap utuh. |
| Setujui mengurangi stok sekali pada tanggal dokumen | Lulus. pgTAP pemeriksaan 8–12 membuktikan saldo berkurang 10, tanggal kartu memakai tanggal dokumen, dan retry tidak menggandakan kartu. |
| Tolak menyimpan alasan dan riwayat | Lulus. pgTAP pemeriksaan 13–15. |
| Revisi Ditolak tidak dapat dihapus | Lulus. pgTAP pemeriksaan 16–17. |
| Saldo berubah setelah Ajukan diperiksa ulang saat Setujui | Lulus. pgTAP pemeriksaan 21–24. Gerakan sintetis setelah Ajukan membuat Setujui ditolak dan status tetap Menunggu persetujuan. |
| Finance hanya baca/cetak sesuai status | Lulus. pgTAP pemeriksaan 25–28. Finance ditolak menulis dan memutuskan. Cetak Menunggu ditolak, cetak Disetujui lulus. |
| Void beralasan, berjejak, dan membalik saldo | Lulus. pgTAP pemeriksaan 29–32. Saldo kembali, kartu `Void Terbuang` tercatat, dan cetak Void ditolak. |
| Crew tidak dapat Void | Ditambahkan. Migrasi dan pgTAP memanggil RPC langsung sebagai Crew dengan karyawan sintetis dan mengharapkan `42501`, status Disetujui tetap. Belum dijalankan lokal pada giliran ini karena Supabase jalur C3 dimatikan. |
| Detail galat per bahan tetap menunjuk baris | Ditambahkan. Helper `rincianGalatBaris`, pesan pada baris, dan browser spec sintetis membuktikan nilai jumlah tetap ada. Spec baru belum dijalankan karena runner memerlukan Supabase lokal. |
| Satu foto wajib tiap barang | Ditambahkan. Bucket privat, policy, kolom `foto_path`, validasi RPC, upload UI, signed URL, dan pgTAP tanpa/dengan foto sudah ditulis. pgTAP dan upload browser belum dijalankan lokal pada giliran ini. |
| Hak menu Outlet | Lulus. `apps/web/app/gaya/workspaces.test.mjs` lulus 41 tes dan menu Stok Terbuang mengikuti grup Stok. |
| Daftar, detail, keputusan, dan layout HP | Lulus. Playwright P176-E lulus 1/1 pada Chromium 360. Tabel memakai komponen bersama, Status berada sebelum Aksi, dan lebar dokumen tidak melewati 360 px. |
| Layout laptop | Lulus. Playwright P176-E lulus 1/1 pada Chromium 1280. Bukti daftar dan detail tersimpan. |
| WebKit HP | Lulus. Playwright P176-E lulus 1/1 pada WebKit 360. |

## Hasil pengujian

- Pemeriksaan `apps/web npm run typecheck` lulus. Perintah root `pnpm typecheck` tidak dapat dijalankan karena binary `pnpm` tidak tersedia di lingkungan ini.
- `npm run lint -- --quiet` lulus tanpa galat. Lint penuh hanya memberi 3 warning lama di berkas referensi dokumentasi.
- `pnpm test` lulus. Paket DB 2/2, Web 10/10, Domain 440 lulus dengan 2 skip yang sudah ada, dan tes Node tambahan 86/86 lulus.
- Suite pgTAP jalur 3 lulus **123 berkas, 4.987 tes** termasuk `p176e_stok_terbuang_outlet.test.sql` dengan 32 assertion.
- Build web lulus dengan TypeScript dan 88 rute pada `next build --webpack`. Build default Turbopack berhenti tanpa keluaran setelah lebih dari dua menit, lalu dihentikan.
- Spec P176-E terdaftar 6 kombinasi tes melalui Playwright `--list`. Eksekusi Chromium/WebKit belum dapat dijalankan karena `supabase status` pada jalur C3 gagal saat Supabase lokal sudah dimatikan.

## Tangkapan layar

- [Daftar 360 terang](qa-screenshot/P176-E/daftar-360-terang.png) · [Daftar 1280 terang](qa-screenshot/P176-E/daftar-1280-terang.png)
- [Detail 360 terang](qa-screenshot/P176-E/detail-360-terang.png) · [Detail 1280 terang](qa-screenshot/P176-E/detail-1280-terang.png)

## Belum terbukti

Dua koneksi aktif yang bersamaan pada dokumen yang sama belum diuji sebagai proses terpisah. Koreksi kedua belum terbukti lewat pgTAP CI atau browser. Login Google sungguhan, iPhone asli, printer fisik, CI, Staging, dan integrasi P176-F/G belum diuji. Data uji browser yang baru ditambahkan memakai respons RPC sintetis.

## Tindak lanjut CI SHA 814ccd52

- Diagnosis dari run `52675505737` membedakan akar migrasi/permission dari fixture. Policy storage Outlet membaca tabel privat secara langsung, sehingga upload 400 dan `FOTO_TERBUANG_WAJIB` gagal. Kegagalan status Menunggu merupakan akibat alur yang tidak berhasil mengunggah foto.
- Koreksi policy sudah dibuat. Belum terbukti ulang lewat pgTAP CI dan WebKit karena Supabase lokal jalur C3 tidak boleh dinyalakan. Tidak ada perubahan bisnis atau UI pada tindak lanjut ini.
