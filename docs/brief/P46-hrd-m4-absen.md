# P46 · M4 Absen masuk, pulang, dan absenkan teman (cabang `codex/p46`)

**Tujuan:** Crew dapat mencatat kehadiran dari HP sendiri, termasuk membantu teman satu Outlet, dengan bukti yang bisa diperiksa HRD.

Baca: `docs/brief/P46-P60-aturan-bersama.md`, antrean paket 1, mockup M4 final, keputusan review M4, `peta-migrasi.md` K12/K20, mockup M0–M3 `pulangtahan`, `SN-Sistem/src/attendance/Absensi.js`, serta CheckPoint di `apps/web/app/head-office/checkpoint/`.

## Butir (satu commit per butir)
1. **Domain + tes:** alur masuk → pulang, otorisasi pelaku/subjek, kewajiban selfie, alasan GPS gagal/luar radius dan pulang cepat Sakit/Izin. Uji tepat di radius 100 m, 30 menit dan CK 0 menit (ronde 1 no. 3, ronde 4 no. 6, 42–43). Simpan kejadian mentah agar P47 menghitung jam dan status.
2. **Database + RLS + RPC:** kaitkan `hrd.karyawan` dan `hrd.outlet`; rekam pelaku, subjek, Outlet kerja, tanggal, jam server, lokasi/penanda, alasan dan referensi foto privat per kejadian. Cegah kirim ganda dan pulang tanpa masuk, termasuk pada kirim ulang serentak. Pakai titik P43 dari `hrd.titik_logistik` sesuai cakupan yang sah; cek di server. Buat tabel jam kerja efektif per Outlet + nilai awal (ronde 4 no. 6, 76): 09.45–21.45, Kaliombo 10.15–22.15, CK 07.00–15.00; telat 5 menit, pulang cepat 30 menit (CK 0); lembur Outlet Rp10.000/hari, CK Rp6.500/jam per menit. Sepakati kontrak baca/ubah dengan P50 sebelum keduanya menyentuh integrasi.
3. **`absen`, `absen-pulang`, `absen-offline`** (ronde 1 no. 2–3, 58): kartu jam kerja, satu tombol masuk yang berubah jadi pulang, pintasan Absenkan teman/Freelance. Pulang tertahan sampai pengumuman wajib pelaku dikonfirmasi, juga lewat RPC. Banner sinyal hanya saat offline; simpan antrean lokal, kirim kembali otomatis saat online, tampilkan tertunda hingga server mengakui. Keputusan 123: kiriman offline memakai jam HP saat tombol ditekan, maksimal 3 hari (lewat itu ditolak, HRD mengisi manual), ditandai "offline" agar HRD bisa memeriksa; jam terkirim di server ikut disimpan, jam HP di depan jam server dipangkas ke jam server. Absen online tetap memakai jam server.
4. **`absen-kamera`, `absen-foto`, `absen-izin`** (ronde 3 no. 1): kamera depan layar penuh, panduan wajah, label jenis absen, potret/X; GPS berjalan di latar. Foto diam dengan Ambil ulang atau Pakai foto. Jika izin kamera ditolak, beri langkah Chrome Android/Safari iPhone dan Coba lagi; selfie tetap wajib.
5. **`absen1`, `pulang1`, `absen2`, `pulang2`** (ronde 1 no. 3, ronde 3 no. 1, ronde 8): Ringkasan memuat identitas, Outlet, jam server, lokasi; foto dan ringkasan dua kolom laptop, satu kolom HP. Alasan tampil di bawah ringkasan sesuai kondisi, termasuk GPS gagal/luar radius serta pilih Sakit/Izin + alasan untuk pulang cepat. Hasil pulang menampilkan satu konfirmasi dan durasi aktual.
6. **`teman1`, `teman2`** (58, 68, 82): hanya teman satu Outlet yang belum masuk atau belum pulang, ikon clock in/out tanpa membuka jam masuk. Ambil selfie orang yang diabsenkan, label identitas subjek, alasan wakil wajib; simpan penanda pelaku untuk pemeriksaan HRD. Buat stepper bersama gaya Periode gaji (penuh, hijau selesai, merah aktif, tegak di HP) dan masukkan ke hub.
7. **Navigasi:** tambah Absen di grup Absensi Team Outlet pada `apps/web/app/gaya/workspaces.ts` dan halaman asli. Isi grup dengan layar milik paket ini; koordinasikan penambahan anak menu P47/P49 di berkas yang sama.

## Bergantung
- M0–M2 untuk autentikasi, karyawan, pengumuman wajib; P43 untuk titik GPS. Pastikan cakupan CK dan cara menangani titik yang belum tersedia dengan PM, tanpa menyalin koordinat.
- P47 memiliki aturan jam penuh; P49 menyediakan versi jadwal, P50 mengelola jam kerja milik P46, P51 mengisi tujuan pintasan Freelance dan memakai ulang alur selfie. Hindari status, jadwal mingguan atau tautan fiktif sebelum paket tersedia.

## Wilayah berkas
`apps/web/app/outlet/absen/**`, komponen baru `_hrd/absensi/**` milik P46, `apps/web/app/gaya/workspaces.ts` hanya entri Absen, domain dan tes milik P46, migrasi rentang P46, tipe DB, hub dan DEV/QA P46.

## Selesai bila
- Crew dapat mengirim selfie sendiri dan teman yang sah; kiriman lintas Outlet, tanpa foto, pulang tanpa masuk, atau pulang dengan pengumuman wajib tertunda ditolak server. Ulang sinkron menghasilkan satu catatan.
- Alasan muncul hanya saat diperlukan. Daftar teman memakai tabel bersama, pagination bersyarat, satu pesan per aksi, dan tabel HP geser ke samping dengan kolom beku. Ikuti panduan kartu ringkasan.

## Cara uji Owner
Di HP, buka Team Outlet → Absensi → Absen. Coba tolak izin kamera lalu aktifkan, absen masuk, konfirmasi pengumuman wajib lalu pulang. Coba juga mode pesawat lalu nyalakan internet dan cek satu kiriman. Buka Absenkan teman dan cek kedua ikon aksi; ulangi buka Ringkasan di laptop untuk melihat dua kolom.

## Mockup

Tangkapan dari mockup desain asli dengan data contoh atau disamarkan. Klik gambar untuk memperbesar.

### Absen masuk — Team Outlet

[![Mockup Absen masuk — Team Outlet](../modul/hrd/referensi-mockup/p46/absen.png)](../modul/hrd/referensi-mockup/p46/absen.png)

### Pilih orang — Absenkan teman

[![Mockup Pilih orang — Absenkan teman](../modul/hrd/referensi-mockup/p46/teman1.png)](../modul/hrd/referensi-mockup/p46/teman1.png)

[File sumber HTML](../modul/hrd/referensi-mockup/mockup-hrd-v4-m4.html) — GitHub menampilkan kode sumbernya.
