WITH calon(tabel, nama, fungsi, jenis, wajib) AS (
  VALUES
    ('hrd.karyawan'::regclass, 'gaji_catat_tarif_lama', to_regprocedure('hrd.gaji_catat_tarif_lama()'), 21, true),
    ('hrd.kerusakan'::regclass, 'pemberitahuan_maintenance', to_regprocedure('hrd.kabari_maintenance()'), 21, true),
    ('hrd.log_checkpoint'::regclass, 'periksa_umur_foto', to_regprocedure('hrd.periksa_umur_foto_logistik()'), 23, true),
    ('hrd.log_checkpoint'::regclass, 'tolak_foto_titipan', to_regprocedure('hrd.tolak_foto_titipan()'), 23, false)
), diketahui AS (
  SELECT tabel, nama, fungsi, jenis FROM calon WHERE wajib OR fungsi IS NOT NULL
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
  AND (SELECT count(*) FROM pg_trigger WHERE tgrelid IN (SELECT id FROM tabel) AND NOT tgisinternal) =
      (SELECT count(*) FROM diketahui)
  AND NOT EXISTS (SELECT * FROM diketahui EXCEPT SELECT * FROM aktif) AS aman
