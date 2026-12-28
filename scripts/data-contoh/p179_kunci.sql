LOCK TABLE hrd.karyawan, hrd.karyawan_rahasia, hrd.absen_kejadian, hrd.p48_putusan,
  hrd.p54_penyesuaian, hrd.p54_periode_tutup, hrd.p54_transfer_resmi, hrd.p54_tf1_beku,
  hrd.p54_slip_resmi, hrd.p55_riwayat_penyesuaian, hrd.p57_transfer,
  hrd.jadwal_outlet_versi, hrd.jadwal_outlet_anggota IN SHARE ROW EXCLUSIVE MODE NOWAIT;
LOCK TABLE hrd.outlet, hrd.jam_kerja_outlet, hrd.jadwal_denda, hrd.gaji_tarif_umum IN SHARE MODE NOWAIT;
