# BUG-12: Akun pengelola yang dicabut lewat "Cabut akses" lama tidak pulih lewat Aktifkan kembali

> Temuan Owner 9 Des (uji Staging, gambar `docs/modul/hrd/referensi-uji-9des/105.png`, `106.png`). **Penghalang.** Lanjutan P21k (butir 10, 13, 14). Cabang `codex/bug12` dari `origin/main`. Database + label layar.

**Tujuan:** keputusan Owner 8 Des: akun lama yang dicabut lewat tombol lama dipulihkan lewat Resign lalu Aktifkan kembali, untuk semua peran. Sekarang akun Manager tetap ditolak "Akses kamu sudah dicabut".

**Penyebab (cek PM lewat kode):** `pulihkan_cabut_lama` di `supabase/migrations/20261209001530_hrd_resign_gmail_prioritas_aktif.sql:28-68` mengembalikan false bila riwayat "cabut" dibuat sebelum 8 Des (proyeksi tanpa kunci `peran`, dianggap Crew), bila akun belum tertaut, atau bila peran riwayat berbeda dengan peran undangan. Undangan dan "Tampil di Web" tetap mati. Label "Nonaktif" dihitung di `hrd.proyeksi` dari undangan mati, bukan tanggal keluar.

## Lingkup
1. Aktifkan kembali memulihkan undangan + "Tampil di Web" untuk akun yang dicabut cara lama, apa pun perannya (Crew, Manager, Finance, HRD, Owner), dengan Gmail dan peran **yang ada di undangan** (bukan dari riwayat). Riwayat lama tanpa `peran` tidak boleh menghalangi.
2. Tetap aman: tidak memulihkan undangan yang Gmail-nya kini dipakai karyawan aktif lain; Owner terakhir tetap terlindungi; pemulihan tercatat di Riwayat (siapa, kapan).
3. Label akun: setelah Aktifkan kembali berhasil, status akun "Aktif"; "Nonaktif" hanya bila memang tidak ada akses.
4. Tes SQL: (a) Manager dicabut cara lama (riwayat tanpa `peran`) → Resign → Aktifkan kembali → `peran_saya` mengembalikan Manager; (b) akun belum tertaut; (c) Gmail dipakai karyawan aktif lain tetap ditolak; (d) Crew tetap seperti sekarang. Jangan melemahkan tes P21k.
5. Data Staging "test" pulih setelah migrasi (Owner mengulang Aktifkan kembali bila perlu); tulis di DEV.
6. `docs/modul/hrd/DEV-BUG12.md`, `QA-BUG12.md`. Commit dan push cabang. Laporan maks 15 baris.
