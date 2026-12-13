# P48 · M4 Dashboard HRD, Periksa foto, dan Rekap absen (cabang `codex/p48`)

**Tujuan:** HRD bisa menemukan kehadiran yang bermasalah, memeriksa bukti, dan memastikan hanya catatan sah yang masuk penggajian.

Baca: `docs/brief/P46-P60-aturan-bersama.md`, antrean paket 3, mockup M4 final, keputusan review M4, panduan kartu ringkasan, `peta-migrasi.md` K20, dan `SN-Sistem/src/attendance/Absensi.js` (dashboard, pemeriksaan foto) serta `Absen ditolak.js`.

## Butir (satu commit per butir)
1. **Domain + tes:** rekap per orang/bulan kalender dan rincian per hari memakai aturan jam P47. Perlu dicek hanya Di luar jadwal tanpa lembur disetujui, luar radius/GPS gagal, masuk ≥20.00 atau kerja >12 jam (44–47, 60). Foto belum diperiksa tetap terhitung bila selain itu sah; penolakan dan temuan belum sah belum terhitung. Alpa/jam kosong lewat Banding. Uji beberapa sebab pada satu hari, persetujuan Banding dan penghitungan tanpa ganda.
2. **Database + RLS + RPC:** baca catatan P46, jam dan Banding P47 serta jadwal efektif. Pisahkan keputusan foto/atribut dari keputusan kelayakan hari; simpan jejak siapa, kapan, dan alasan, serta rujukan penolakan untuk pengecualian Banding P47. Aksi individu dan massal divalidasi di server, foto privat dengan akses per peran. Sediakan data temuan untuk P54 membekukan hasil saat Tutup periode (47); penutupan periode milik P54.
3. **`dashhrd`** (ronde 1 no. 7, ronde 3 no. 3): empat kartu bertaut ke Belum absen/Rekap, foto menunggu, pengajuan menunggu dan Perlu pengganti. Kartu pengganti memakai data `perluPengganti()` dan membuka tab `pengganti` di Data Karyawan; lencana Outlet terlama kosong, ringkasan per Outlet. Tabel hari ini per Outlet tanpa kolom Diabsenkan dan tanpa daftar onboarding. Ganti tautan lama untuk dua menu Absensi HRD dan tambah Periksa foto.
4. **`foto`, `foto-besar`, `foto-tolak`** (ronde 1 no. 8, 46, 52): baris per orang/tanggal, foto+jam Masuk dan Pulang, total, penanda, status, catatan dan OK/Tolak. Ketuk foto untuk memperbesar dan pindah Masuk/Pulang; centang atribut yang tidak dipakai (Topi, Apron, Sarung tangan, Sepatu; bawaan Lengkap). Tolak satu/terpilih pakai dialog alasan wajib; maksimal 60 per sekali simpan.
5. **`rekapabsen`, `rekapabsen-cek`, `rekapabsen-tolak`** (44–47, 60, 101, 106): filter bulan dan Outlet, satu bilah di atas tab Rekap per orang/Perlu dicek. Bulan aktif sampai hari ini; tanpa Cuti atau teks jadwal transfer. Satu baris per hari lintas orang di Perlu dicek; tampilkan sebab dekat Nama agar terlihat di HP dengan Status tetap kolom kedua sesuai aturan bersama, lalu konfirmasi kompromi dengan PM. Sah langsung dihitung bila syarat lain terpenuhi; Tolak satu/massal memerlukan alasan.
6. **`rekapabsen-rinci`** (44–47, 60, 114): kartu gradasi merah (4 kolom laptop, 2 HP, Total jam selebar dua kartu); tab Semua/Perlu dicek; aksi Sah/Tolak per hari dan jejak keputusan bisa dibuka. Kartu menghitung seluruh periode terpilih, pagination hanya untuk tampilan tabel.
7. **Pemberitahuan:** kirim alasan Tolak foto atau Tolak Perlu dicek ke akun Crew lewat `hrd.buat_pemberitahuan`, tautkan ke Riwayat untuk Banding, satu pemberitahuan per keputusan.

