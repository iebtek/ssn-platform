# DEV P167 · Absen pulang saat outlet tutup

Cabang `codex/p167`. Brief `docs/brief/P167-absen-pulang-outlet-tutup.md`.

## Perubahan

- Menambah migrasi `20261227030100_p167_absen_pulang_outlet_tutup.sql`.
- Menambah penjaga akses khusus P167. Outlet `Tutup` hanya diterima untuk pencatatan jenis `pulang` ketika subjek memiliki kejadian `masuk` hari ini tanpa kejadian `pulang`.
- Mempertahankan `hrd.p97_pelaku_absen()` untuk Riwayat absen, Jadwal, dan Freelance. Hak akses layar lain tidak ikut melebar.
- `hrd_absen_hari()` mengembalikan `outlet_ditutup`. `hrd_catat_absen()` dan `hrd.p54_catat_absen_p46()` memakai penjaga P167.
- Pemeriksaan subjek tetap memakai syarat satu outlet, `Tampil di Web`, tanggal keluar, pengumuman wajib, jam kerja efektif, lokasi/radius, batas pulang cepat, selfie, rekap, dan kunci periode yang sudah berjalan.
- Setelah kunci subjek yang sama, pencatatan mengunci baris outlet dengan `FOR SHARE` sebelum memeriksa status outlet. Ini menjaga perlombaan dengan perubahan status outlet tetap berada di jalur transaksi pencatatan.
- Kebijakan unggah foto yang sudah ada tetap dipakai. Tes membuktikan Crew masih dapat memasukkan objek foto ke bucket `hrd-absensi` saat outlet Tutup.
- Kartu `Jam kerja hari ini` memakai `PesanInduk` yang sudah ada dan menampilkan pesan persis `Outlet sudah ditutup. Kamu masih bisa absen pulang untuk shift ini.` saat masuk tercatat dan pulang belum tercatat.
- Pola tampilan meniru kartu `KartuJamKerja` dan komponen pemberitahuan `PesanInduk` yang sudah dipakai layar Absen. Tidak ada komponen bersama atau aturan design system baru.

## Berkas yang berubah

- `supabase/migrations/20261227030100_p167_absen_pulang_outlet_tutup.sql`
- `supabase/tests/p167_absen_pulang_outlet_tutup.test.sql`
- `apps/web/app/_hrd/absensi/data.ts`
- `apps/web/app/_hrd/absensi/depan.tsx`
- `tests/p46-absen.spec.ts`
- `docs/modul/hrd/qa-screenshot/p167/`
- `docs/modul/hrd/DEV-P167.md`
- `docs/modul/hrd/QA-P167.md`

Tidak ada paket npm baru.

## Tes dan bukti

- pgTAP P167 lulus 12/12 pada Supabase lokal jalur 2. Tes mencakup pulang sendiri, Absenkan teman, unggah foto, masuk baru, shift tanpa masuk, outlet lain, tidak Tampil di Web, karyawan keluar, akses sesudah pulang, dan outlet Belum lengkap.
- Tes browser P167 lulus 1/1. Satu kasus membuat matriks terang/gelap pada lebar 360/1280, menampilkan pesan, mengambil selfie, mencatat pulang, memeriksa hasil sukses, lalu memanggil RPC masuk baru dan memastikan `AKSES_DITOLAK`.
- Tangkapan layar disimpan di `docs/modul/hrd/qa-screenshot/p167/`.

## Commit

- `abea6596` `fix(hrd): izinkan absen pulang saat outlet tutup`
- Commit kedua untuk layar, tes browser, dan laporan dibuat setelah pemeriksaan akhir.

## Sisa untuk PM

Tidak ada berkas pemakai komponen bersama yang tersisa dalam wilayah brief ini. Validasi perangkat HP asli dan login Google sungguhan tetap mengikuti batas QA di `QA-P167.md`.
