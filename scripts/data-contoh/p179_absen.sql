SELECT md5('P179:absen:' || hari || ':' || jenis)::uuid AS id,
  jenis,hari AS tanggal,
  (hari + CASE jenis WHEN 'masuk' THEN j.jam_masuk + interval '10 minutes' ELSE j.jam_pulang END)
    AT TIME ZONE 'Asia/Jakarta' AS waktu,
  'CONTOH P179 - foto tidak diunggah - ' || hari || ' ' || jenis AS foto,
  overlay('0000000' placing '1' from extract(isodow from hari)::integer) AS pola
FROM p179_rencana r
CROSS JOIN (VALUES (0),(1),(2),(3),(4),(6)) d(n)
CROSS JOIN LATERAL (SELECT r.bulan+d.n AS hari) t
CROSS JOIN LATERAL hrd.jam_kerja_efektif(r.outlet_id,hari) j
CROSS JOIN (VALUES ('masuk'),('pulang')) a(jenis)
WHERE j.outlet_id IS NOT NULL AND j.jam_masuk+interval '10 minutes'<j.jam_pulang
