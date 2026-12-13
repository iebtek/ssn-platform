/* RENCANA */, /* REKAP */,
pasangan AS (
  SELECT j.orang,j.outlet_id,j.tanggal,
    coalesce(m.waktu,j.masuk) AS masuk,coalesce(p.waktu,j.pulang) AS pulang,
    m.lokasi AS lokasi_masuk,p.lokasi AS lokasi_pulang
  FROM jam j
  LEFT JOIN hrd.absen_kejadian m ON (m.subjek_id,m.tanggal,m.jenis)=(j.orang,j.tanggal,'masuk')
  LEFT JOIN hrd.absen_kejadian p ON (p.subjek_id,p.tanggal,p.jenis)=(j.orang,j.tanggal,'pulang')
  WHERE (m.id IS NULL OR p.id IS NULL)
    AND EXISTS (SELECT FROM absen a WHERE (a.orang,a.tanggal)=(j.orang,j.tanggal))
), tambahan AS (
  SELECT hrd.p54_bulan(p.tanggal) AS bulan,max(p.tanggal) AS hari_sah
  FROM pasangan p
  LEFT JOIN hrd.karyawan k ON k.id=p.orang
  WHERE p.tanggal<=current_date AND (k.tanggal_keluar IS NULL OR k.tanggal_keluar>=p.tanggal)
    AND p.masuk::time<time '20:00' AND p.pulang>p.masuk AND p.pulang-p.masuk<=interval '12 hours'
    AND coalesce(p.lokasi_masuk,'dalam_radius') NOT IN ('gps_gagal','luar_radius')
    AND coalesce(p.lokasi_pulang,'dalam_radius') NOT IN ('gps_gagal','luar_radius')
    AND NOT EXISTS (SELECT FROM hrd.riwayat_periksa(p.orang,p.tanggal) r
      WHERE r.status IN ('perlu_dicek','ditolak_hrd','foto_ditolak'))
    AND coalesce(hrd.jadwal_efektif_karyawan(p.orang,p.outlet_id,p.tanggal),'masuk')<>'libur'
  GROUP BY hrd.p54_bulan(p.tanggal)
), batas_baru AS (
  SELECT b.bulan,greatest(b.hari_sah,t.hari_sah) AS hari_sah
  FROM batas b LEFT JOIN tambahan t USING (bulan)
), asal AS (
  /* KELAYAKAN ASAL */
), kini AS (
  /* KELAYAKAN KINI */
), dampak AS (
  SELECT a.bulan,count(*) FILTER (WHERE (a.rekap,a.tidak_tampil) IS DISTINCT FROM (k.rekap,k.tidak_tampil)) AS jumlah
  FROM asal a JOIN kini k USING (bulan,id) GROUP BY a.bulan
)
