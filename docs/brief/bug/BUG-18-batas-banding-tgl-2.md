# BUG-18 · Batas banding otomatis tanggal 2 (revisi P37)

**Tujuan:** Owner ingin banding absen bulan lalu ditutup tetap tiap tanggal 2, supaya HRD punya tgl 3–4 untuk verifikasi sebelum TF 1 tgl 5 (keputusan review M4 nomor 49–51, 10 Des).

**Cara melihat:** Team Outlet › Pengajuan › Banding, pilih tanggal bulan lalu setelah tanggal 2 bulan berjalan. Sekarang banding tetap diterima dengan penanda "Terlambat" bila lewat `tenggat_banding` (pengaturan manual, masih kosong).

**Hasil diminta:**
1. Batas banding untuk absen bulan X = tanggal 2 bulan X+1 jam 23.59 WIB, dihitung otomatis; pengaturan `tenggat_banding` manual tidak dipakai lagi.
2. Lewat batas: banding untuk tanggal bulan itu ditolak server dan tombol Banding tertutup dengan teks "Batas banding <bulan> sudah lewat (<tgl>)"; penanda Terlambat tidak dipakai lagi.
3. Pengecualian: baris yang ditolak HRD (Perlu dicek atau Foto ditolak) setelah batas tetap bisa dibanding sampai periode gaji ditutup.

**Acuan:** `supabase/migrations/20261210002400_hrd_pengajuan_m2.sql` (kolom `tenggat_banding`, baris penanda Terlambat), `docs/modul/hrd/PRD-M2.md` bagian Banding, `docs/modul/hrd/referensi-review-m4/keputusan-review-m4.md` ronde 10. Butir 3 bergantung pada M4 (Perlu dicek, Periksa foto); bila M4 belum ada saat dikerjakan, catat sebagai sisa untuk brief M4.
