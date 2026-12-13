WITH /* PERKIRAAN */, pengaturan AS (
  SELECT b.bulan,json_build_object(
    'tertutup',hrd.riwayat_periode_tertutup(b.bulan),
    'tarif_umum',CASE WHEN jsonb_typeof(hrd.baca_tarif_gaji(b.bulan)->'umum')='object' THEN 'terisi' ELSE 'kosong' END,
    'denda_telat',CASE WHEN EXISTS (SELECT FROM hrd.denda_jadwal_efektif(b.akhir)) THEN 'terisi' ELSE 'kosong' END,
    'jam_kerja',CASE WHEN EXISTS (
      SELECT FROM lokasi l CROSS JOIN generate_series(b.bulan::timestamp,b.akhir::timestamp,'1 day') t(hari)
      WHERE l.aktif AND NOT EXISTS (SELECT FROM hrd.jam_kerja_efektif(l.id,t.hari::date) j WHERE j.outlet_id IS NOT NULL)
    ) THEN 'kosong' ELSE 'terisi' END,
    'terdampak',coalesce(d.jumlah,0)
  ) AS status FROM bulan b LEFT JOIN dampak d USING (bulan)
), berkah_diatur AS (
  SELECT b.bulan FROM hrd.berkah_bulan b WHERE hrd.berkah_outlet_diatur(b.bulan)
), status_lokasi AS (
  SELECT l.id,json_build_object(
    'aktif',l.aktif,
    'status',CASE WHEN NOT l.aktif THEN 'dilewati'
      WHEN v.id IS NOT NULL THEN 'contoh tersedia'
      WHEN hrd.jadwal_versi_pada(l.id,date '2026-11-01') IS NOT NULL THEN 'jadwal lama tersedia'
      ELSE 'contoh belum diisi' END,
    'berlaku_mulai',v.berlaku_mulai,
    'berlaku_sampai',CASE WHEN v.id IS NOT NULL
      THEN hrd.jadwal_tanggal_berikutnya(l.id,v.berlaku_mulai)-1 END
  ) AS status FROM lokasi l LEFT JOIN hrd.jadwal_outlet_versi v
    ON v.id=l.versi AND v.alasan='[P83] Jadwal contoh'
)
SELECT json_build_object(
  'karyawan',(SELECT count(*) FROM hrd.karyawan k JOIN roster r ON k.id=r.orang),
  'jadwal',(SELECT count(*) FROM hrd.jadwal_outlet_versi v JOIN lokasi l ON v.id=l.versi WHERE v.alasan='[P83] Jadwal contoh'),
  'absen',(SELECT count(*) FROM hrd.absen_kejadian a JOIN roster r ON a.subjek_id=r.orang
    WHERE a.tanggal BETWEEN '2026-11-01' AND '2026-12-12'
    AND a.id=md5('P83:absen:'||a.subjek_id||':'||a.tanggal||':'||a.jenis)::uuid),
  'pengajuan',(SELECT count(*) FROM hrd.pengajuan a JOIN roster r ON a.pengaju=r.orang
    WHERE a.tanggal BETWEEN '2026-11-01' AND '2026-12-12'
    AND a.id=md5('P83:pengajuan:'||a.pengaju||':'||a.tanggal||':'||a.rincian)::uuid),
  'foto_tersedia',(SELECT count(*) FROM storage.objects o WHERE o.bucket_id='hrd-absensi'
    AND split_part(o.name,'/',1)=md5('P83:foto')::uuid::text),
  'foto_kurang',(SELECT count(*) FROM foto f WHERE NOT EXISTS (
    SELECT FROM storage.objects o WHERE (o.bucket_id,o.name)=('hrd-absensi',f.jalur))),
  'seblak_berkah',json_build_object(
    'bulan_diatur',(SELECT count(*) FROM berkah_diatur),
    'voucher_belum_dikunci',(SELECT count(*) FROM berkah_diatur b
      CROSS JOIN LATERAL hrd.berkah_jendela(b.bulan) j WHERE NOT EXISTS (
        SELECT FROM hrd.berkah_voucher v WHERE (v.bulan,v.voucher)=(b.bulan,j.voucher)
      ))),
  'lokasi',(SELECT json_object_agg(id,status ORDER BY id) FROM status_lokasi),
  'bulan',(SELECT json_object_agg(to_char(bulan,'YYYY-MM'),status ORDER BY bulan) FROM pengaturan)
);
