-- Temukan semua FK menuju baris yang akan dihapus, termasuk relasi yang CASCADE.
SELECT coalesce(string_agg(predikat, ' OR ' ORDER BY oid), 'false') AS p90_fk
FROM (
  SELECT c.oid, format('EXISTS (SELECT FROM %s a JOIN %s b ON %s WHERE %s)',
    c.conrelid::regclass, c.confrelid::regclass,
    string_agg(format('a.%I = b.%I', a.attname, b.attname), ' AND ' ORDER BY p.urutan),
    CASE c.confrelid
      WHEN 'hrd.karyawan'::regclass THEN $$b.id = 'P90-01'$$
      WHEN 'hrd.kerusakan'::regclass THEN 'b.id IN (SELECT laporan FROM p90_rencana)'
      WHEN 'hrd.log_checkpoint'::regclass THEN 'b.id IN (SELECT checkpoint FROM p90_rencana)'
      WHEN 'hrd.kerusakan_riwayat'::regclass THEN 'b.laporan IN (SELECT laporan FROM p90_rencana)'
      WHEN 'hrd.pemberitahuan'::regclass THEN 'b.alamat IN (SELECT tautan FROM p90_rencana UNION ALL SELECT tautan_tugas FROM p90_rencana)'
    END) AS predikat
  FROM pg_constraint c
  CROSS JOIN LATERAL unnest(c.conkey, c.confkey) WITH ORDINALITY AS p(asal, tujuan, urutan)
  JOIN pg_attribute a ON (a.attrelid, a.attnum) = (c.conrelid, p.asal)
  JOIN pg_attribute b ON (b.attrelid, b.attnum) = (c.confrelid, p.tujuan)
  WHERE c.contype = 'f' AND c.confrelid IN ('hrd.karyawan'::regclass, 'hrd.kerusakan'::regclass,
    'hrd.log_checkpoint'::regclass, 'hrd.kerusakan_riwayat'::regclass, 'hrd.pemberitahuan'::regclass)
    AND NOT (cardinality(c.conkey) = 1 AND b.attname = 'id' AND (
      (c.conrelid = 'hrd.kerusakan'::regclass AND c.confrelid = 'hrd.karyawan'::regclass AND a.attname = 'pelapor')
      OR (c.conrelid = 'hrd.kerusakan_riwayat'::regclass AND c.confrelid = 'hrd.kerusakan'::regclass AND a.attname = 'laporan')
    ))
  GROUP BY c.oid, c.conrelid, c.confrelid
) r
\gset
