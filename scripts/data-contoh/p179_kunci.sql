LOCK TABLE hrd.karyawan, hrd.karyawan_rahasia, hrd.absen_kejadian, hrd.p48_putusan,
  hrd.p54_penyesuaian, hrd.p54_periode_tutup, hrd.p54_transfer_resmi, hrd.p54_tf1_beku,
  hrd.p54_slip_resmi, hrd.p55_riwayat_penyesuaian, hrd.p57_transfer,
  hrd.p57_salin_rekening, hrd.karyawan_riwayat, hrd.berkah_hasil, hrd.berkah_review,
  hrd.berkah_keputusan_alpa, hrd.jadwal_outlet_versi, hrd.jadwal_outlet_anggota
  IN SHARE ROW EXCLUSIVE MODE NOWAIT;
LOCK TABLE hrd.outlet, hrd.jam_kerja_outlet, hrd.jadwal_denda, hrd.gaji_tarif_umum IN SHARE MODE NOWAIT;
LOCK TABLE hrd.berkah_bulan, hrd.berkah_outlet, hrd.berkah_voucher, hrd.impor_foto_lama IN SHARE MODE NOWAIT;
