# P105 · Riwayat absen kartu ringkas seperti rekap, nama Freelance tanpa syarat 2 kata, bukti Jadwal Crew 2+ outlet (cabang `codex/p105`)

**Tujuan:** kartu Riwayat absen Crew seragam dengan kartu rekap yang sudah dipakai di menu lain, nama Freelance satu kata tidak ditolak lagi, dan pindah outlet di Jadwal Crew terbukti bekerja.

**Keputusan Owner yang dipakai (16 Des 2026):** jawaban 1 A–6 A pada grill gelombang 2 (kartu Riwayat absen mengikuti kartu rekap **tanpa angka Lembur**, 6 A; validasi nama Freelance "2 kata atau lebih" dihapus; Jadwal Crew 2+ outlet diuji dengan data sintetis dan **tidak perlu mockup**, 2 B). Pemilih "Berlaku untuk" dan segmen Pulang cepat Sakit/Izin **bukan** bagian tugas ini (masuk audit P100). Lock: balasan Owner `LOCK P105`.

## Butir (urut, satu commit per butir)

### 1. Kartu Riwayat absen seperti kartu rekap

- Halaman `apps/web/app/outlet/riwayat-absen/page.tsx` memakai `KartuRingkasHariIni` dengan unsur buatan sendiri (ikon `Timer`, angka lembur dihitung di baris ~44 dan ~85–92). Ganti dengan komponen yang dipakai kartu rekap: `apps/web/app/central-kitchen/_bersama/kartu-ringkas-kehadiran.tsx` (`KartuRingkasKehadiran`, pemakai contoh: `head-office/rekap-absen/rincian/layar.tsx`). Ikuti `docs/panduan/desain-kartu-ringkasan.md` dan contoh visualnya.
- Isi kartu: ringkasan kehadiran seperti di rekap (hadir, telat, dan seterusnya sesuai komponen itu) **tanpa angka Lembur**. Status "Lembur" pada **baris tabel** tetap seperti sekarang (itu fakta per hari, bukan angka kartu).
- Pilihan bulan tetap `PilihBulan`; keadaan Kantor Pusat dan akun belum tertaut dari P97 (`IsiTabelKosong`) tidak berubah.
- Bila `KartuRingkasKehadiran` butuh prop atau data yang belum ada di Riwayat absen, tambahkan di sisi Riwayat absen; **jangan mengubah komponen bersama** tanpa bertanya ke Orchestrator (komponen itu dipakai rekap HRD).

### 2. Nama Freelance tanpa syarat 2 kata

- Syarat "2 kata atau lebih" ada di **tiga** fungsi server yang berlaku: `20261214005100_hrd_registri_freelance.sql` baris ~34, `20261214005105_hrd_freelance_rekening_ewallet.sql` baris ~31, `20261214005107_hrd_freelance_simpan_nomor_dompet.sql` baris ~17 (pesan "Isi nama lengkap freelance (2 kata atau lebih, maksimal 40 karakter)."). Baca versi terbaru tiap fungsi di `origin/main` dan ganti semuanya lewat **satu migrasi baru** (`create or replace`, grant dan `search_path` tetap sama).
- Aturan baru: nama diisi, huruf (boleh titik, apostrof, strip), **satu kata diterima**, maksimal 40 karakter, tetap unik tanpa membedakan huruf besar/kecil (indeks `freelance_nama_unik`). Pesan galat disesuaikan ("Isi nama freelance (huruf saja, maksimal 40 karakter)."); sumber pesan dan pembersihan spasi tidak berubah.
- Cari dan perbarui validasi atau teks yang sama di sisi klien dan domain (`apps/web/app/outlet/freelance/`, `packages/domain/`, tes, PRD `docs/modul/hrd/`, Design hub). **Sebelum menghapus, cari pemakai** syarat itu (nama Freelance dipakai di daftar siap bayar, Wallet `atas_nama`, rekap): pastikan nama satu kata tidak merusak tampilan atau pencocokan nama; tulis daftarnya di `DEV-P105.md`.
- Tes SQL: satu kata diterima; kosong, lebih dari 40 karakter, angka, dan nama kembar ditolak. Tes Playwright: formulir Freelance menerima satu kata.

