lokasi AS (
  SELECT o.id,o.aktif,(-830000-o.id::integer)::bigint AS versi
  FROM hrd.outlet o WHERE o.id IN ('00','01','02','03','04','05')
), roster AS (
  SELECT l.*,n+l.id::integer*2 AS nomor,
    'P83-'||lpad((n+l.id::integer*2)::text,2,'0') AS orang,
    CASE WHEN n=1 AND l.id<>'00' THEN 'SPV' ELSE 'Staff' END AS jabatan
  FROM lokasi l CROSS JOIN generate_series(1,2) n
), anggota AS (
  SELECT r.*,coalesce(k.outlet_id,r.id) AS outlet_id
  FROM roster r LEFT JOIN hrd.karyawan k ON k.id=r.orang
  WHERE r.aktif AND (k.id IS NULL OR (k.akun_id IS NULL AND k.outlet_id=r.id))
), tanggal_kerja AS (
  SELECT a.orang,a.outlet_id,t.hari::date AS tanggal,j.jam_masuk,j.jam_pulang,
    CASE WHEN a.nomor%2=1 AND t.hari::date BETWEEN '2026-11-02' AND '2026-11-07'
      THEN greatest(j.toleransi_telat_menit+1,CASE WHEN extract(isodow FROM t.hari)=6 THEN 25 ELSE 10 END)
      WHEN t.hari::date='2026-12-04' AND a.nomor%2=1 THEN greatest(j.toleransi_telat_menit+1,10)
      ELSE 0 END AS telat,
    CASE WHEN a.outlet_id='00' AND a.nomor=1 AND t.hari::date='2026-11-09' THEN 40
      WHEN a.outlet_id<>'00' AND a.nomor%2=1 AND t.hari::date='2026-11-10' THEN 15 ELSE 0 END AS lembur
  FROM anggota a CROSS JOIN generate_series(timestamp '2026-11-01',timestamp '2026-12-12','1 day') t(hari)
  CROSS JOIN LATERAL hrd.jam_kerja_efektif(a.outlet_id,t.hari::date) j
  WHERE extract(isodow FROM t.hari)<7 AND (a.nomor%2=1 OR t.hari::date<>'2026-11-11')
    AND j.outlet_id IS NOT NULL
), jam AS (
  SELECT h.*,(tanggal+jam_masuk+make_interval(mins=>telat))::timestamptz AS masuk,
    least((tanggal+jam_pulang+make_interval(mins=>lembur))::timestamptz,
      (tanggal+time '23:59')::timestamptz,
      (tanggal+jam_masuk+make_interval(mins=>telat+720))::timestamptz) AS pulang
  FROM tanggal_kerja h
), absen AS (
  SELECT j.orang,j.outlet_id,j.tanggal,v.jenis,v.waktu,
    md5('P83:absen:'||j.orang||':'||j.tanggal||':'||v.jenis)::uuid AS id
  FROM jam j CROSS JOIN LATERAL (VALUES ('masuk',j.masuk),('pulang',j.pulang)) v(jenis,waktu)
  WHERE j.masuk<j.pulang AND j.masuk::time<time '20:00'
), pengajuan AS (
  SELECT a.orang,a.outlet_id,v.*,
    md5('P83:pengajuan:'||a.orang||':'||v.tanggal||':'||v.rincian)::uuid AS id
  FROM anggota a CROSS JOIN (VALUES
    (date '2026-11-10','izin','lembur','Disetujui','pribadi'),
    (date '2026-11-11','izin','tidak_masuk','Disetujui','sakit'),
    (date '2026-12-04','banding','telat','Menunggu HRD',NULL)
  ) v(tanggal,jenis,rincian,status,sebab)
  WHERE (rincian='lembur' AND a.nomor%2=1 AND a.outlet_id<>'00')
    OR (rincian='tidak_masuk' AND a.nomor%2=0)
    OR (rincian='telat' AND a.nomor%2=1)
), foto AS (
  SELECT a.id,md5('P83:foto')::uuid||'/'||a.id||'.jpg' AS jalur
  FROM absen a
  WHERE NOT EXISTS (SELECT FROM hrd.absen_kejadian e WHERE (e.subjek_id,e.tanggal,e.jenis)=(a.orang,a.tanggal,a.jenis))
)
