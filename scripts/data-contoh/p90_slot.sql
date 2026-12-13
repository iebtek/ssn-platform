SELECT row_number() OVER (ORDER BY tanggal, outlet_id) AS n, slot.*
FROM (
  SELECT DISTINCT ON (hari.tanggal) hari.tanggal, t.outlet_id, t.radius_meter
  FROM generate_series(DATE '2026-12-01', DATE '2026-12-31', INTERVAL '1 day') d
  CROSS JOIN LATERAL (SELECT d::date AS tanggal) hari
  CROSS JOIN hrd.titik_logistik t
  JOIN hrd.outlet o ON o.id = t.outlet_id AND o.aktif
  WHERE hari.tanggal < (statement_timestamp() AT TIME ZONE 'Asia/Jakarta')::date
    AND t.outlet_id <> '00'
    AND NOT EXISTS (SELECT FROM hrd.rute_pengecualian e
      WHERE e.tanggal = hari.tanggal AND e.jenis IN ('Tidak jalan', 'Diganti'))
    AND NOT EXISTS (SELECT FROM hrd.log_checkpoint c
      WHERE (c.tanggal, c.jenis, c.outlet_id) = (hari.tanggal, 'Tiba', t.outlet_id))
  ORDER BY hari.tanggal, t.outlet_id
  LIMIT 4
) slot
