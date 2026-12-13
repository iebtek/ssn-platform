-- Ambil kunci sebelum snapshot pertama. NOWAIT membuat job gagal aman saat ada penulis lain.
LOCK TABLE hrd.karyawan, hrd.kerusakan, hrd.kerusakan_riwayat, hrd.log_checkpoint,
  hrd.pemberitahuan IN SHARE ROW EXCLUSIVE MODE NOWAIT;
LOCK TABLE hrd.kerusakan_foto, hrd.maintenance_bulan, hrd.outlet, hrd.titik_logistik,
  hrd.rute_pengecualian, public.profil, public.undangan IN SHARE MODE NOWAIT;
