WITH diketahui(tabel, nama, fungsi, jenis) AS (
  VALUES
    ('hrd.karyawan'::regclass, 'gaji_catat_tarif_lama', 'hrd.gaji_catat_tarif_lama()'::regprocedure, 21),
    ('hrd.kerusakan'::regclass, 'pemberitahuan_maintenance', 'hrd.kabari_maintenance()'::regprocedure, 21),
    ('hrd.log_checkpoint'::regclass, 'periksa_umur_foto', 'hrd.periksa_umur_foto_logistik()'::regprocedure, 23),
    ('hrd.log_checkpoint'::regclass, 'tolak_foto_titipan', 'hrd.tolak_foto_titipan()'::regprocedure, 23)
), tabel AS (
  SELECT unnest(ARRAY['hrd.karyawan', 'hrd.kerusakan', 'hrd.log_checkpoint',
    'hrd.kerusakan_riwayat', 'hrd.pemberitahuan']::regclass[]) AS id
), aktif AS (
  SELECT tgrelid, tgname::text, tgfoid, tgtype::integer
  FROM pg_trigger WHERE tgrelid IN (SELECT id FROM tabel) AND NOT tgisinternal
    AND tgenabled IN ('O', 'A') AND tgqual IS NULL AND tgargs = ''::bytea
)
SELECT current_setting('session_replication_role') = 'origin'
  AND NOT EXISTS (SELECT FROM pg_rewrite WHERE ev_class IN (SELECT id FROM tabel))
  AND (SELECT count(*) FROM pg_trigger WHERE tgrelid IN (SELECT id FROM tabel) AND NOT tgisinternal) = 4
  AND NOT EXISTS (SELECT * FROM diketahui EXCEPT SELECT * FROM aktif) AS aman