## Bergantung
- P46/P47 memberi absensi, penanda, fungsi jam dan kontrak Banding; P49 memberi jadwal efektif dan P50 pengaturan jam. Jangan menebak siapa yang terjadwal bila sumber belum masuk cabang. Perlu pengganti dan Verifikasi pengajuan sudah tersedia.
- P48 menerbitkan hasil atribut/keputusan untuk P47, data temuan untuk P54, dan pemeriksaan yang dapat dipakai P51 jika kontrak foto Freelance disepakati. Koordinasikan kontrak dengan P51 tanpa menulis layar paketnya.

## Wilayah berkas
`apps/web/app/head-office/{dashboard-hrd,periksa-foto,rekap-absen}/**`, tautan/tab `head-office/data-karyawan/` seperlunya, entri menu milik P48 di `apps/web/app/gaya/workspaces.ts`, domain pemeriksaan/rekap, migrasi rentang P48, tipe DB, tes, DEV/QA P48.

## Selesai bila
- Pengujian membuktikan peran yang sah saja bisa membuka foto/memutuskan. Sah/Tolak konsisten antara daftar, rincian dan Riwayat; foto belum diperiksa berbeda dari foto ditolak; aksi massal serta alasannya terjaga.
- Daftar memakai tabel bersama, pagination bersyarat, satu pesan per aksi, HP tabel geser ke samping termasuk dalam kartu. Ikuti panduan kartu ringkasan.

## Cara uji Owner
Sebagai HRD, buka Dashboard → Periksa foto, perbesar foto dan simpan atribut; tolak satu data uji. Dari Rekap → Perlu dicek, sahkan satu baris dan tolak baris lain dengan alasan. Cek angka rincian di laptop dan tabel HP, lalu buka Riwayat sebagai Crew untuk melihat status dan lonceng.

## Mockup

Tangkapan dari mockup desain asli dengan data contoh atau disamarkan. Klik gambar untuk memperbesar.

### Ringkasan harian — Dashboard HRD

[![Mockup Ringkasan harian — Dashboard HRD](../modul/hrd/referensi-mockup/p48/dashhrd.png)](../modul/hrd/referensi-mockup/p48/dashhrd.png)

### Daftar foto absen — Periksa foto

[![Mockup Daftar foto absen — Periksa foto](../modul/hrd/referensi-mockup/p48/foto.png)](../modul/hrd/referensi-mockup/p48/foto.png)

### Foto diperbesar — Periksa foto

[![Mockup Foto diperbesar — Periksa foto](../modul/hrd/referensi-mockup/p48/foto-besar.png)](../modul/hrd/referensi-mockup/p48/foto-besar.png)

### Dialog alasan penolakan — Periksa foto

[![Mockup Dialog alasan penolakan — Periksa foto](../modul/hrd/referensi-mockup/p48/foto-tolak.png)](../modul/hrd/referensi-mockup/p48/foto-tolak.png)

### Rekap per orang — Rekap absen

[![Mockup Rekap per orang — Rekap absen](../modul/hrd/referensi-mockup/p48/rekapabsen.png)](../modul/hrd/referensi-mockup/p48/rekapabsen.png)

### Tab Perlu dicek — Rekap absen

[![Mockup Tab Perlu dicek — Rekap absen](../modul/hrd/referensi-mockup/p48/rekapabsen-cek.png)](../modul/hrd/referensi-mockup/p48/rekapabsen-cek.png)

Di mockup, Sebab berada di kolom kedua. Brief meminta Status tetap di kolom kedua dan Sebab dekat Nama.

### Dialog Tolak absen — Rekap absen

[![Mockup Dialog Tolak absen — Rekap absen](../modul/hrd/referensi-mockup/p48/rekapabsen-tolak.png)](../modul/hrd/referensi-mockup/p48/rekapabsen-tolak.png)

### Rincian per hari — Rekap absen

[![Mockup Rincian per hari — Rekap absen](../modul/hrd/referensi-mockup/p48/rekapabsen-rinci.png)](../modul/hrd/referensi-mockup/p48/rekapabsen-rinci.png)

[File sumber HTML](../modul/hrd/referensi-mockup/mockup-hrd-v4-m4.html) — GitHub menampilkan kode sumbernya.
