CREATE FUNCTION pg_temp.p87_jejak() RETURNS jsonb
LANGUAGE plpgsql STABLE SET search_path = pg_catalog, pg_temp AS $$
DECLARE
  rel record;
  saring text;
  jejak text;
  hasil jsonb := '{}';
BEGIN
  FOR rel IN
    SELECT c.oid::regclass AS tabel, n.nspname || '.' || c.relname AS nama
    FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE c.relkind IN ('r','p') AND NOT c.relispartition
      AND (n.nspname = 'hrd' OR (n.nspname = 'fin' AND c.relname LIKE 'wallet_%'))
  LOOP
    saring := CASE rel.nama
      WHEN 'hrd.karyawan' THEN ' WHERE NOT EXISTS (SELECT FROM p87_rencana r WHERE r.karyawan_id = t.id)'
      WHEN 'hrd.pengajuan' THEN ' WHERE NOT EXISTS (SELECT FROM p87_rencana r WHERE r.pengajuan_id = t.id)'
      ELSE ''
    END;
    EXECUTE format(
      'SELECT encode(sha256(convert_to(coalesce(string_agg(h, '''' ORDER BY h), ''''), ''UTF8'')), ''hex'')
       FROM (SELECT encode(sha256(convert_to(to_jsonb(t)::text, ''UTF8'')), ''hex'') AS h FROM %s t%s) baris',
      rel.tabel, saring
    ) INTO jejak;
    hasil := hasil || jsonb_build_object(rel.nama, jejak);
  END LOOP;
  RETURN hasil;
END $$;

CREATE FUNCTION pg_temp.p87_dampak() RETURNS jsonb
LANGUAGE sql STABLE SET search_path = pg_catalog, pg_temp AS $$
  WITH bulan(bulan, akhir) AS (
    SELECT b::date, (b + interval '1 month - 1 day')::date
    FROM generate_series(DATE '2026-11-01', DATE '2027-01-01', interval '1 month') b
  ), sumber AS MATERIALIZED (
    SELECT b.*, hrd.p54_masukan(b.bulan) AS data, hrd.p54_overlay(b.bulan) AS overlay FROM bulan b
  ), orang AS MATERIALIZED (
    SELECT s.bulan, s.akhir, a.o, a.o->>'id' AS id, a.urutan,
      EXISTS (SELECT FROM p87_rencana r WHERE r.karyawan_id = a.o->>'id') AS contoh,
      (SELECT max((h->>'tanggal')::date) FROM jsonb_array_elements(a.o->'hari') h
        WHERE hrd.p55_ada_hari_sah(jsonb_build_array(h))) AS hari_sah
    FROM sumber s CROSS JOIN LATERAL jsonb_array_elements(s.data->'orang') WITH ORDINALITY a(o, urutan)
  ), batas AS (
    SELECT b.bulan, max(o.hari_sah) AS hari_sah FROM bulan b LEFT JOIN orang o USING (bulan) GROUP BY b.bulan
  ), kelayakan AS (
    SELECT o.bulan, o.id, o.hari_sah, (o.o->>'tanggal_tercatat')::date AS mulai,
      (o.o->>'wajib_absen')::boolean AS wajib, (o.o->>'absen_lebih_baru')::boolean AS absen_lebih_baru,
      ((o.o->>'tampil_di_web')::boolean AND coalesce((o.o->>'tanggal_tercatat')::date <= o.akhir, true)
        AND coalesce((o.o->>'tanggal_keluar')::date >= o.bulan, true)) AS calon,
      (s.overlay->'tf1Beku' ? o.id OR EXISTS (
        SELECT FROM jsonb_array_elements(s.overlay->'bayar') t WHERE t->>'karyawan_id' = o.id
      )) AS penerima
    FROM orang o JOIN sumber s USING (bulan) WHERE o.o->>'outlet_id' <> 'HO'
  ), hasil AS (
    /* P87_KELAYAKAN */
  ), pembanding AS (
    SELECT jsonb_object_agg(s.bulan, jsonb_build_object(
      'sumber', (CASE WHEN s.bulan = DATE '2026-12-01' THEN s.data #- '{temuan,izinMenunggu}' ELSE s.data END)
        || jsonb_build_object('orang', coalesce((SELECT jsonb_agg(o.o ORDER BY o.urutan)
          FROM orang o WHERE o.bulan = s.bulan AND NOT o.contoh), '[]')),
      'overlay', s.overlay, 'hariSahTerakhir', b.hari_sah,
      'kelayakan', coalesce((SELECT jsonb_object_agg(h.id, jsonb_build_array(h.rekap,h.tidak_tampil))
        FROM hasil h JOIN orang o USING (bulan,id) WHERE h.bulan = s.bulan AND NOT o.contoh), '{}')
    )) AS data
    FROM sumber s JOIN batas b USING (bulan)
  )
  SELECT jsonb_build_object(
    'pembanding', p.data, 'jejak', pg_temp.p87_jejak(),
    'menunggu', (SELECT (data#>>'{temuan,izinMenunggu}')::bigint FROM sumber WHERE bulan = DATE '2026-12-01'),
    'aman', NOT EXISTS (
      SELECT FROM orang o LEFT JOIN hasil h USING (bulan,id)
      WHERE o.contoh AND (
        o.bulan <> DATE '2026-12-01' OR h.rekap IS DISTINCT FROM false OR h.tidak_tampil IS DISTINCT FROM false
        OR (o.o->>'tampil_di_web')::boolean IS DISTINCT FROM false
        OR (o.o->>'wajib_absen')::boolean IS DISTINCT FROM false
        OR EXISTS (SELECT FROM jsonb_array_elements(o.o->'hari') d WHERE d->>'masuk' IS NOT NULL
          OR d->>'pulang' IS NOT NULL OR d->>'bagian_kosong' IN ('masuk','pulang')
          OR (d->>'lembur')::boolean IS TRUE OR d->>'izin_sebagian' IS NOT NULL
          OR d->'banding' IS DISTINCT FROM '[]'::jsonb)
      )
    )
  )
  FROM pembanding p
$$;

CREATE FUNCTION pg_temp.p87_jaga_dampak(sebelum jsonb, delta integer) RETURNS void
LANGUAGE plpgsql SET search_path = pg_catalog, pg_temp AS $$
DECLARE
  sesudah jsonb := pg_temp.p87_dampak();
BEGIN
  IF sebelum->'aman' IS DISTINCT FROM 'true'::jsonb OR sesudah->'aman' IS DISTINCT FROM 'true'::jsonb
    OR sebelum - ARRAY['menunggu','aman'] IS DISTINCT FROM sesudah - ARRAY['menunggu','aman']
    OR (sesudah->>'menunggu')::bigint IS DISTINCT FROM (sebelum->>'menunggu')::bigint + delta THEN
    RAISE EXCEPTION 'P87_ROLLBACK_DAMPAK';
  END IF;
END $$;
