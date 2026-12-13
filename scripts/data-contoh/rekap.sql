bulan AS (
  SELECT b::date AS bulan,(b+interval '1 month - 1 day')::date AS akhir
  FROM (VALUES (date '2026-11-01'),(date '2026-12-01')) v(b)
), sumber AS MATERIALIZED (
  SELECT b.*,hrd.p54_masukan(b.bulan)->'orang' AS orang FROM bulan b
), orang AS MATERIALIZED (
  SELECT s.bulan,s.akhir,o->>'id' AS id,o,
    (SELECT max((h->>'tanggal')::date) FROM jsonb_array_elements(o->'hari') h
      WHERE hrd.p55_ada_hari_sah(jsonb_build_array(h))) AS hari_sah
  FROM sumber s CROSS JOIN LATERAL jsonb_array_elements(s.orang) o
  WHERE o->>'outlet_id'<>'HO'
), batas AS (
  SELECT b.bulan,max(o.hari_sah) AS hari_sah FROM bulan b LEFT JOIN orang o USING (bulan) GROUP BY b.bulan
), kelayakan AS (
  SELECT o.bulan,o.id,o.hari_sah,
    (o.o->>'tanggal_tercatat')::date AS mulai,
    coalesce((o.o->>'wajib_absen')::boolean,false) AS wajib,
    coalesce((o.o->>'absen_lebih_baru')::boolean,false) AS absen_lebih_baru,
    ((o.o->>'tampil_di_web')::boolean
      AND coalesce((o.o->>'tanggal_tercatat')::date<=o.akhir,true)
      AND coalesce((o.o->>'tanggal_keluar')::date>=o.bulan,true)) AS calon,
    (EXISTS (SELECT FROM hrd.p54_transfer_resmi t WHERE (t.bulan,t.karyawan_id)=(o.bulan,o.id))
      OR EXISTS (SELECT FROM hrd.p54_tf1_beku t WHERE (t.bulan,t.karyawan_id)=(o.bulan,o.id))) AS penerima
  FROM orang o WHERE NOT EXISTS (SELECT FROM roster r WHERE r.orang=o.id)
)