### 3. Bukti Jadwal Crew dengan 2+ outlet

- `apps/web/app/outlet/jadwal/page.tsx` sudah menyiapkan `outlet_lain` (baris ~32 dan ~46) dengan tab per outlet. Buktikan dengan tes Playwright yang memakai data sintetis (Crew dengan jadwal di dua outlet): tab Outlet tampil, pindah tab menampilkan jadwal outlet lain, jam dan status tidak tertukar, di laptop 1280 dan HP 360, dan satu outlet tidak menampilkan tab.
- **Perbaiki hanya bila tes menemukan cacat** (tulis cacatnya di DEV/QA dan perbaiki di commit terpisah). Tidak ada perubahan tampilan lain; tidak ada mockup.

## Wilayah berkas

`apps/web/app/outlet/riwayat-absen/`, `apps/web/app/outlet/freelance/`, `apps/web/app/outlet/jadwal/page.tsx` (hanya bila tes menemukan cacat), `supabase/migrations/` (satu migrasi nama Freelance), `supabase/tests/`, `packages/domain/` (hanya validasi nama), tes Playwright, `docs/panduan/design-system/` bila komponen berubah, dokumen PRD yang menyebut "2 kata".

## Di luar lingkup

Beranda Crew, menu Absen, Libur, konfirmasi pengumuman (tugas P104); pemilih "Berlaku untuk" dan segmen Sakit/Izin (audit P100); komponen kartu rekap bersama (jangan diubah); aturan gaji; Production, Staging dan data.

## Dependensi

Tidak ada. Berkas yang disentuh tidak beririsan dengan P104. Migrasi: pakai nomor sesudah migrasi terakhir di `origin/main` saat mulai dan cek lagi sebelum push (P98 dan P104 juga membawa migrasi).

## Aturan UI dan Design hub

- Kartu ringkasan mengikuti `docs/panduan/desain-kartu-ringkasan.md`; daftar memakai `TabelCK`, HP melebar ke samping, pagination hanya bila baris melebihi ukuran halaman terkecil, satu hasil aksi satu pesan. Bukti laptop 1280×720 dan HP 360 (terang dan gelap), data sintetis pada ambang (25/26/117 baris) untuk Riwayat absen. Render tangkapan HP dengan emulasi layar (viewport 360).
- Perbarui `docs/panduan/design-system/` di tugas yang sama bila ada komponen atau aturan yang berubah (mis. kartu Riwayat absen).
- Tes yang gagal sebelum perubahan dan lulus sesudahnya: Riwayat absen memakai kartu rekap tanpa Lembur; nama satu kata diterima (SQL dan Playwright).

## Cara uji Owner

1. Masuk sebagai Crew: Absensi > Riwayat absen. Kartu ringkasan sama bentuknya dengan kartu di Rekap absen, tanpa angka Lembur; tabel dan pilihan bulan tetap.
2. Daftarkan Freelance dengan nama satu kata: diterima. Nama kosong atau nama kembar tetap ditolak dengan pesan jelas.
3. Crew yang terjadwal di dua outlet: Jadwal menampilkan tab dua outlet dan pindah tab menampilkan jadwal yang benar (data uji Staging bila ada; bila tidak ada, bukti ada di QA-P105).
4. Cek di laptop dan HP.

## Selesai bila

Tiga butir berjalan; migrasi berurutan dan lulus tes SQL; `DEV-P105.md` dan `QA-P105.md` terisi (daftar pemakai syarat 2 kata, bukti per layar, tes gagal-lalu-lulus, hal yang belum terbukti); CI cabang hijau; laporan memuat commit per butir.
