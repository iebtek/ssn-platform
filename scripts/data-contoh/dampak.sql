CREATE TEMP TABLE p83_dampak ON COMMIT DROP AS
WITH berubah AS (
  SELECT coalesce(a.bulan,b.bulan) AS bulan
  FROM p83_sebelum a FULL JOIN p83_sesudah b USING (bulan,id)
  WHERE (coalesce(a.rekap,false),coalesce(a.tidak_tampil,false))
    IS DISTINCT FROM (coalesce(b.rekap,false),coalesce(b.tidak_tampil,false))
)
SELECT bulan,count(berubah.bulan) AS jumlah
FROM (VALUES (date '2026-11-01'),(date '2026-12-01')) v(bulan) LEFT JOIN berubah USING (bulan)
GROUP BY bulan;

WITH /* RENCANA */
SELECT json_build_object('status',CASE WHEN bool_or(jumlah>0) AND NOT /* IZIN */
    THEN 'dibatalkan' ELSE 'terisi' END,
  'terdampak',json_object_agg(to_char(bulan,'YYYY-MM'),jumlah ORDER BY bulan),
  'outlet_nonaktif_dilewati',(SELECT count(*) FROM lokasi WHERE id<>'00' AND NOT aktif))
FROM p83_dampak;

SELECT (bool_or(jumlah>0) AND NOT /* IZIN */)::text AS batal FROM p83_dampak \gset
\if :batal
ROLLBACK;
\quit
\endif
