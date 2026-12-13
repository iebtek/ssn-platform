SELECT e.*,
  current_setting('session_replication_role') = 'origin'
    AND NOT EXISTS (SELECT FROM pg_rewrite WHERE ev_class IN ('hrd.karyawan'::regclass, 'hrd.pengajuan'::regclass))
    AND (SELECT count(*) FROM pg_trigger WHERE tgrelid IN ('hrd.karyawan'::regclass, 'hrd.pengajuan'::regclass)
      AND NOT tgisinternal) = 2
    AND EXISTS (SELECT FROM pg_trigger WHERE tgrelid = 'hrd.karyawan'::regclass
      AND NOT tgisinternal AND tgname = 'gaji_catat_tarif_lama' AND tgenabled IN ('O','A')
      AND tgfoid = 'hrd.gaji_catat_tarif_lama()'::regprocedure AND tgtype = 21
      AND tgargs = ''::bytea)
    AND EXISTS (SELECT FROM pg_trigger WHERE tgrelid = 'hrd.pengajuan'::regclass
      AND NOT tgisinternal AND tgname = 'p54_kunci_pengajuan' AND tgenabled IN ('O','A')
      AND tgfoid = 'hrd.p54_jaga_periode()'::regprocedure AND tgtype = 31
      AND tgargs = convert_to('tanggal','UTF8') || decode('00','hex')) AS pemicu,
  EXISTS (SELECT FROM hrd.jadwal_outlet_anggota a JOIN p87_rencana r ON r.karyawan_id = a.karyawan_id)
    OR EXISTS (SELECT FROM hrd.p48_putusan p JOIN p87_rencana r ON r.karyawan_id = p.subjek WHERE p.sumber = 'crew')
    OR EXISTS (SELECT FROM hrd.karyawan k JOIN p87_rencana r ON r.karyawan_id = k.menggantikan_id)
    OR EXISTS (SELECT FROM hrd.p54_periode_tutup t CROSS JOIN p87_rencana r
      WHERE t.snapshot->'tidakTampil' ? r.karyawan_id
         OR t.snapshot->'orang' @> jsonb_build_array(jsonb_build_object('id', r.karyawan_id))
         OR t.sumber->'orang' @> jsonb_build_array(jsonb_build_object('id', r.karyawan_id)))
    OR EXISTS (SELECT FROM hrd.pengajuan_bukti b JOIN p87_rencana r ON r.pengajuan_id = b.pengajuan_id)
    OR EXISTS (SELECT FROM hrd.pengajuan_kompensasi c JOIN p87_rencana r
      ON r.pengajuan_id = c.id OR r.karyawan_id IN (c.absen, c.penerima))
    OR EXISTS (SELECT FROM hrd.absen_kejadian a JOIN p87_rencana r ON r.karyawan_id IN (a.subjek_id, a.pelaku_id))
    OR EXISTS (SELECT FROM hrd.p54_transfer_resmi t JOIN p87_rencana r ON r.karyawan_id = t.karyawan_id)
    OR EXISTS (SELECT FROM hrd.p54_tf1_beku t JOIN p87_rencana r ON r.karyawan_id = t.karyawan_id)
    OR (:p87_rujukan_fk)
  AS rujukan
FROM p87_keadaan e
