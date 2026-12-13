-- Simpan predikat katalog di psql untuk cek dan transaksi tulis. Kutip nama dari katalog.
-- Kolom satu FK majemuk digabung dengan AND, FK yang berbeda digabung dengan OR.
SELECT coalesce(string_agg(predikat, ' OR ' ORDER BY oid), 'false') AS p87_rujukan_fk
FROM (
  SELECT c.oid, format('EXISTS (SELECT FROM %s a JOIN %s b ON %s JOIN p87_rencana r ON r.%I = b.id)',
    c.conrelid::regclass, c.confrelid::regclass,
    string_agg(format('a.%I = b.%I', a.attname, b.attname), ' AND ' ORDER BY pasangan.urutan),
    CASE WHEN c.confrelid = 'hrd.karyawan'::regclass THEN 'karyawan_id' ELSE 'pengajuan_id' END
  ) AS predikat
  FROM pg_constraint c
  CROSS JOIN LATERAL unnest(c.conkey, c.confkey) WITH ORDINALITY AS pasangan(asal, tujuan, urutan)
  JOIN pg_attribute a ON (a.attrelid, a.attnum) = (c.conrelid, pasangan.asal)
  JOIN pg_attribute b ON (b.attrelid, b.attnum) = (c.confrelid, pasangan.tujuan)
  WHERE c.contype = 'f' AND c.confrelid IN ('hrd.karyawan'::regclass, 'hrd.pengajuan'::regclass)
    -- Keadaan P87 memvalidasi pengajuan pasangan dan riwayat putusan resmi sendiri.
    AND NOT (cardinality(c.conkey) = 1 AND b.attname = 'id' AND (
      (c.conrelid = 'hrd.pengajuan'::regclass AND c.confrelid = 'hrd.karyawan'::regclass AND a.attname = 'pengaju')
      OR (c.conrelid = 'hrd.pengajuan_riwayat'::regclass AND c.confrelid = 'hrd.pengajuan'::regclass
        AND a.attname = 'pengajuan_id')
    ))
  GROUP BY c.oid, c.conrelid, c.confrelid
) fk
\gset
