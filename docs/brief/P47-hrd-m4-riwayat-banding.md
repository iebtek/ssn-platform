# P47 · M4 Riwayat absen dan Banding (cabang `codex/p47`)

**Tujuan:** Crew bisa memeriksa kehadiran sendiri dan memperbaiki kesalahan sebelum penggajian memakai hitungan jam yang konsisten.

Baca: `docs/brief/P46-P60-aturan-bersama.md`, antrean paket 2, mockup M4 `riwayat`, keputusan review M4, `docs/brief/bug/BUG-18-batas-banding-tgl-2.md`, `PRD-M2.md`, `peta-migrasi.md` K12/K20, `docs/modul/hrd/rumus-sheet/rumus-master-hr.txt` (Banding, Absensi_Bersih, Rekap_Gaji), dan `SN-Sistem/src/attendance/Absensi.js`.

## Butir (satu commit per butir)
1. **Domain + tes:** fungsi bersama untuk menit telat, toleransi, jam aktual vs jam dihitung, pembulatan dan batas jam, pulang cepat, lembur Outlet per hari dan CK per menit (ronde 4 no. 6, 76). Baca `Absensi_Bersih` Q–W/AN untuk jam efektif per tanggal (termasuk perubahan CK), override izin Masuk sebagian, koreksi Banding, dan pembulatan Sheet. Uji 5/6 menit, 20/21 menit, tepat/lebih dari 30 menit, CK 0, tanggal pergantian parameter, izin/lembur yang disetujui dan jam kosong. Pisahkan menit tampilan dari dasar hitung gaji; bawa konflik rumus lama dengan keputusan baru ke PM.
2. **Database + RLS + RPC:** kalender read model per karyawan/bulan dari P46, jam efektif dan pengajuan M2; akses Crew hanya miliknya. Pakai `hrd.pengajuan` dan `hrd_m2_konteks`/`hrd_m2_ajukan`/`hrd_m2_putuskan` sebagai jalur Banding. Tautkan ke orang dan tanggal absensi, termasuk tanggal tanpa catatan; validasi server, simpan keputusan tanpa menimpa bukti mentah, hindari penghitungan koreksi ganda.
3. **Banding** (ronde 2 no. 8, 26, 49–51, 54, 59, 118): buka formulir P37 dengan tanggal/subjek terikat dan kembali ke Riwayat. Aksi untuk Masuk/Pulang kosong, Alpa, Foto ditolak, dan Ditolak HRD sesuai keputusan. Tenggat normal tanggal 2 bulan berikutnya pukul 23.59 WIB; penolakan HRD setelah tenggat bisa dibanding sampai periode ditutup, koreksi disetujui masuk TF 2. Koordinasikan BUG-18: cek implementasi aktual `hrd_m2_ajukan`; PM menentukan pemilik perubahan jika BUG-18 belum digabung. Jangan ada dua aturan tenggat atau jalan masuk manual yang melewatinya.
4. **`riwayat`** (48, 52–53, 59–60, 114, 118): periode bulan kalender, bulan berjalan tanggal 1–hari ini dan bulan lalu dapat dipilih saat banding masih buka. Kartu ringkasan gradasi merah: Hadir, Telat kali/menit, Lembur, Pelanggaran atribut, Total jam, tanpa nominal. Tabel status lengkap tanpa Cuti; bedakan Masuk/Pulang kosong, Alpa, Libur, Belum dicatat, Menunggu banding, Perlu dicek ungu, dan penolakan. Untuk label Tukar jadwal (ronde 2 no. 7), pastikan ada sumber yang sah bersama PM karena M2 belum punya jenis tersebut. Keputusan 48 menghapus menu Transparansi. Aksi Banding ikon saja di HP, tenggat lewat tampil gembok abu; tampilkan atribut dari P48 saat tersedia. Tambah Riwayat absen ke grup Absensi Team Outlet.
5. **Pemberitahuan:** pakai lonceng M2 untuk banding baru dan keputusan, dengan tautan ke pengajuan terkait. Verifikasi satu pemberitahuan per transisi.

## Bergantung
- P46 menyediakan catatan kejadian dan jam kerja; P50 mengelola jam kerja, P49 memberi jadwal efektif (selaraskan kontrak lintas cabang), dan P48 memberi hasil pemeriksaan/atribut. Tanpa data jadwal, jangan simpulkan Alpa/Libur dari data kosong. Tanpa penolakan nyata, pengecualian tenggat tidak dibuka.
- Gunakan hasil P37/BUG-18 dan kontrak penutupan periode P54 untuk pengecualian akhir; jangan membuat periode gaji tiruan. P48/P53 memakai fungsi domain paket ini.

## Wilayah berkas
`apps/web/app/outlet/riwayat-absen/**`, `outlet/banding/**` dan bagian Banding pada formulir M2 bersama, `apps/web/app/gaya/workspaces.ts` hanya entri Riwayat absen, domain jam/Banding, migrasi rentang P47, tipe DB, tes, DEV/QA P47.

## Selesai bila
- Data orang lain tidak terbuka lewat UI/RPC; baris kosong tidak terhitung hadir sampai Banding disetujui. Uji batas tanggal 2/3 WIB, penolakan setelah tenggat, periode tertutup, dan pengajuan ganda.
- Tabel bersama, pagination bersyarat, satu pesan per aksi dan tabel HP geser ke samping. Kartu mengikuti panduan kartu ringkasan.

## Cara uji Owner
Di pratinjau sebagai Crew, buka Absensi → Riwayat absen, ganti bulan dan geser tabel di HP. Coba Banding pada data uji yang kurang jam masuk, cek tanggal sudah terisi, lalu buka contoh lewat tenggat. Sebagai HRD, putuskan banding dan cek status serta lonceng di akun Crew.
