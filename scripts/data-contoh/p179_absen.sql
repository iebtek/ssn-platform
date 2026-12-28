SELECT md5('P179:absen:' || hari || ':' || jenis)::uuid AS id,
  jenis, hari AS tanggal,
  (hari + jam) AT TIME ZONE 'Asia/Jakarta' AS waktu,
  'p179-sintetis/' || md5('P179:absen:' || hari || ':' || jenis)::uuid || '.jpg' AS foto
FROM (VALUES
  (DATE '2026-12-01'), (DATE '2026-12-02'), (DATE '2026-12-03'),
  (DATE '2026-12-04'), (DATE '2026-12-05'), (DATE '2026-12-07')
) hari(hari)
CROSS JOIN (VALUES ('masuk'::text, TIME '10:00'), ('pulang'::text, TIME '21:45')) jam(jenis, jam)
